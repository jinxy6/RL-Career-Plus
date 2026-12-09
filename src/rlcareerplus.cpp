#define WIN32_LEAN_AND_MEAN
#define NOMINMAX
#include <windows.h>
#include <psapi.h>
#include "bakkesmod/plugin/bakkesmodplugin.h"
#include "bakkesmod/wrappers/GameEvent/ServerWrapper.h"
#include "bakkesmod/wrappers/GameObject/PriWrapper.h"
#include "bakkesmod/wrappers/GameObject/TeamWrapper.h"
#include "bakkesmod/wrappers/PlayerControllerWrapper.h"
#include "bakkesmod/wrappers/canvaswrapper.h"
#include "bakkesmod/wrappers/ImageWrapper.h"
#include <algorithm>
#include <chrono>
#include <cmath>
#include <cctype>
#include <cstdint>
#include <cstring>
#include <filesystem>
#include <fstream>
#include <memory>
#include <sstream>
#include <string>
#include <unordered_map>
#include <vector>

#pragma comment(lib, "psapi.lib")
#pragma comment(lib, "user32.lib")

namespace {

// ============================================================================
// 1. SEH-Safe UE3 Reflection Helpers (Title Color & Glow Engine)
// ============================================================================
bool safeReadBytes(void* dst, const void* src, size_t len) {
  if (!dst || !src || len == 0) return false;
  __try {
    std::memcpy(dst, src, len);
    return true;
  } __except (EXCEPTION_EXECUTE_HANDLER) {
    return false;
  }
}

template <typename T>
bool safeRead(uintptr_t addr, T& out) {
  if (addr < 0x10000) return false;
  return safeReadBytes(&out, reinterpret_cast<const void*>(addr), sizeof(T));
}

using ProcessEventFn = void(__fastcall*)(void*, void*, void*, void*);

bool safeCallProcessEvent(void* obj, void* ufunc, void* params) {
  if (!obj || !ufunc || !params) return false;
  __try {
    uintptr_t vtbl = *reinterpret_cast<uintptr_t*>(obj);
    if (vtbl < 0x10000) return false;
    auto fn = *reinterpret_cast<ProcessEventFn*>(vtbl + 0x218);
    if (!fn) return false;
    fn(obj, ufunc, params, nullptr);
    return true;
  } __except (EXCEPTION_EXECUTE_HANDLER) {
    return false;
  }
}

struct RawTArray {
  uintptr_t data;
  int32_t count;
  int32_t max;
};

struct RawFName {
  int32_t index;
  int32_t number;
};

struct RawFString {
  uintptr_t data;
  int32_t count;
  int32_t max;
};

constexpr int32_t COLOR_RLCS_TEXT = 0x00AEF7FF;  // #AEF7FF official RLCS cyan
constexpr int32_t COLOR_RLCS_GLOW = 0x0043AFFF;  // #43AFFF official RLCS blue glow
constexpr int32_t COLOR_GOLD_TEXT = 0x00FFEB5C;  // #FFEB5C ESL / World Cup / EWC gold
constexpr int32_t COLOR_GOLD_GLOW = 0x00FFA300;  // #FFA300 gold glow

std::string toLowerAscii(std::string s) {
  for (char& c : s) c = static_cast<char>(std::tolower(static_cast<unsigned char>(c)));
  return s;
}

std::string toUpperAscii(std::string s) {
  for (char& c : s) c = static_cast<char>(std::toupper(static_cast<unsigned char>(c)));
  return s;
}

std::string sanitizeAsciiName(const std::string& raw, const std::string& fallback = "PLAYER") {
  std::string out;
  out.reserve(raw.size());
  for (unsigned char c : raw) {
    if (c >= 32 && c <= 126) out.push_back(static_cast<char>(c));
  }
  while (!out.empty() && (out.back() == ' ' || out.back() == '\t')) out.pop_back();
  size_t st = 0;
  while (st < out.size() && (out[st] == ' ' || out[st] == '\t')) ++st;
  if (st > 0) out.erase(0, st);
  if (out.empty()) return fallback.empty() ? "PLAYER" : fallback;
  return out;
}

std::string normalizeKey(const std::string& s) {
  std::string out;
  out.reserve(s.size());
  for (unsigned char c : s) {
    if (std::isalnum(c)) out.push_back(static_cast<char>(std::tolower(c)));
  }
  return out;
}

struct TitleSpec {
  std::string titleId;
  std::string text;
};

bool pickColorsForTitle(const std::string& titleId, const std::string& text, int32_t& outColor, int32_t& outGlow) {
  const std::string lowId = toLowerAscii(titleId);
  const std::string lowTxt = toLowerAscii(text);

  if (lowId.find("eslmonthly") != std::string::npos ||
      lowTxt.find("world cup") != std::string::npos ||
      lowTxt.find("fifae") != std::string::npos ||
      lowTxt.find("ewc") != std::string::npos ||
      lowTxt.find("esl ") != std::string::npos) {
    outColor = COLOR_GOLD_TEXT;
    outGlow = COLOR_GOLD_GLOW;
    return true;
  }

  if (lowId.rfind("rlcs_", 0) == 0 ||
      lowTxt.find("rlcs") != std::string::npos ||
      lowTxt.find("world champion") != std::string::npos ||
      lowTxt.find("major champion") != std::string::npos ||
      lowTxt.find("regional champion") != std::string::npos ||
      lowTxt.find("world championship") != std::string::npos) {
    outColor = COLOR_RLCS_TEXT;
    outGlow = COLOR_RLCS_GLOW;
    return true;
  }

  return false;
}

struct TitleColorReflector {
  bool attempted = false;
  bool ready = false;
  bool faulted = false;

  uintptr_t gNamesAddr = 0;
  uintptr_t gObjectsAddr = 0;

  uintptr_t clsGFxHUD = 0;
  uintptr_t clsGFxDataPRI = 0;
  uintptr_t clsGFxDataRow = 0;
  uintptr_t clsGFxShell = 0;
  uintptr_t clsGFxDataStore = 0;
  uintptr_t clsPlayerController = 0;
  uintptr_t fnSetIntValue = 0;

  int32_t offMyHUD = -1;
  int32_t offPRIData = -1;
  int32_t offTableName = -1;
  int32_t offRowIndex = -1;
  int32_t offShell = -1;
  int32_t offDataStore = -1;
  int32_t offPlayerName = -1;
  int32_t offXPTitle = -1;
  int32_t offLocalPlayer = -1;

  int32_t parmTable = -1;
  int32_t parmRow = -1;
  int32_t parmColumn = -1;
  int32_t parmValue = -1;

  int32_t fnameTitleColor = -1;
  int32_t fnameTitleGlowColor = -1;

  int32_t fnameClass = -1;
  int32_t fnameFunction = -1;
  int32_t fnameGFxHUD = -1;
  int32_t fnameGFxDataPRI = -1;
  int32_t fnameGFxDataRow = -1;
  int32_t fnameGFxShell = -1;
  int32_t fnameGFxDataStore = -1;
  int32_t fnamePlayerController = -1;
  std::chrono::steady_clock::time_point lastFallbackScan = std::chrono::steady_clock::now() - std::chrono::seconds(30);

  static constexpr uintptr_t OFF_UOBJ_FLAGS = 0x10;
  static constexpr uintptr_t OFF_UOBJ_NAME = 0x48;
  static constexpr uintptr_t OFF_UOBJ_CLASS = 0x50;
  static constexpr uintptr_t OFF_UFIELD_NEXT = 0x60;
  static constexpr uintptr_t OFF_USTRUCT_SUPER = 0x80;
  static constexpr uintptr_t OFF_USTRUCT_CHILDREN = 0x88;
  static constexpr uintptr_t OFF_UPROP_OFFSET = 0x98;
  static constexpr uintptr_t OFF_FNAMEENTRY_WNAME = 0x18;
  static constexpr uint64_t RF_CLASS_DEFAULT_OBJECT = 0x0000000000000200ULL;

  int32_t getObjectNameIndex(uintptr_t obj) const {
    if (!obj) return -1;
    RawFName fn{};
    if (!safeRead(obj + OFF_UOBJ_NAME, fn)) return -1;
    return fn.index;
  }

  std::string getNameByIndex(int32_t idx) const {
    if (idx < 0 || !gNamesAddr) return {};
    RawTArray arr{};
    if (!safeRead(gNamesAddr, arr) || !arr.data || idx >= arr.count) return {};
    uintptr_t entry = 0;
    if (!safeRead(arr.data + static_cast<uintptr_t>(idx) * 8, entry) || !entry) return {};
    wchar_t wbuf[128]{};
    if (!safeReadBytes(wbuf, reinterpret_cast<const void*>(entry + OFF_FNAMEENTRY_WNAME), sizeof(wbuf) - sizeof(wchar_t))) {
      for (int i = 0; i < 127; ++i) {
        wchar_t ch = 0;
        if (!safeRead(entry + OFF_FNAMEENTRY_WNAME + static_cast<uintptr_t>(i) * 2, ch)) break;
        if (ch == 0) break;
        wbuf[i] = ch;
      }
    }
    wbuf[127] = 0;
    std::string out;
    for (int i = 0; wbuf[i] != 0; ++i) {
      out.push_back(wbuf[i] < 128 ? static_cast<char>(wbuf[i]) : '?');
    }
    return out;
  }

  std::string getObjectName(uintptr_t obj) const {
    if (!obj) return {};
    RawFName fn{};
    if (!safeRead(obj + OFF_UOBJ_NAME, fn)) return {};
    return getNameByIndex(fn.index);
  }

  bool isClassOf(uintptr_t obj, uintptr_t targetCls) const {
    if (!obj || !targetCls) return false;
    uintptr_t cls = 0;
    if (!safeRead(obj + OFF_UOBJ_CLASS, cls)) return false;
    for (int depth = 0; cls && depth < 32; ++depth) {
      if (cls == targetCls) return true;
      uintptr_t sup = 0;
      if (!safeRead(cls + OFF_USTRUCT_SUPER, sup)) break;
      cls = sup;
    }
    return false;
  }

  int32_t findFName(const char* needle) const {
    if (!gNamesAddr || !needle) return -1;
    RawTArray arr{};
    if (!safeRead(gNamesAddr, arr) || !arr.data || arr.count <= 0 || arr.count > 2000000) return -1;
    const size_t nlen = std::strlen(needle);
    if (nlen == 0 || nlen >= 120) return -1;
    const uintptr_t* entries = reinterpret_cast<const uintptr_t*>(arr.data);
    for (int32_t i = 0; i < arr.count; ++i) {
      uintptr_t entry = 0;
      if (!safeRead(reinterpret_cast<uintptr_t>(entries + i), entry) || !entry) continue;
      wchar_t wbuf[128]{};
      if (!safeReadBytes(wbuf, reinterpret_cast<const void*>(entry + OFF_FNAMEENTRY_WNAME), (nlen + 1) * sizeof(wchar_t))) continue;
      bool match = true;
      for (size_t j = 0; j <= nlen; ++j) {
        if (wbuf[j] != static_cast<wchar_t>(static_cast<unsigned char>(needle[j]))) {
          match = false;
          break;
        }
      }
      if (match) return i;
    }
    return -1;
  }

  // Single-pass GObjects class resolver (compares integer FName indices — ~50x faster than 6 full string scans!)
  void resolveCoreClasses() {
    RawTArray arr{};
    if (!safeRead(gObjectsAddr, arr) || !arr.data || arr.count <= 0 || arr.count > 2000000) return;
    if (fnameClass < 0) return;
    for (int32_t i = 0; i < arr.count; ++i) {
      uintptr_t obj = 0;
      if (!safeRead(arr.data + static_cast<uintptr_t>(i) * 8, obj) || !obj) continue;
      int32_t nameIdx = getObjectNameIndex(obj);
      if (nameIdx != fnameGFxHUD && nameIdx != fnameGFxDataPRI && nameIdx != fnameGFxDataRow &&
          nameIdx != fnameGFxShell && nameIdx != fnameGFxDataStore && nameIdx != fnamePlayerController) {
        continue;
      }
      uintptr_t cls = 0;
      if (!safeRead(obj + OFF_UOBJ_CLASS, cls) || !cls) continue;
      if (getObjectNameIndex(cls) != fnameClass) continue;
      if (nameIdx == fnameGFxHUD) clsGFxHUD = obj;
      else if (nameIdx == fnameGFxDataPRI) clsGFxDataPRI = obj;
      else if (nameIdx == fnameGFxDataRow) clsGFxDataRow = obj;
      else if (nameIdx == fnameGFxShell) clsGFxShell = obj;
      else if (nameIdx == fnameGFxDataStore) clsGFxDataStore = obj;
      else if (nameIdx == fnamePlayerController) clsPlayerController = obj;
      if (clsGFxHUD && clsGFxDataPRI && clsGFxDataRow && clsGFxShell && clsGFxDataStore && clsPlayerController) break;
    }
  }

  int32_t findPropertyOffset(uintptr_t cls, const char* propName) const {
    uintptr_t cur = cls;
    for (int depth = 0; cur && depth < 32; ++depth) {
      uintptr_t child = 0;
      if (safeRead(cur + OFF_USTRUCT_CHILDREN, child)) {
        for (int guard = 0; child && guard < 4096; ++guard) {
          if (getObjectName(child) == propName) {
            int32_t off = -1;
            if (safeRead(child + OFF_UPROP_OFFSET, off) && off >= 0 && off < 0x10000) return off;
          }
          uintptr_t next = 0;
          if (!safeRead(child + OFF_UFIELD_NEXT, next)) break;
          child = next;
        }
      }
      uintptr_t sup = 0;
      if (!safeRead(cur + OFF_USTRUCT_SUPER, sup)) break;
      cur = sup;
    }
    return -1;
  }

  uintptr_t findFunction(uintptr_t cls, const char* fnName) const {
    uintptr_t cur = cls;
    for (int depth = 0; cur && depth < 32; ++depth) {
      uintptr_t child = 0;
      if (safeRead(cur + OFF_USTRUCT_CHILDREN, child)) {
        for (int guard = 0; child && guard < 4096; ++guard) {
          if (getObjectName(child) == fnName) {
            uintptr_t c = 0;
            if (safeRead(child + OFF_UOBJ_CLASS, c) && getObjectName(c) == "Function") return child;
          }
          uintptr_t next = 0;
          if (!safeRead(child + OFF_UFIELD_NEXT, next)) break;
          child = next;
        }
      }
      uintptr_t sup = 0;
      if (!safeRead(cur + OFF_USTRUCT_SUPER, sup)) break;
      cur = sup;
    }
    return 0;
  }

  static uintptr_t scanGNames() {
    HMODULE mod = GetModuleHandleW(L"RocketLeague.exe");
    if (!mod) mod = GetModuleHandleW(nullptr);
    if (!mod) return 0;
    MODULEINFO mi{};
    if (!GetModuleInformation(GetCurrentProcess(), mod, &mi, sizeof(mi))) return 0;
    const auto* modBase = reinterpret_cast<const uint8_t*>(mi.lpBaseOfDll);
    const size_t modSize = mi.SizeOfImage;
    static const uint8_t pat[] = {0x49, 0x63, 0x4E, 0x08, 0x48, 0x8B, 0x05, 0, 0, 0, 0, 0x4C, 0x89, 0x34, 0xC8, 0xEB, 0x08};
    static const uint8_t msk[] = {1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1};
    constexpr size_t plen = sizeof(pat);
    if (modSize <= plen) return 0;

    // Only scan readable executable PE code regions via VirtualQuery (never touch unmapped/guard pages!)
    uintptr_t cur = reinterpret_cast<uintptr_t>(modBase);
    const uintptr_t end = cur + modSize;
    while (cur < end) {
      MEMORY_BASIC_INFORMATION mbi{};
      if (VirtualQuery(reinterpret_cast<LPCVOID>(cur), &mbi, sizeof(mbi)) == 0 || mbi.RegionSize == 0) break;
      uintptr_t regStart = std::max(cur, reinterpret_cast<uintptr_t>(mbi.BaseAddress));
      uintptr_t regEnd = std::min(end, reinterpret_cast<uintptr_t>(mbi.BaseAddress) + mbi.RegionSize);
      const bool readableExec = (mbi.State == MEM_COMMIT) &&
                                ((mbi.Protect & (PAGE_EXECUTE_READ | PAGE_EXECUTE_READWRITE | PAGE_EXECUTE_WRITECOPY)) != 0) &&
                                ((mbi.Protect & (PAGE_GUARD | PAGE_NOACCESS)) == 0);
      if (readableExec && regEnd > regStart + plen) {
        const auto* base = reinterpret_cast<const uint8_t*>(regStart);
        const size_t size = static_cast<size_t>(regEnd - regStart);
        for (size_t i = 0; i <= size - plen; ++i) {
          if (base[i] != pat[0] || base[i + 1] != pat[1] || base[i + 4] != pat[4]) continue;
          bool ok = true;
          for (size_t j = 0; j < plen; ++j) {
            if (msk[j] && base[i + j] != pat[j]) {
              ok = false;
              break;
            }
          }
          if (ok) {
            int32_t disp = 0;
            std::memcpy(&disp, base + i + 7, sizeof(disp));
            return reinterpret_cast<uintptr_t>(base + i + 11) + disp;
          }
        }
      }
      cur = regEnd;
    }
    return 0;
  }

  bool init(CVarManagerWrapper* log) {
    if (ready) return true;
    if (attempted || faulted) return false;
    attempted = true;

    gNamesAddr = scanGNames();
    if (!gNamesAddr) return false;

    RawTArray gn{};
    if (!safeRead(gNamesAddr, gn) || !gn.data || gn.count < 1000 || gn.max < gn.count || getNameByIndex(0) != "None") {
      gNamesAddr = 0;
      return false;
    }

    gObjectsAddr = gNamesAddr + 0x48;
    RawTArray go{};
    if (!safeRead(gObjectsAddr, go) || !go.data || go.count < 1000 || go.max < go.count) {
      gObjectsAddr = 0;
      return false;
    }

    fnameClass = findFName("Class");
    fnameFunction = findFName("Function");
    fnameGFxHUD = findFName("GFxHUD_TA");
    fnameGFxDataPRI = findFName("GFxData_PRI_TA");
    fnameGFxDataRow = findFName("GFxDataRow_X");
    fnameGFxShell = findFName("GFxShell_X");
    fnameGFxDataStore = findFName("GFxDataStore_X");
    fnamePlayerController = findFName("PlayerController");

    resolveCoreClasses();

    if (!clsGFxHUD || !clsGFxDataPRI || !clsGFxDataRow || !clsGFxShell || !clsGFxDataStore) {
      return false;
    }

    offMyHUD = clsPlayerController ? findPropertyOffset(clsPlayerController, "myHUD") : -1;
    offPRIData = findPropertyOffset(clsGFxHUD, "PRIData");
    offTableName = findPropertyOffset(clsGFxDataRow, "TableName");
    offRowIndex = findPropertyOffset(clsGFxDataRow, "RowIndex");
    offShell = findPropertyOffset(clsGFxDataRow, "Shell");
    offDataStore = findPropertyOffset(clsGFxShell, "DataStore");
    offPlayerName = findPropertyOffset(clsGFxDataPRI, "PlayerName");
    offXPTitle = findPropertyOffset(clsGFxDataPRI, "XPTitle");
    offLocalPlayer = findPropertyOffset(clsGFxDataPRI, "bLocalPlayer");

    fnSetIntValue = findFunction(clsGFxDataStore, "SetIntValue");
    if (fnSetIntValue) {
      parmTable = findPropertyOffset(fnSetIntValue, "Table");
      parmRow = findPropertyOffset(fnSetIntValue, "Row");
      parmColumn = findPropertyOffset(fnSetIntValue, "Column");
      parmValue = findPropertyOffset(fnSetIntValue, "Value");
    }

    fnameTitleColor = findFName("TitleColor");
    fnameTitleGlowColor = findFName("TitleGlowColor");

    if (offPRIData < 0 || offTableName < 0 || offRowIndex < 0 || offShell < 0 || offDataStore < 0 ||
        offPlayerName < 0 || offXPTitle < 0 || !fnSetIntValue || parmTable < 0 || parmRow < 0 ||
        parmColumn < 0 || parmValue < 0 || fnameTitleColor < 0 || fnameTitleGlowColor < 0) {
      return false;
    }

    ready = true;
    if (log) log->log("RL Career+: title color & glow engine ready");
    return true;
  }

  std::string readFString(uintptr_t addr) const {
    RawFString fs{};
    if (!safeRead(addr, fs) || !fs.data || fs.count <= 1 || fs.count > 256) return {};
    std::string out;
    out.reserve(static_cast<size_t>(fs.count));
    for (int32_t i = 0; i < fs.count - 1; ++i) {
      wchar_t ch = 0;
      if (!safeRead(fs.data + static_cast<uintptr_t>(i) * 2, ch)) break;
      if (ch == 0) break;
      if (ch < 0x80) {
        out.push_back(static_cast<char>(ch));
      } else if (ch < 0x800) {
        out.push_back(static_cast<char>(0xC0 | (ch >> 6)));
        out.push_back(static_cast<char>(0x80 | (ch & 0x3F)));
      } else {
        out.push_back(static_cast<char>(0xE0 | (ch >> 12)));
        out.push_back(static_cast<char>(0x80 | ((ch >> 6) & 0x3F)));
        out.push_back(static_cast<char>(0x80 | (ch & 0x3F)));
      }
    }
    return out;
  }

  bool setIntColumn(uintptr_t dataStore, RawFName tableName, int32_t rowIdx, int32_t colFNameIdx, int32_t value) {
    if (!dataStore || !fnSetIntValue || colFNameIdx < 0) return false;
    uint8_t params[64]{};
    if (parmTable + 8 > 64 || parmRow + 4 > 64 || parmColumn + 8 > 64 || parmValue + 4 > 64) return false;
    RawFName col{colFNameIdx, 0};
    std::memcpy(params + parmTable, &tableName, sizeof(RawFName));
    std::memcpy(params + parmRow, &rowIdx, sizeof(int32_t));
    std::memcpy(params + parmColumn, &col, sizeof(RawFName));
    std::memcpy(params + parmValue, &value, sizeof(int32_t));
    return safeCallProcessEvent(reinterpret_cast<void*>(dataStore), reinterpret_cast<void*>(fnSetIntValue), params);
  }

  int applyRowColors(uintptr_t rowObj, const std::unordered_map<std::string, TitleSpec>& specs) {
    if (!rowObj || !isClassOf(rowObj, clsGFxDataPRI)) return 0;

    std::string xpTitle = readFString(rowObj + offXPTitle);
    if (xpTitle.empty()) return 0;

    std::string playerName = readFString(rowObj + offPlayerName);
    std::string normName = normalizeKey(playerName);

    std::string titleId;
    if (!normName.empty()) {
      auto it = specs.find(normName);
      if (it != specs.end()) titleId = it->second.titleId;
    }
    if (titleId.empty() && offLocalPlayer >= 0) {
      uint32_t localBits = 0;
      if (safeRead(rowObj + offLocalPlayer, localBits) && (localBits & 1u)) {
        auto it = specs.find("@you");
        if (it != specs.end()) titleId = it->second.titleId;
      }
    }

    int32_t textColor = 0;
    int32_t glowColor = 0;
    if (!pickColorsForTitle(titleId, xpTitle, textColor, glowColor)) return 0;

    RawFName tableName{};
    int32_t rowIdx = -1;
    uintptr_t shell = 0;
    uintptr_t dataStore = 0;
    if (!safeRead(rowObj + offTableName, tableName) || tableName.index < 0) return 0;
    if (!safeRead(rowObj + offRowIndex, rowIdx) || rowIdx < 0) return 0;
    if (!safeRead(rowObj + offShell, shell) || !shell) return 0;
    if (!safeRead(shell + offDataStore, dataStore) || !dataStore) return 0;

    bool ok1 = setIntColumn(dataStore, tableName, rowIdx, fnameTitleColor, textColor);
    bool ok2 = setIntColumn(dataStore, tableName, rowIdx, fnameTitleGlowColor, glowColor);
    return (ok1 && ok2) ? 1 : 0;
  }

  int applyToHud(uintptr_t hudObj, const std::unordered_map<std::string, TitleSpec>& specs) {
    if (!hudObj || !isClassOf(hudObj, clsGFxHUD)) return 0;
    RawTArray priRows{};
    if (!safeRead(hudObj + offPRIData, priRows) || !priRows.data || priRows.count <= 0 || priRows.count > 64) return 0;
    int updated = 0;
    for (int32_t i = 0; i < priRows.count; ++i) {
      uintptr_t rowObj = 0;
      if (!safeRead(priRows.data + static_cast<uintptr_t>(i) * 8, rowObj) || !rowObj) continue;
      updated += applyRowColors(rowObj, specs);
    }
    return updated;
  }

  int applyAll(uintptr_t pcAddr, const std::unordered_map<std::string, TitleSpec>& specs) {
    if (!ready || faulted) return 0;
    int updated = 0;
    uintptr_t usedHud = 0;

    if (pcAddr && offMyHUD >= 0) {
      uintptr_t hud = 0;
      if (safeRead(pcAddr + offMyHUD, hud) && hud) {
        updated += applyToHud(hud, specs);
        usedHud = hud;
      }
    }

    // Throttle fallback GObjects scan (max once every 4s) and fast-check exact class pointer first so match load NEVER freezes!
    if (updated == 0 && usedHud == 0) {
      auto now = std::chrono::steady_clock::now();
      if (std::chrono::duration_cast<std::chrono::milliseconds>(now - lastFallbackScan).count() >= 4000) {
        lastFallbackScan = now;
        RawTArray objs{};
        if (safeRead(gObjectsAddr, objs) && objs.data && objs.count > 0 && objs.count < 2000000) {
          const int32_t minIdx = std::max(0, objs.count - 60000);
          for (int32_t i = objs.count - 1; i >= minIdx; --i) {
            uintptr_t obj = 0;
            if (!safeRead(objs.data + static_cast<uintptr_t>(i) * 8, obj) || !obj || obj == usedHud) continue;
            uintptr_t cls = 0;
            if (!safeRead(obj + OFF_UOBJ_CLASS, cls) || !cls) continue;
            if (cls != clsGFxHUD && !isClassOf(obj, clsGFxHUD)) continue;
            uint64_t flags = 0;
            if (!safeRead(obj + OFF_UOBJ_FLAGS, flags) || (flags & RF_CLASS_DEFAULT_OBJECT)) continue;
            int n = applyToHud(obj, specs);
            if (n > 0) {
              updated += n;
              break;
            }
          }
        }
      }
    }
    return updated;
  }
};

// ============================================================================
// 2. Minimal JSON Field Extractors & Smooth Easing Math for Broadcast HUD
// ============================================================================
std::string jsonGetStr(const std::string& raw, const std::string& key, const std::string& def = "") {
  std::string pat = "\"" + key + "\"";
  size_t p = raw.find(pat);
  if (p == std::string::npos) return def;
  p = raw.find(':', p + pat.size());
  if (p == std::string::npos) return def;
  while (p < raw.size() && (raw[p] == ':' || raw[p] == ' ' || raw[p] == '\t' || raw[p] == '\r' || raw[p] == '\n')) ++p;
  if (p >= raw.size() || raw[p] != '"') return def;
  ++p;
  std::string out;
  while (p < raw.size() && raw[p] != '"') {
    if (raw[p] == '\\' && p + 1 < raw.size()) {
      ++p;
      out.push_back(raw[p]);
    } else {
      out.push_back(raw[p]);
    }
    ++p;
  }
  return out;
}

long long jsonGetInt(const std::string& raw, const std::string& key, long long def = 0) {
  std::string pat = "\"" + key + "\"";
  size_t p = raw.find(pat);
  if (p == std::string::npos) return def;
  p = raw.find(':', p + pat.size());
  if (p == std::string::npos) return def;
  ++p;
  while (p < raw.size() && (raw[p] == ' ' || raw[p] == '\t' || raw[p] == '\r' || raw[p] == '\n')) ++p;
  if (p >= raw.size()) return def;
  try {
    return std::stoll(raw.substr(p));
  } catch (...) {
    return def;
  }
}

bool jsonGetBool(const std::string& raw, const std::string& key, bool def = false) {
  std::string pat = "\"" + key + "\"";
  size_t p = raw.find(pat);
  if (p == std::string::npos) return def;
  p = raw.find(':', p + pat.size());
  if (p == std::string::npos) return def;
  ++p;
  while (p < raw.size() && (raw[p] == ' ' || raw[p] == '\t' || raw[p] == '\r' || raw[p] == '\n')) ++p;
  if (raw.compare(p, 4, "true") == 0) return true;
  if (raw.compare(p, 5, "false") == 0) return false;
  return def;
}

float clamp01(float v) { return v < 0.0f ? 0.0f : (v > 1.0f ? 1.0f : v); }
float easeOutCubic(float t) {
  t = clamp01(t);
  float u = 1.0f - t;
  return 1.0f - u * u * u;
}
float easeOutExpo(float t) {
  t = clamp01(t);
  return t >= 1.0f ? 1.0f : 1.0f - std::pow(2.0f, -10.0f * t);
}
float easeOutBack(float t) {
  t = clamp01(t);
  constexpr float c1 = 1.70158f;
  constexpr float c3 = c1 + 1.0f;
  float u = t - 1.0f;
  return 1.0f + c3 * u * u * u + c1 * u * u;
}

struct BroadcastMeta {
  bool loaded = false;
  bool enabled = true;
  bool postGameEnabled = true;
  bool leftTimeoutAvail = true;
  bool rightTimeoutAvail = true;
  long long ver = 0;
  std::string matchId;
  std::string header = "RLCS | MATCH";
  std::string leftName = "BLUE";
  std::string leftAbbrev = "BLU";
  std::string rightName = "ORANGE";
  std::string rightAbbrev = "ORG";
  int leftWins = 0;
  int rightWins = 0;
  int bestOf = 5;
  int game = 1;
};

struct EnemyTimeoutState {
  bool active = false;
  std::string teamName;
  std::string teamAbbrev;
  int duration = 60;
  long long endsAtMs = 0;
  bool skipped = false;
};

struct PostGamePlayer {
  std::string name;
  int team = 0;
  int score = 0;
  int goals = 0;
  int assists = 0;
  int shots = 0;
  int saves = 0;
  int demos = 0;
};

struct PostGameSnapshot {
  bool active = false;
  bool fadingOut = false;
  bool leftArena = false;
  uintptr_t endedSrvAddr = 0;
  float elapsed = 0.0f;
  float fadeOutTimer = 0.0f;
  int blueScore = 0;
  int orangeScore = 0;
  bool overtime = false;
  int otSeconds = 0;
  int leftWinsAfter = 0;
  int rightWinsAfter = 0;
  int bestOf = 5;
  std::vector<PostGamePlayer> blue;
  std::vector<PostGamePlayer> orange;
  int mvpTeam = 0;
  int mvpIndex = 0;
};

// ============================================================================
// 3. 144/240 FPS RLCS 2026/2027 Broadcast HUD & Post-Game Stats Renderer
// ============================================================================
struct BroadcastHudRenderer {
  BroadcastMeta meta;
  PostGameSnapshot post;
  EnemyTimeoutState enemyTimeout;
  bool vanillaTalkActive = false;
  bool userTimeoutCalled = false;
  bool prevF8Down = false;

  std::shared_ptr<ImageWrapper> imgHeader;
  std::shared_ptr<ImageWrapper> imgOtBanner;
  std::shared_ptr<ImageWrapper> imgLeftWing;
  std::shared_ptr<ImageWrapper> imgRightWing;
  std::shared_ptr<ImageWrapper> imgLeftLogo;
  std::shared_ptr<ImageWrapper> imgRightLogo;
  std::shared_ptr<ImageWrapper> imgPipsBar;
  std::shared_ptr<ImageWrapper> imgMvpStar;
  std::shared_ptr<ImageWrapper> imgToBlue;
  std::shared_ptr<ImageWrapper> imgToOrange;
  std::shared_ptr<ImageWrapper> imgPostBg;
  std::shared_ptr<ImageWrapper> imgGlowBlue;
  std::shared_ptr<ImageWrapper> imgGlowOrange;
  std::shared_ptr<ImageWrapper> imgSpark;
  std::shared_ptr<ImageWrapper> imgGoalBlue;
  std::shared_ptr<ImageWrapper> imgGoalOrange;
  std::shared_ptr<ImageWrapper> imgGoalSheen;
  std::shared_ptr<ImageWrapper> imgDigits[10];
  std::shared_ptr<ImageWrapper> imgColon;
  std::shared_ptr<ImageWrapper> imgPlus;
  std::shared_ptr<ImageWrapper> imgClkDigits[10];
  std::shared_ptr<ImageWrapper> imgClkColon;
  std::shared_ptr<ImageWrapper> imgClkPlus;
  std::shared_ptr<ImageWrapper> imgLbl[6]; // score, goals, assists, shots, saves, demos

  bool staticLoaded = false;
  long long loadedStaticVersion = -1;
  bool vanillaBugHidden = false;
  bool vanillaScorebugTransparent = false;
  int appliedVanillaScorebugY = 0;
  bool careerLive = false;
  long long loadedVer = -1;

  // Live animation state (144/240 FPS delta-time)
  std::chrono::steady_clock::time_point lastFrameTime = std::chrono::steady_clock::now();
  std::chrono::steady_clock::time_point lastMetaPoll = std::chrono::steady_clock::now() - std::chrono::seconds(5);
  float wingsAnim = 1.0f;      // 0 = compact live play, 1 = expanded full team name wings
  float wingsHoldTimer = 3.5f; // holds wings open on kickoff/goal/OT
  float otAnim = 0.0f;         // 0 = normal black clock, 1 = crimson OT + OVERTIME top banner
  float goalFlashBlue = 0.0f;
  float goalFlashOrange = 0.0f;
  float goalBannerBlue = 0.0f;   // 3.6s -> 0.0s animated RLCS GOAL! wing stinger
  float goalBannerOrange = 0.0f;
  float pulsePhase = 0.0f;
  int prevBlueScore = -1;
  int prevOrangeScore = -1;
  bool prevOvertime = false;

  static std::shared_ptr<ImageWrapper> loadImg(const std::filesystem::path& p) {
    if (!std::filesystem::exists(p)) return nullptr;
    auto img = std::make_shared<ImageWrapper>(p, true, false);
    img->LoadForCanvas();
    return img;
  }

  void loadStaticSprites(const std::filesystem::path& dir, long long spriteVer) {
    if (staticLoaded && spriteVer == loadedStaticVersion) return;
    auto ddir = dir / "digits";
    if (!std::filesystem::exists(ddir / "d_0.png")) return;
    for (int i = 0; i < 10; ++i) {
      imgDigits[i] = loadImg(ddir / ("d_" + std::to_string(i) + ".png"));
      auto cp = ddir / ("c_" + std::to_string(i) + ".png");
      imgClkDigits[i] = std::filesystem::exists(cp) ? loadImg(cp) : imgDigits[i];
    }
    imgColon = loadImg(ddir / "d_colon.png");
    imgPlus = loadImg(ddir / "d_plus.png");
    imgClkColon = std::filesystem::exists(ddir / "c_colon.png") ? loadImg(ddir / "c_colon.png") : imgColon;
    imgClkPlus = std::filesystem::exists(ddir / "c_plus.png") ? loadImg(ddir / "c_plus.png") : imgPlus;
    imgOtBanner = loadImg(dir / "ot_banner.png");
    imgMvpStar = loadImg(dir / "mvp_star.png");
    imgToBlue = loadImg(dir / "to_blue.png");
    imgToOrange = loadImg(dir / "to_orange.png");
    imgPostBg = loadImg(dir / "post_bg.png");
    imgGlowBlue = loadImg(dir / "glow_blue.png");
    imgGlowOrange = loadImg(dir / "glow_orange.png");
    imgSpark = loadImg(dir / "spark.png");
    imgGoalBlue = loadImg(dir / "goal_blue.png");
    imgGoalOrange = loadImg(dir / "goal_orange.png");
    imgGoalSheen = loadImg(dir / "goal_sheen.png");
    static const char* lblNames[6] = {"lbl_score.png", "lbl_goals.png", "lbl_assists.png", "lbl_shots.png", "lbl_saves.png", "lbl_demos.png"};
    for (int i = 0; i < 6; ++i) {
      imgLbl[i] = loadImg(dir / lblNames[i]);
    }
    staticLoaded = true;
    loadedStaticVersion = spriteVer;
  }

  static long long nowUnixMs() {
    return std::chrono::duration_cast<std::chrono::milliseconds>(
      std::chrono::system_clock::now().time_since_epoch()).count();
  }

  void pollMetaAndState(const std::filesystem::path& rlDir, bool force = false) {
    auto now = std::chrono::steady_clock::now();
    if (!force && std::chrono::duration_cast<std::chrono::milliseconds>(now - lastMetaPoll).count() < 350) return;
    lastMetaPoll = now;

    // Check if RL Career Hub has an active career match (match_state.json)
    careerLive = false;
    {
      std::ifstream ms(rlDir / "match_state.json", std::ios::in | std::ios::binary);
      if (ms.is_open()) {
        std::ostringstream ss;
        ss << ms.rdbuf();
        std::string raw = ss.str();
        careerLive = jsonGetBool(raw, "live", false);
      }
    }

    // Check if vanilla Team Talk (timeout) UI is open so we immediately yield screen control
    vanillaTalkActive = false;
    {
      std::ifstream ts(rlDir / "talk" / "state.json", std::ios::in | std::ios::binary);
      if (ts.is_open()) {
        std::ostringstream ss;
        ss << ts.rdbuf();
        vanillaTalkActive = jsonGetBool(ss.str(), "on", false);
      }
    }

    // Check if user queued their timeout in-game so Blue (||) disappears immediately on click!
    userTimeoutCalled = std::filesystem::exists(rlDir / "timeout" / "called") ||
                        std::filesystem::exists(rlDir / "timeout" / "called.json");

    // Check whether vanilla's scorebug/layout.json points to our transparent *-cp set (keeps original tactic-*.png UI!)
    vanillaScorebugTransparent = false;
    {
      std::ifstream sb(rlDir / "scorebug" / "layout.json", std::ios::in | std::ios::binary);
      if (sb.is_open()) {
        std::ostringstream ss;
        ss << sb.rdbuf();
        std::string sbSet = jsonGetStr(ss.str(), "set", "");
        if (sbSet.size() >= 3 && sbSet.compare(sbSet.size() - 3, 3, "-cp") == 0) {
          vanillaScorebugTransparent = true;
        }
      }
    }

    auto bdir = rlDir / "cp_broadcast";

    // Poll Enemy AI 60s Tactical Timeout banner state
    {
      EnemyTimeoutState et;
      std::ifstream ef(bdir / "enemy_timeout.json", std::ios::in | std::ios::binary);
      if (ef.is_open()) {
        std::ostringstream ss;
        ss << ef.rdbuf();
        std::string raw = ss.str();
        et.active = jsonGetBool(raw, "active", false);
        et.skipped = jsonGetBool(raw, "skipped", false);
        et.teamName = jsonGetStr(raw, "teamName", "OPPONENT");
        et.teamAbbrev = jsonGetStr(raw, "teamAbbrev", "OPP");
        et.duration = std::max(1, static_cast<int>(jsonGetInt(raw, "duration", 60)));
        et.endsAtMs = jsonGetInt(raw, "endsAt", 0);
        if (et.skipped || (et.endsAtMs > 0 && nowUnixMs() >= et.endsAtMs + 1500)) {
          et.active = false;
        }
      }
      enemyTimeout = std::move(et);
    }

    auto metaPath = bdir / "meta.json";
    std::ifstream in(metaPath, std::ios::in | std::ios::binary);
    if (!in.is_open()) {
      meta.loaded = false;
      return;
    }
    std::ostringstream ss;
    ss << in.rdbuf();
    std::string raw = ss.str();

    long long newVer = jsonGetInt(raw, "ver", 0);
    meta.enabled = jsonGetBool(raw, "enabled", true);
    meta.postGameEnabled = jsonGetBool(raw, "postGameEnabled", true);
    meta.leftTimeoutAvail = jsonGetBool(raw, "leftTimeoutAvail", true);
    meta.rightTimeoutAvail = jsonGetBool(raw, "rightTimeoutAvail", true);
    meta.matchId = jsonGetStr(raw, "matchId", "");
    meta.header = jsonGetStr(raw, "header", "RLCS | MATCH");
    meta.leftName = jsonGetStr(raw, "leftName", "BLUE");
    meta.leftAbbrev = jsonGetStr(raw, "leftAbbrev", "BLU");
    meta.rightName = jsonGetStr(raw, "rightName", "ORANGE");
    meta.rightAbbrev = jsonGetStr(raw, "rightAbbrev", "ORG");
    meta.leftWins = static_cast<int>(jsonGetInt(raw, "leftWins", 0));
    meta.rightWins = static_cast<int>(jsonGetInt(raw, "rightWins", 0));
    meta.bestOf = std::max(1, static_cast<int>(jsonGetInt(raw, "bestOf", 5)));
    meta.game = std::max(1, static_cast<int>(jsonGetInt(raw, "game", 1)));
    meta.ver = newVer;
    meta.loaded = true;

    long long spriteVer = jsonGetInt(raw, "version", 1);
    loadStaticSprites(bdir, spriteVer);
    if (newVer != loadedVer) {
      loadedVer = newVer;
      imgHeader = loadImg(bdir / "header.png");
      imgLeftWing = loadImg(bdir / "left_wing.png");
      imgRightWing = loadImg(bdir / "right_wing.png");
      imgLeftLogo = loadImg(bdir / "left_logo.png");
      imgRightLogo = loadImg(bdir / "right_logo.png");
      imgPipsBar = loadImg(bdir / "pips_bar.png");
    }
  }

  void setVanillaScorebugHidden(CVarManagerWrapper* cvar, bool hide) {
    if (!cvar) return;
    if (hide != vanillaBugHidden) {
      auto cv = cvar->getCvar("rlcareer_scorebug");
      if (!cv.IsNull()) {
        cv.setValue(hide ? 0 : 1);
        vanillaBugHidden = hide;
      }
    }
  }

  void resetVanillaScorebugY(CVarManagerWrapper* cvar) {
    if (!cvar || appliedVanillaScorebugY == 0) return;
    auto cy = cvar->getCvar("rlcareer_scorebug_y");
    if (!cy.IsNull()) {
      cy.setValue(0);
      appliedVanillaScorebugY = 0;
    }
  }

  void syncVanillaTacticsMode(CVarManagerWrapper* cvar, bool hudActive, bool isOT) {
    if (!cvar) return;
    if (!hudActive) {
      setVanillaScorebugHidden(cvar, false);
      resetVanillaScorebugY(cvar);
      return;
    }
    if (vanillaScorebugTransparent) {
      // Keep rlcareer_scorebug=1 so vanilla draws its 100% ORIGINAL tactic-*.png UI (Park the Bus .. All Out Attack)
      // while base.png & digits are transparent! Align Y right beneath our RLCS 2026 Top Bar!
      setVanillaScorebugHidden(cvar, false);
      int wantY = isOT ? 12 : -14;
      if (wantY != appliedVanillaScorebugY) {
        auto cy = cvar->getCvar("rlcareer_scorebug_y");
        if (!cy.IsNull()) {
          cy.setValue(wantY);
          appliedVanillaScorebugY = wantY;
        }
      }
    } else {
      setVanillaScorebugHidden(cvar, true);
      resetVanillaScorebugY(cvar);
    }
  }

  void triggerWingsExpand(float holdSec) {
    wingsHoldTimer = std::max(wingsHoldTimer, holdSec);
  }

  void onKickoffBegin() {
    if (post.active) {
      post.active = false;
      post.fadingOut = false;
      enemyTimeout.active = false;
    }
    goalBannerBlue = 0.0f;
    goalBannerOrange = 0.0f;
    triggerWingsExpand(3.6f);
  }

  void onMatchEnded(GameWrapper* gw, const std::filesystem::path& rlDir, const std::string& careerName) {
    if (!gw || gw->IsInOnlineGame() || gw->IsInFreeplay() || gw->IsInCustomTraining() || gw->IsInReplay()) return;
    pollMetaAndState(rlDir, true);
    if (!meta.loaded || !meta.postGameEnabled) return;

    auto srv = gw->GetCurrentGameState();
    if (!srv) return;

    goalBannerBlue = 0.0f;
    goalBannerOrange = 0.0f;

    const std::string cleanCareer = sanitizeAsciiName(careerName, "PLAYER");

    PostGameSnapshot snap;
    snap.active = true;
    snap.fadingOut = false;
    snap.leftArena = false;
    snap.endedSrvAddr = srv.memory_address;
    snap.elapsed = 0.0f;
    snap.overtime = srv.GetbOverTime() != 0;
    snap.otSeconds = snap.overtime ? std::max(0, static_cast<int>(std::round(srv.GetOvertimeTimePlayed()))) : 0;
    snap.bestOf = meta.bestOf;

    auto teams = srv.GetTeams();
    for (int i = 0; i < teams.Count(); ++i) {
      auto t = teams.Get(i);
      if (!t) continue;
      if (t.GetTeamNum() == 0) snap.blueScore = t.GetScore();
      else if (t.GetTeamNum() == 1) snap.orangeScore = t.GetScore();
    }

    snap.leftWinsAfter = meta.leftWins + (snap.blueScore > snap.orangeScore ? 1 : 0);
    snap.rightWinsAfter = meta.rightWins + (snap.orangeScore > snap.blueScore ? 1 : 0);

    auto pris = srv.GetPRIs();
    for (int i = 0; i < pris.Count(); ++i) {
      auto p = pris.Get(i);
      if (!p || p.IsSpectator()) continue;
      int tn = p.GetTeamNum();
      if (tn != 0 && tn != 1) continue;
      PostGamePlayer pp;
      const bool isLocalHuman = (!p.GetbBot() || p.IsLocalPlayerPRI());
      std::string rawName = p.GetPlayerName().ToString();
      if (isLocalHuman && !careerName.empty()) {
        pp.name = cleanCareer;
      } else {
        pp.name = sanitizeAsciiName(rawName, isLocalHuman ? cleanCareer : "PLAYER");
      }
      pp.team = tn;
      pp.score = p.GetMatchScore();
      pp.goals = p.GetMatchGoals();
      pp.assists = p.GetMatchAssists();
      pp.shots = p.GetMatchShots();
      pp.saves = p.GetMatchSaves();
      pp.demos = p.GetMatchDemolishes();
      if (tn == 0) snap.blue.push_back(std::move(pp));
      else snap.orange.push_back(std::move(pp));
    }

    auto byScore = [](const PostGamePlayer& a, const PostGamePlayer& b) { return a.score > b.score; };
    std::sort(snap.blue.begin(), snap.blue.end(), byScore);
    std::sort(snap.orange.begin(), snap.orange.end(), byScore);

    snap.mvpTeam = (snap.blueScore >= snap.orangeScore) ? 0 : 1;
    snap.mvpIndex = 0;

    // Persist OT duration so broadcast-engine.js curtain.renderHub matches exact +M:SS!
    try {
      auto otPath = rlDir / "cp_broadcast" / "last_ot.json";
      std::ofstream out(otPath, std::ios::out | std::ios::binary | std::ios::trunc);
      if (out.is_open()) {
        out << "{\"overtime\":" << (snap.overtime ? "true" : "false") << ",\"otSeconds\":" << snap.otSeconds << "}";
      }
    } catch (...) { }

    if (!snap.blue.empty() || !snap.orange.empty()) {
      post = std::move(snap);
    }
  }

  // Draw crisp pre-rendered geometric slashed-zero RLCS digit string centered at (cx, cy)!
  void drawGlyphString(CanvasWrapper& canvas, const std::string& str, float cx, float cy, float targetH, LinearColor col, bool clockFont = false) {
    if (str.empty()) return;
    const float baseH = 112.0f;
    const float sc = targetH / baseH;
    std::vector<ImageWrapper*> imgs;
    imgs.reserve(str.size());
    float totalW = 0.0f;
    const float kerning = (clockFont ? -8.0f : -5.0f) * sc;
    for (char c : str) {
      ImageWrapper* im = nullptr;
      if (c >= '0' && c <= '9') im = (clockFont ? imgClkDigits[c - '0'] : imgDigits[c - '0']).get();
      else if (c == ':') im = (clockFont ? imgClkColon : imgColon).get();
      else if (c == '+') im = (clockFont ? imgClkPlus : imgPlus).get();
      if (im && im->IsLoadedForCanvas()) {
        imgs.push_back(im);
        totalW += im->GetSizeF().X * sc;
      }
    }
    if (imgs.empty()) {
      // Fallback text if digit sprites haven't been exported yet
      canvas.SetColor(col);
      float ts = std::max(1.0f, targetH / 16.0f);
      auto sz = canvas.GetStringSize(str, ts, ts);
      canvas.SetPosition(Vector2F{cx - sz.X * 0.5f, cy - sz.Y * 0.5f});
      canvas.DrawString(str, ts, ts, true);
      return;
    }
    totalW += kerning * static_cast<float>(imgs.size() > 0 ? imgs.size() - 1 : 0);
    float x = cx - totalW * 0.5f;
    float y = cy - targetH * 0.5f;
    canvas.SetColor(col);
    for (size_t i = 0; i < imgs.size(); ++i) {
      canvas.SetPosition(Vector2F{x, y});
      canvas.DrawTexture(imgs[i], sc);
      x += imgs[i]->GetSizeF().X * sc + kerning;
    }
  }

  void drawCenteredImg(CanvasWrapper& canvas, ImageWrapper* img, float x, float y, float w, float h, LinearColor col) {
    if (!img || !img->IsLoadedForCanvas()) return;
    auto sz = img->GetSizeF();
    if (sz.X <= 0.0f || sz.Y <= 0.0f) return;
    float sc = std::min(w / sz.X, h / sz.Y);
    float dw = sz.X * sc;
    float dh = sz.Y * sc;
    canvas.SetColor(col);
    canvas.SetPosition(Vector2F{x + (w - dw) * 0.5f, y + (h - dh) * 0.5f});
    canvas.DrawTexture(img, sc);
  }

  void drawFillRect(CanvasWrapper& canvas, float x, float y, float w, float h, LinearColor col) {
    if (w <= 0.0f || h <= 0.0f || col.A <= 0.5f) return;
    canvas.SetColor(col);
    canvas.SetPosition(Vector2F{x, y});
    canvas.FillBox(Vector2F{w, h});
  }

  void drawBorderRect(CanvasWrapper& canvas, float x, float y, float w, float h, float t, LinearColor col) {
    drawFillRect(canvas, x, y, w, t, col);
    drawFillRect(canvas, x, y + h - t, w, t, col);
    drawFillRect(canvas, x, y, t, h, col);
    drawFillRect(canvas, x + w - t, y, t, h, col);
  }

  // ==========================================================================
  // RENDER A: 144/240 FPS RLCS 2026/2027 IN-GAME TOP BAR HUD (Zero Sponsors!)
  // ==========================================================================
  void renderTopBar(CanvasWrapper& canvas, ServerWrapper& srv, float dt) {
    auto screen = canvas.GetSize();
    const float sw = static_cast<float>(screen.X);
    const float sh = static_cast<float>(screen.Y);
    if (sw < 640.0f || sh < 360.0f) return;
    const float s = sh / 1080.0f;

    int bScore = 0, oScore = 0;
    auto teams = srv.GetTeams();
    for (int i = 0; i < teams.Count(); ++i) {
      auto t = teams.Get(i);
      if (!t) continue;
      if (t.GetTeamNum() == 0) bScore = t.GetScore();
      else if (t.GetTeamNum() == 1) oScore = t.GetScore();
    }
    const bool isOT = srv.GetbOverTime() != 0;
    const int secRem = std::max(0, srv.GetSecondsRemaining());
    const int otSec = isOT ? std::max(0, static_cast<int>(srv.GetOvertimeTimePlayed())) : 0;

    // Detect score changes -> trigger goal flash + animated RLCS GOAL! wing celebration + full club names!
    if (prevBlueScore >= 0 && bScore > prevBlueScore) {
      goalFlashBlue = 1.0f;
      goalBannerBlue = 3.6f;
      goalBannerOrange = 0.0f;
      triggerWingsExpand(5.2f);
    }
    if (prevOrangeScore >= 0 && oScore > prevOrangeScore) {
      goalFlashOrange = 1.0f;
      goalBannerOrange = 3.6f;
      goalBannerBlue = 0.0f;
      triggerWingsExpand(5.2f);
    }
    if (isOT && !prevOvertime) {
      triggerWingsExpand(4.0f);
    }
    prevBlueScore = bScore;
    prevOrangeScore = oScore;
    prevOvertime = isOT;

    // Update smooth delta-time animations
    if (wingsHoldTimer > 0.0f) {
      wingsHoldTimer = std::max(0.0f, wingsHoldTimer - dt);
      wingsAnim = clamp01(wingsAnim + dt * 3.8f);
    } else {
      wingsAnim = clamp01(wingsAnim - dt * 2.8f);
    }
    otAnim = clamp01(otAnim + (isOT ? dt * 2.6f : -dt * 3.5f));
    goalFlashBlue = std::max(0.0f, goalFlashBlue - dt * 1.45f);
    goalFlashOrange = std::max(0.0f, goalFlashOrange - dt * 1.45f);
    goalBannerBlue = std::max(0.0f, goalBannerBlue - dt);
    goalBannerOrange = std::max(0.0f, goalBannerOrange - dt);
    pulsePhase += dt * 4.2f;

    const float wingsE = easeOutExpo(wingsAnim);
    const float otE = easeOutCubic(otAnim);

    const float cx = sw * 0.5f;
    const float otHMax = 27.0f * s;
    const float otH = otHMax * otE;
    const float hdrH = 32.0f * s;
    const float rowH = 73.0f * s;
    const float pipH = 25.0f * s;

    // Slightly larger RLCS 2026 top-bar proportions (+14%: 532px wide @1080p: 86 | 94 | 172 | 94 | 86)
    const float logoW = 86.0f * s;
    const float scoreW = 94.0f * s;
    const float clockW = 172.0f * s;
    const float coreW = logoW * 2.0f + scoreW * 2.0f + clockW; // 532 * s
    const float wingMaxW = 250.0f * s;
    const float wingSlide = wingMaxW * wingsE;
    const float totalW = coreW + wingSlide * 2.0f;

    const float coreLeft = cx - coreW * 0.5f;
    const float rowY = otH + hdrH;

    // 1. OVERTIME Banner sliding cleanly from top (exact coreW, ZERO sponsors!)
    if (otE > 0.01f) {
      float otX = coreLeft;
      float otY = otH - otHMax;
      if (imgOtBanner && imgOtBanner->IsLoadedForCanvas()) {
        drawCenteredImg(canvas, imgOtBanner.get(), otX, otY, coreW, otHMax, LinearColor{255, 255, 255, 255.0f * otE});
      } else {
        drawFillRect(canvas, otX, 0.0f, coreW, otH, LinearColor{28, 139, 214, 245.0f * otE});
      }
    }

    // 2. Stage Header Strip + Dynamic Blue/Orange (||) Timeout Circles (disappear cleanly once used!)
    drawFillRect(canvas, cx - totalW * 0.5f, otH, totalW, hdrH, LinearColor{20, 23, 28, 245});
    if (imgHeader && imgHeader->IsLoadedForCanvas()) {
      drawCenteredImg(canvas, imgHeader.get(), coreLeft, otH, coreW, hdrH, LinearColor{255, 255, 255, 255});
    }
    const float toSz = 22.0f * s;
    const float toY = otH + (hdrH - toSz) * 0.5f;
    const bool showLeftTo = meta.leftTimeoutAvail && !userTimeoutCalled;
    const bool showRightTo = meta.rightTimeoutAvail;
    if (showLeftTo && imgToBlue && imgToBlue->IsLoadedForCanvas()) {
      drawCenteredImg(canvas, imgToBlue.get(), coreLeft + 8.0f * s, toY, toSz, toSz, LinearColor{255, 255, 255, 255});
    }
    if (showRightTo && imgToOrange && imgToOrange->IsLoadedForCanvas()) {
      drawCenteredImg(canvas, imgToOrange.get(), coreLeft + coreW - toSz - 8.0f * s, toY, toSz, toSz, LinearColor{255, 255, 255, 255});
    }

    // 3. Expanding Full-Team-Name Wings + Electric Animated RLCS GOAL! Stinger Celebration!
    if (wingsE > 0.01f) {
      const float wingAlpha = clamp01(wingsE * 1.6f) * 255.0f;
      const float lwX = coreLeft - wingSlide;
      drawFillRect(canvas, lwX, rowY, wingSlide, rowH, LinearColor{0, 0, 0, wingAlpha});
      if (imgLeftWing && imgLeftWing->IsLoadedForCanvas()) {
        drawCenteredImg(canvas, imgLeftWing.get(), lwX, rowY, wingMaxW, rowH, LinearColor{255, 255, 255, wingAlpha});
      }
      drawFillRect(canvas, lwX, rowY + rowH - 4.5f * s, wingSlide, 4.5f * s, LinearColor{28, 139, 214, wingAlpha});

      // Animated Blue GOAL! Stinger Overlay (wipes outward on goal -> holds 2.2s with dual light sheen -> crossfades cleanly to full team name!)
      if (goalBannerBlue > 0.01f) {
        const float age = 3.6f - goalBannerBlue;
        const float wipeIn = easeOutExpo(age / 0.28f);
        const float fadeOut = (age > 2.20f) ? clamp01(1.0f - (age - 2.20f) / 0.55f) : 1.0f;
        const float gA = fadeOut * wingAlpha;
        if (gA > 1.0f) {
          const float gW = wingSlide * wipeIn;
          const float gX = coreLeft - gW;
          drawFillRect(canvas, gX, rowY, gW, rowH, LinearColor{28, 139, 214, gA});
          if (imgGoalBlue && imgGoalBlue->IsLoadedForCanvas()) {
            float punch = 1.0f + 0.08f * (1.0f - clamp01(age / 0.30f));
            float bw = wingMaxW * punch;
            float bh = rowH * punch;
            drawCenteredImg(canvas, imgGoalBlue.get(), lwX + (wingMaxW - bw) * 0.5f, rowY + (rowH - bh) * 0.5f, bw, bh, LinearColor{255, 255, 255, gA});
          } else {
            canvas.SetColor(LinearColor{255, 255, 255, gA});
            float gts = 2.6f * s;
            auto gsz = canvas.GetStringSize("GOAL!", gts, gts);
            canvas.SetPosition(Vector2F{lwX + (wingSlide - gsz.X) * 0.5f, rowY + (rowH - gsz.Y) * 0.5f});
            canvas.DrawString("GOAL!", gts, gts, true);
          }
          // Glossy broadcast light-sheen sweep racing across wing (two passes: 0.10s and 1.10s)
          auto drawSheen = [&](float startAge) {
            float p = (age - startAge) / 0.58f;
            if (p <= 0.0f || p >= 1.0f || !imgGoalSheen || !imgGoalSheen->IsLoadedForCanvas()) return;
            float shW = 92.0f * s;
            float sx = (coreLeft - shW * 0.4f) - p * (wingSlide + shW * 0.4f);
            if (sx < lwX) sx = lwX;
            if (sx + shW > coreLeft) shW = std::max(0.0f, coreLeft - sx);
            if (shW > 8.0f * s) {
              float sa = std::sin(p * 3.14159265f) * 235.0f * fadeOut;
              drawCenteredImg(canvas, imgGoalSheen.get(), sx, rowY, shW, rowH, LinearColor{255, 255, 255, sa});
            }
          };
          drawSheen(0.10f);
          drawSheen(1.10f);
          // Pulsing white energy rail along bottom edge
          float railPulse = 0.70f + 0.30f * std::sin(age * 11.0f);
          drawFillRect(canvas, gX, rowY + rowH - 5.0f * s, gW, 5.0f * s, LinearColor{255, 255, 255, gA * railPulse});
        }
      }
      if (goalFlashBlue > 0.01f) {
        drawFillRect(canvas, lwX, rowY, wingSlide, rowH, LinearColor{186, 230, 253, 125.0f * goalFlashBlue});
      }

      const float rwRight = coreLeft + coreW + wingSlide;
      const float rwX = rwRight - wingMaxW;
      drawFillRect(canvas, coreLeft + coreW, rowY, wingSlide, rowH, LinearColor{0, 0, 0, wingAlpha});
      if (imgRightWing && imgRightWing->IsLoadedForCanvas()) {
        drawCenteredImg(canvas, imgRightWing.get(), rwX, rowY, wingMaxW, rowH, LinearColor{255, 255, 255, wingAlpha});
      }
      drawFillRect(canvas, coreLeft + coreW, rowY + rowH - 4.5f * s, wingSlide, 4.5f * s, LinearColor{238, 92, 24, wingAlpha});

      // Animated Orange GOAL! Stinger Overlay
      if (goalBannerOrange > 0.01f) {
        const float age = 3.6f - goalBannerOrange;
        const float wipeIn = easeOutExpo(age / 0.28f);
        const float fadeOut = (age > 2.20f) ? clamp01(1.0f - (age - 2.20f) / 0.55f) : 1.0f;
        const float gA = fadeOut * wingAlpha;
        if (gA > 1.0f) {
          const float gW = wingSlide * wipeIn;
          const float gX = coreLeft + coreW;
          drawFillRect(canvas, gX, rowY, gW, rowH, LinearColor{238, 92, 24, gA});
          if (imgGoalOrange && imgGoalOrange->IsLoadedForCanvas()) {
            float punch = 1.0f + 0.08f * (1.0f - clamp01(age / 0.30f));
            float bw = wingMaxW * punch;
            float bh = rowH * punch;
            drawCenteredImg(canvas, imgGoalOrange.get(), rwX + (wingMaxW - bw) * 0.5f, rowY + (rowH - bh) * 0.5f, bw, bh, LinearColor{255, 255, 255, gA});
          } else {
            canvas.SetColor(LinearColor{255, 255, 255, gA});
            float gts = 2.6f * s;
            auto gsz = canvas.GetStringSize("GOAL!", gts, gts);
            canvas.SetPosition(Vector2F{gX + (wingSlide - gsz.X) * 0.5f, rowY + (rowH - gsz.Y) * 0.5f});
            canvas.DrawString("GOAL!", gts, gts, true);
          }
          auto drawSheenR = [&](float startAge) {
            float p = (age - startAge) / 0.58f;
            if (p <= 0.0f || p >= 1.0f || !imgGoalSheen || !imgGoalSheen->IsLoadedForCanvas()) return;
            float shW = 92.0f * s;
            float sx = gX + p * (wingSlide - shW * 0.6f);
            if (sx + shW > rwRight) shW = std::max(0.0f, rwRight - sx);
            if (shW > 8.0f * s) {
              float sa = std::sin(p * 3.14159265f) * 235.0f * fadeOut;
              drawCenteredImg(canvas, imgGoalSheen.get(), sx, rowY, shW, rowH, LinearColor{255, 255, 255, sa});
            }
          };
          drawSheenR(0.10f);
          drawSheenR(1.10f);
          float railPulse = 0.70f + 0.30f * std::sin(age * 11.0f);
          drawFillRect(canvas, gX, rowY + rowH - 5.0f * s, gW, 5.0f * s, LinearColor{255, 255, 255, gA * railPulse});
        }
      }
      if (goalFlashOrange > 0.01f) {
        drawFillRect(canvas, coreLeft + coreW, rowY, wingSlide, rowH, LinearColor{254, 215, 170, 125.0f * goalFlashOrange});
      }
    }

    // 4. Core Bar drawn ON TOP of retracted wings: [Left Logo][Blue Score][Clock][Orange Score][Right Logo]
    float curX = coreLeft;
    const float divW = std::max(1.5f, 2.0f * s);
    const LinearColor whiteLine{255, 255, 255, 248};

    // Left Logo Box (pure jet black #000000)
    drawFillRect(canvas, curX, rowY, logoW, rowH, LinearColor{0, 0, 0, 255});
    if (imgLeftLogo && imgLeftLogo->IsLoadedForCanvas()) {
      drawCenteredImg(canvas, imgLeftLogo.get(), curX, rowY, logoW, rowH, LinearColor{255, 255, 255, 255});
    }
    curX += logoW;
    drawFillRect(canvas, curX - divW * 0.5f, rowY, divW, rowH, whiteLine);

    // Blue Score Tile (#1c8bd6 + goal flash & elastic digit pop!)
    {
      float fl = goalFlashBlue;
      LinearColor bg{28.0f + 135.0f * fl, 139.0f + 95.0f * fl, 214.0f + 41.0f * fl, 255.0f};
      drawFillRect(canvas, curX, rowY, scoreW, rowH, bg);
      float popH = 59.0f * s * (1.0f + 0.24f * easeOutCubic(fl));
      drawGlyphString(canvas, std::to_string(bScore), curX + scoreW * 0.5f, rowY + rowH * 0.5f, popH, LinearColor{255, 255, 255, 255}, false);
    }
    curX += scoreW;
    drawFillRect(canvas, curX - divW * 0.5f, rowY, divW, rowH, whiteLine);

    // Center Clock Tile (Pure Black #000000 -> Pulsing Crimson #c91d22 in Overtime!)
    {
      float pulse = isOT ? (0.5f + 0.5f * std::sin(pulsePhase)) : 0.0f;
      LinearColor clkBg{
        (195.0f + 22.0f * pulse) * otE,
        (26.0f + 8.0f * pulse) * otE,
        (32.0f + 6.0f * pulse) * otE,
        255.0f
      };
      drawFillRect(canvas, curX, rowY, clockW, rowH, clkBg);

      int dispSec = isOT ? otSec : secRem;
      int m = dispSec / 60;
      int r = dispSec % 60;
      std::string clkStr = (isOT ? "+" : "") + std::to_string(m) + ":" + (r < 10 ? "0" : "") + std::to_string(r);
      float clkH = (isOT ? 43.0f : 52.0f) * s;
      drawGlyphString(canvas, clkStr, curX + clockW * 0.5f, rowY + rowH * 0.5f, clkH, LinearColor{255, 255, 255, 255}, true);
    }
    curX += clockW;
    drawFillRect(canvas, curX - divW * 0.5f, rowY, divW, rowH, whiteLine);

    // Orange Score Tile (#ee5c18 + goal flash & elastic digit pop!)
    {
      float fl = goalFlashOrange;
      LinearColor bg{238.0f + 17.0f * fl, 92.0f + 125.0f * fl, 24.0f + 115.0f * fl, 255.0f};
      drawFillRect(canvas, curX, rowY, scoreW, rowH, bg);
      float popH = 59.0f * s * (1.0f + 0.24f * easeOutCubic(fl));
      drawGlyphString(canvas, std::to_string(oScore), curX + scoreW * 0.5f, rowY + rowH * 0.5f, popH, LinearColor{255, 255, 255, 255}, false);
    }
    curX += scoreW;
    drawFillRect(canvas, curX - divW * 0.5f, rowY, divW, rowH, whiteLine);

    // Right Logo Box (pure jet black #000000)
    drawFillRect(canvas, curX, rowY, logoW, rowH, LinearColor{0, 0, 0, 255});
    if (imgRightLogo && imgRightLogo->IsLoadedForCanvas()) {
      drawCenteredImg(canvas, imgRightLogo.get(), curX, rowY, logoW, rowH, LinearColor{255, 255, 255, 255});
    }

    // Crisp 2px pure white outer frame around the score row (exact RLCS 2026 look!)
    drawBorderRect(canvas, cx - totalW * 0.5f, rowY, totalW, rowH, std::max(1.5f, 2.0f * s), whiteLine);

    // 5. Full-Width Series Pips Bar underneath core bar (exact same coreW width as main row!)
    const float pipY = rowY + rowH;
    drawFillRect(canvas, coreLeft, pipY, coreW, pipH, LinearColor{18, 21, 26, 250});
    if (imgPipsBar && imgPipsBar->IsLoadedForCanvas()) {
      drawCenteredImg(canvas, imgPipsBar.get(), coreLeft, pipY, coreW, pipH, LinearColor{255, 255, 255, 255});
    }
  }

  // ==========================================================================
  // RENDER B: 144/240 FPS ANIMATED RLCS 2026 POST-GAME STATS SCREEN (48:00-48:17!)
  // ==========================================================================
  void renderPostGameScreen(CanvasWrapper& canvas, float dt) {
    if (!post.active) return;

    post.elapsed += dt;
    float masterA = clamp01(post.elapsed / 0.40f);
    if (post.fadingOut) {
      post.fadeOutTimer += dt;
      masterA *= clamp01(1.0f - post.fadeOutTimer / 0.35f);
      if (post.fadeOutTimer >= 0.35f) {
        post.active = false;
        return;
      }
    }

    auto screen = canvas.GetSize();
    const float sw = static_cast<float>(screen.X);
    const float sh = static_cast<float>(screen.Y);
    if (sw < 640.0f || sh < 360.0f) return;
    const float s = sh / 1080.0f;
    const float cx = sw * 0.5f;

    // 1. Sleek Moody RLCS 2026 Studio Backdrop + Breathing Blue/Orange Rim Auras + Drifting Stadium Bokeh Embers!
    //    (100% alpha-safe DrawTexture — ZERO UE3 FillTriangle white-bar artifacts & ZERO harsh white lines!)
    drawFillRect(canvas, 0.0f, 0.0f, sw, sh, LinearColor{10, 12, 17, 255.0f * masterA});
    if (imgPostBg && imgPostBg->IsLoadedForCanvas()) {
      auto bgSz = imgPostBg->GetSizeF();
      if (bgSz.X > 0.0f && bgSz.Y > 0.0f) {
        float scBg = std::max(sw / bgSz.X, sh / bgSz.Y);
        float bw = bgSz.X * scBg;
        float bh = bgSz.Y * scBg;
        canvas.SetColor(LinearColor{255, 255, 255, 255.0f * masterA});
        canvas.SetPosition(Vector2F{(sw - bw) * 0.5f, (sh - bh) * 0.5f});
        canvas.DrawTexture(imgPostBg.get(), scBg);
      }
    }

    // Gentle breathing team rim glows along left (Blue) and right (Orange) flanks
    const float glowSz = 780.0f * s;
    const float swayY = std::sin(post.elapsed * 0.65f) * 68.0f * s;
    const float blueBreath = (0.58f + 0.28f * std::sin(post.elapsed * 1.05f)) * masterA;
    const float orangeBreath = (0.58f + 0.28f * std::cos(post.elapsed * 1.05f + 0.8f)) * masterA;
    if (imgGlowBlue && imgGlowBlue->IsLoadedForCanvas()) {
      drawCenteredImg(canvas, imgGlowBlue.get(), -glowSz * 0.34f, sh * 0.24f + swayY, glowSz, glowSz, LinearColor{255, 255, 255, 235.0f * blueBreath});
    }
    if (imgGlowOrange && imgGlowOrange->IsLoadedForCanvas()) {
      drawCenteredImg(canvas, imgGlowOrange.get(), sw - glowSz * 0.66f, sh * 0.24f - swayY, glowSz, glowSz, LinearColor{255, 255, 255, 235.0f * orangeBreath});
    }

    // Subtle rising arena bokeh light embers (18 deterministic soft sparks drifting lazily upward!)
    if (imgSpark && imgSpark->IsLoadedForCanvas()) {
      for (int i = 0; i < 18; ++i) {
        float seed = static_cast<float>(i) * 1.6180339f;
        float speed = 0.045f + std::fmod(seed * 0.37f, 0.055f);
        float phase = std::fmod(seed * 0.29f + post.elapsed * speed, 1.0f);
        float py = sh * (1.04f - phase * 1.12f);
        float baseX = std::fmod(seed * 0.73f + 0.08f, 0.92f) * sw;
        float px = baseX + std::sin(post.elapsed * (0.7f + (i % 4) * 0.22f) + seed * 4.0f) * 24.0f * s;
        float pSz = (8.0f + static_cast<float>(i % 5) * 3.0f) * s;
        float edgeFade = std::sin(phase * 3.14159265f);
        float pa = (36.0f + static_cast<float>((i * 19) % 48)) * edgeFade * masterA;
        LinearColor sc = (px < sw * 0.38f) ? LinearColor{96, 195, 255, pa}
                       : (px > sw * 0.62f) ? LinearColor{255, 148, 72, pa}
                       : LinearColor{225, 238, 255, pa * 0.8f};
        drawCenteredImg(canvas, imgSpark.get(), px - pSz * 0.5f, py - pSz * 0.5f, pSz, pSz, sc);
      }
    }

    // 2. Top Expanded Broadcast Header Bar (slides smoothly from -50px -> 32px!)
    const float hdrE = easeOutCubic(post.elapsed / 0.50f);
    const float hdrOffsetY = -50.0f * s * (1.0f - hdrE);
    const float barW = 1520.0f * s;
    const float barX = cx - barW * 0.5f;
    const float stageH = 44.0f * s;
    const float mainH = 98.0f * s;
    const float topY = 30.0f * s + hdrOffsetY;

    // Stage Banner + Dynamic Blue/Orange (||) Timeout Circles
    drawFillRect(canvas, barX, topY, barW, stageH, LinearColor{18, 21, 27, 245.0f * hdrE * masterA});
    if (imgHeader && imgHeader->IsLoadedForCanvas()) {
      drawCenteredImg(canvas, imgHeader.get(), barX, topY, barW, stageH, LinearColor{255, 255, 255, 255.0f * hdrE * masterA});
    }
    const float postToSz = 26.0f * s;
    const float postToY = topY + (stageH - postToSz) * 0.5f;
    if (meta.leftTimeoutAvail && !userTimeoutCalled && imgToBlue && imgToBlue->IsLoadedForCanvas()) {
      drawCenteredImg(canvas, imgToBlue.get(), barX + 16.0f * s, postToY, postToSz, postToSz, LinearColor{255, 255, 255, 255.0f * hdrE * masterA});
    }
    if (meta.rightTimeoutAvail && imgToOrange && imgToOrange->IsLoadedForCanvas()) {
      drawCenteredImg(canvas, imgToOrange.get(), barX + barW - postToSz - 16.0f * s, postToY, postToSz, postToSz, LinearColor{255, 255, 255, 255.0f * hdrE * masterA});
    }

    const float rowY = topY + stageH;
    const float clkW = 154.0f * s;
    const float scW = 108.0f * s;
    const float lgW = 104.0f * s;
    const float wingW = (barW - clkW - scW * 2.0f - lgW * 2.0f) * 0.5f;
    const float aBar = 255.0f * hdrE * masterA;

    // Pure seamless black fill across the entire top row!
    drawFillRect(canvas, barX, rowY, barW, mainH, LinearColor{0, 0, 0, aBar});

    // Left Wing (Blue full club name — edge-to-edge pure black!)
    float x = barX;
    if (imgLeftWing && imgLeftWing->IsLoadedForCanvas()) {
      drawCenteredImg(canvas, imgLeftWing.get(), x, rowY, wingW, mainH, LinearColor{255, 255, 255, aBar});
    }
    x += wingW;
    drawFillRect(canvas, x - 1.0f * s, rowY, 2.0f * s, mainH, LinearColor{255, 255, 255, aBar});

    // Left Logo
    if (imgLeftLogo && imgLeftLogo->IsLoadedForCanvas()) {
      drawCenteredImg(canvas, imgLeftLogo.get(), x, rowY, lgW, mainH, LinearColor{255, 255, 255, aBar});
    }
    x += lgW;
    drawFillRect(canvas, x - 1.0f * s, rowY, 2.0f * s, mainH, LinearColor{255, 255, 255, aBar});

    // Blue Score
    drawGlyphString(canvas, std::to_string(post.blueScore), x + scW * 0.5f, rowY + mainH * 0.47f, 68.0f * s, LinearColor{255, 255, 255, aBar});
    // One continuous Blue bottom accent stripe under Left Wing + Left Logo + Blue Score!
    drawFillRect(canvas, barX, rowY + mainH - 6.0f * s, wingW + lgW + scW, 6.0f * s, LinearColor{28, 139, 214, aBar});
    x += scW;
    drawFillRect(canvas, x - 1.0f * s, rowY, 2.0f * s, mainH, LinearColor{255, 255, 255, aBar});

    // Center OT / FINAL Clock Tile (exact match to WASSUP vs LSF white OT top + red +1:00 bottom!)
    if (post.overtime) {
      float otTopH = 40.0f * s;
      drawFillRect(canvas, x, rowY, clkW, otTopH, LinearColor{255, 255, 255, aBar});
      canvas.SetColor(LinearColor{10, 12, 18, aBar});
      float otTs = 2.0f * s;
      auto otSz = canvas.GetStringSize("OT", otTs, otTs);
      canvas.SetPosition(Vector2F{x + (clkW - otSz.X) * 0.5f, rowY + (otTopH - otSz.Y) * 0.5f});
      canvas.DrawString("OT", otTs, otTs, false);

      drawFillRect(canvas, x, rowY + otTopH, clkW, mainH - otTopH, LinearColor{190, 24, 34, aBar});
      int m = post.otSeconds / 60;
      int r = post.otSeconds % 60;
      std::string otStr = "+" + std::to_string(m) + ":" + (r < 10 ? "0" : "") + std::to_string(r);
      drawGlyphString(canvas, otStr, x + clkW * 0.5f, rowY + otTopH + (mainH - otTopH) * 0.5f, 36.0f * s, LinearColor{255, 255, 255, aBar}, true);
    } else {
      float fTopH = 38.0f * s;
      drawFillRect(canvas, x, rowY, clkW, fTopH, LinearColor{255, 255, 255, aBar});
      canvas.SetColor(LinearColor{10, 12, 18, aBar});
      float fTs = 1.55f * s;
      auto fSz = canvas.GetStringSize("FINAL", fTs, fTs);
      canvas.SetPosition(Vector2F{x + (clkW - fSz.X) * 0.5f, rowY + (fTopH - fSz.Y) * 0.5f});
      canvas.DrawString("FINAL", fTs, fTs, false);
      drawFillRect(canvas, x, rowY + fTopH, clkW, mainH - fTopH, LinearColor{0, 0, 0, aBar});
      drawGlyphString(canvas, "0:00", x + clkW * 0.5f, rowY + fTopH + (mainH - fTopH) * 0.5f, 36.0f * s, LinearColor{255, 255, 255, aBar}, true);
    }
    x += clkW;
    drawFillRect(canvas, x - 1.0f * s, rowY, 2.0f * s, mainH, LinearColor{255, 255, 255, aBar});

    // Orange Score
    const float rightSideStart = x;
    drawGlyphString(canvas, std::to_string(post.orangeScore), x + scW * 0.5f, rowY + mainH * 0.47f, 68.0f * s, LinearColor{255, 255, 255, aBar});
    x += scW;
    drawFillRect(canvas, x - 1.0f * s, rowY, 2.0f * s, mainH, LinearColor{255, 255, 255, aBar});

    // Right Logo
    if (imgRightLogo && imgRightLogo->IsLoadedForCanvas()) {
      drawCenteredImg(canvas, imgRightLogo.get(), x, rowY, lgW, mainH, LinearColor{255, 255, 255, aBar});
    }
    x += lgW;
    drawFillRect(canvas, x - 1.0f * s, rowY, 2.0f * s, mainH, LinearColor{255, 255, 255, aBar});

    // Right Wing (Orange full club name — edge-to-edge pure black!)
    if (imgRightWing && imgRightWing->IsLoadedForCanvas()) {
      drawCenteredImg(canvas, imgRightWing.get(), x, rowY, wingW, mainH, LinearColor{255, 255, 255, aBar});
    }
    // One continuous Orange bottom accent stripe under Orange Score + Right Logo + Right Wing!
    drawFillRect(canvas, rightSideStart, rowY + mainH - 6.0f * s, scW + lgW + wingW, 6.0f * s, LinearColor{238, 92, 24, aBar});

    drawBorderRect(canvas, barX, rowY, barW, mainH, std::max(1.5f, 2.0f * s), LinearColor{255, 255, 255, aBar});

    // 3. Updated Series Pips underneath the Header Bar!
    {
      const int n = std::max(1, post.bestOf);
      const float pipsTotalW = 480.0f * s;
      const float gap = 12.0f * s;
      const float pw = (pipsTotalW - gap * (n - 1)) / static_cast<float>(n);
      const float ph = 15.0f * s;
      const float py = rowY + mainH + 12.0f * s;
      const float px0 = cx - pipsTotalW * 0.5f;
      const int mid = n / 2;
      for (int i = 0; i < n; ++i) {
        bool isBlue = i < post.leftWinsAfter;
        bool isOrange = (n - 1 - i) < post.rightWinsAfter;
        bool isMid = (i == mid && !isBlue && !isOrange);
        LinearColor pc = isBlue ? LinearColor{28, 139, 214, aBar}
                       : isOrange ? LinearColor{238, 92, 24, aBar}
                       : LinearColor{90, 98, 112, aBar * 0.55f};
        drawFillRect(canvas, px0 + i * (pw + gap), py, pw, ph, pc);
        if (isMid) {
          drawBorderRect(canvas, px0 + i * (pw + gap), py, pw, ph, std::max(1.0f, 2.0f * s), LinearColor{255, 255, 255, aBar});
        }
      }
    }

    // 3B. Live Enemy Tactical Timeout 1-Minute Countdown Pill (when opponent calls timeout after losing!)
    if (enemyTimeout.active) {
      long long remMs = std::max(0LL, enemyTimeout.endsAtMs - nowUnixMs());
      int remSec = static_cast<int>((remMs + 999) / 1000);
      float frac = clamp01(static_cast<float>(remMs) / static_cast<float>(std::max(1, enemyTimeout.duration) * 1000));
      int tm = remSec / 60;
      int tr = remSec % 60;
      std::string tClock = std::to_string(tm) + ":" + (tr < 10 ? "0" : "") + std::to_string(tr);
      std::string bannerTxt = "TACTICAL TIMEOUT  -  " + toUpperAscii(sanitizeAsciiName(enemyTimeout.teamName, "OPPONENT")) + "   " + tClock + "   [F8 SKIP]";

      const float pillW = 760.0f * s;
      const float pillH = 42.0f * s;
      const float pillX = cx - pillW * 0.5f;
      const float pillY = rowY + mainH + 36.0f * s;
      const float pulse = 0.72f + 0.28f * std::sin(post.elapsed * 4.5f);

      drawFillRect(canvas, pillX, pillY, pillW, pillH, LinearColor{14, 16, 22, 240.0f * masterA});
      drawFillRect(canvas, pillX, pillY, 8.0f * s, pillH, LinearColor{238, 92, 24, 255.0f * pulse * masterA});
      drawBorderRect(canvas, pillX, pillY, pillW, pillH, std::max(1.5f, 1.8f * s), LinearColor{238, 92, 24, 225.0f * masterA});
      drawFillRect(canvas, pillX, pillY + pillH - 4.0f * s, pillW * frac, 4.0f * s, LinearColor{238, 92, 24, 255.0f * masterA});

      canvas.SetColor(LinearColor{255, 255, 255, 255.0f * masterA});
      float bTs = 1.55f * s;
      auto bSz = canvas.GetStringSize(bannerTxt, bTs, bTs);
      canvas.SetPosition(Vector2F{cx - bSz.X * 0.5f, pillY + (pillH - bSz.Y - 3.0f * s) * 0.5f});
      canvas.DrawString(bannerTxt, bTs, bTs, true);
    }

    // 4. 6-Player Vertical Column Broadcast Stats Board (adapts cleanly to 3v3 / 2v2 / 1v1!)
    const int nBlue = std::max(1, std::min(3, static_cast<int>(post.blue.size())));
    const int nOrange = std::max(1, std::min(3, static_cast<int>(post.orange.size())));
    const int colsPerSide = std::max(nBlue, nOrange);
    const float colW = (colsPerSide == 1 ? 280.0f : colsPerSide == 2 ? 235.0f : 206.0f) * s;
    const float colGap = 16.0f * s;
    const float centerW = 320.0f * s;
    const float sideGap = 36.0f * s;
    const float sideW = colsPerSide * colW + (colsPerSide - 1) * colGap;
    const float blueStartX = cx - centerW * 0.5f - sideGap - sideW;
    const float orangeStartX = cx + centerW * 0.5f + sideGap;
    const float tableTopY = 278.0f * s;
    const float nameH = 48.0f * s;
    const float accentH = 10.0f * s;
    const float panelY = tableTopY + nameH + accentH + 14.0f * s;
    const float statRowH = 88.0f * s;
    const float panelH = statRowH * 6.0f + 22.0f * s;

    // Team accent bars wipe outward from center!
    const float wipeE = easeOutCubic((post.elapsed - 0.25f) / 0.45f);
    if (wipeE > 0.01f) {
      float bw = sideW * wipeE;
      drawFillRect(canvas, blueStartX + (sideW - bw), tableTopY + nameH, bw, accentH, LinearColor{29, 135, 216, 255.0f * masterA});
      drawFillRect(canvas, orangeStartX, tableTopY + nameH, bw, accentH, LinearColor{234, 88, 12, 255.0f * masterA});
    }

    // Count-up progress for stats (0.55s -> 1.35s)
    const float countE = easeOutCubic((post.elapsed - 0.50f) / 0.80f);

    auto drawSideCols = [&](const std::vector<PostGamePlayer>& list, float startX, int teamIdx) {
      for (int i = 0; i < static_cast<int>(list.size()) && i < 3; ++i) {
        const auto& pl = list[i];
        const float staggerDelay = 0.30f + static_cast<float>(i) * 0.08f;
        const float colE = easeOutCubic((post.elapsed - staggerDelay) / 0.45f);
        if (colE <= 0.01f) continue;

        const float colAlpha = colE * masterA;
        const float slideY = 40.0f * s * (1.0f - colE);
        const float xCol = startX + static_cast<float>(i) * (colW + colGap);
        const bool isMvp = (teamIdx == post.mvpTeam && i == post.mvpIndex);

        // Authentic Rocket League MVP Crown pops in & gently floats above MVP name!
        if (isMvp) {
          const float mvpE = easeOutBack((post.elapsed - 0.85f) / 0.42f);
          if (mvpE > 0.01f && imgMvpStar && imgMvpStar->IsLoadedForCanvas()) {
            const float crownSz = 64.0f * s * mvpE;
            const float bob = std::sin(post.elapsed * 2.5f) * 2.5f * s;
            drawCenteredImg(canvas, imgMvpStar.get(), xCol + (colW - crownSz) * 0.5f, tableTopY - crownSz + 6.0f * s + slideY + bob, crownSz, crownSz, LinearColor{255, 255, 255, 255.0f * masterA});
          }
        }

        // Player Name centered above accent bar
        std::string uname = toUpperAscii(pl.name);
        if (uname.size() > 13) uname.resize(13);
        float nScale = (uname.size() > 10 ? 1.55f : 1.85f) * s;
        canvas.SetColor(LinearColor{255, 255, 255, 255.0f * colAlpha});
        auto nSz = canvas.GetStringSize(uname, nScale, nScale);
        canvas.SetPosition(Vector2F{xCol + (colW - nSz.X) * 0.5f, tableTopY + (nameH - nSz.Y) * 0.5f + slideY});
        canvas.DrawString(uname, nScale, nScale, true);

        // Pure jet-black vertical translucent stat column box (no grey border!)
        drawFillRect(canvas, xCol, panelY + slideY, colW, panelH, LinearColor{0, 0, 0, 214.0f * colAlpha});

        const int vals[6] = {pl.score, pl.goals, pl.assists, pl.shots, pl.saves, pl.demos};
        LinearColor numCol = isMvp
          ? (teamIdx == 0 ? LinearColor{31, 160, 255, 255.0f * colAlpha} : LinearColor{255, 111, 32, 255.0f * colAlpha})
          : LinearColor{255, 255, 255, 255.0f * colAlpha};

        for (int r = 0; r < 6; ++r) {
          int dispVal = static_cast<int>(std::round(static_cast<float>(vals[r]) * countE));
          float ry = panelY + 12.0f * s + (static_cast<float>(r) + 0.5f) * statRowH + slideY;
          drawGlyphString(canvas, std::to_string(dispVal), xCol + colW * 0.5f, ry, 40.0f * s, numCol, true);
        }
      }
    };

    drawSideCols(post.blue, blueStartX, 0);
    drawSideCols(post.orange, orangeStartX, 1);

    // 5. Center Column: SCORE / GOALS / ASSISTS / SHOTS / SAVES / DEMOS + Animated Tug-of-War Bars!
    const float barCenterE = easeOutCubic((post.elapsed - 0.45f) / 0.70f);
    if (barCenterE > 0.01f) {
      auto sumField = [](const std::vector<PostGamePlayer>& v, int idx) {
        int tot = 0;
        for (const auto& p : v) {
          if (idx == 0) tot += p.score;
          else if (idx == 1) tot += p.goals;
          else if (idx == 2) tot += p.assists;
          else if (idx == 3) tot += p.shots;
          else if (idx == 4) tot += p.saves;
          else tot += p.demos;
        }
        return tot;
      };
      static const char* fallbackLbl[6] = {"SCORE", "GOALS", "ASSISTS", "SHOTS", "SAVES", "DEMOS"};
      const float tugW = 290.0f * s;
      const float tugH = 9.0f * s;
      const float tugX = cx - tugW * 0.5f;

      for (int r = 0; r < 6; ++r) {
        float ry = panelY + 12.0f * s + (static_cast<float>(r) + 0.5f) * statRowH;
        // Stat Header Label sprite
        if (imgLbl[r] && imgLbl[r]->IsLoadedForCanvas()) {
          drawCenteredImg(canvas, imgLbl[r].get(), cx - 140.0f * s, ry - 32.0f * s, 280.0f * s, 44.0f * s, LinearColor{255, 255, 255, 255.0f * barCenterE * masterA});
        } else {
          canvas.SetColor(LinearColor{241, 245, 249, 255.0f * barCenterE * masterA});
          float lts = 1.85f * s;
          auto lsz = canvas.GetStringSize(fallbackLbl[r], lts, lts);
          canvas.SetPosition(Vector2F{cx - lsz.X * 0.5f, ry - 26.0f * s});
          canvas.DrawString(fallbackLbl[r], lts, lts, true);
        }

        // Animated Tug-of-War Blue vs Orange Ratio Bar (50% -> exact split!)
        const int bTot = sumField(post.blue, r);
        const int oTot = sumField(post.orange, r);
        float targetRatio = (bTot + oTot > 0) ? (static_cast<float>(bTot) / static_cast<float>(bTot + oTot)) : 0.5f;
        targetRatio = std::max(0.06f, std::min(0.94f, targetRatio));
        float curRatio = 0.5f + (targetRatio - 0.5f) * barCenterE;

        const float by = ry + 14.0f * s;
        const float blueW = tugW * curRatio;
        drawFillRect(canvas, tugX, by, blueW, tugH, LinearColor{29, 135, 216, 255.0f * barCenterE * masterA});
        drawFillRect(canvas, tugX + blueW, by, tugW - blueW, tugH, LinearColor{234, 88, 12, 255.0f * barCenterE * masterA});
        // Crisp vertical white split tick
        drawFillRect(canvas, tugX + blueW - 2.0f * s, by - 5.0f * s, 4.0f * s, tugH + 10.0f * s, LinearColor{255, 255, 255, 255.0f * barCenterE * masterA});
      }
    }
  }

  void render(CanvasWrapper& canvas, GameWrapper* gw, CVarManagerWrapper* cvar) {
    if (!gw) return;
    auto now = std::chrono::steady_clock::now();
    float dt = std::chrono::duration<float>(now - lastFrameTime).count();
    lastFrameTime = now;
    if (dt <= 0.0f || dt > 0.1f) dt = 0.016f;

    if (gw->IsInOnlineGame() || gw->IsInFreeplay() || gw->IsInCustomTraining() || gw->IsInReplay()) {
      post.active = false;
      setVanillaScorebugHidden(cvar, false);
      return;
    }

    auto rlDir = gw->GetDataFolder() / "rlcareermode";
    pollMetaAndState(rlDir, false);

    // 1. If vanilla interactive Team Talk (timeout) UI is open, immediately yield so it is 100% unobstructed!
    if (vanillaTalkActive) {
      post.active = false;
      return;
    }

    // Check F8 skip hotkey while Enemy AI 60s Tactical Timeout is active
    if (enemyTimeout.active) {
      bool f8Down = (GetAsyncKeyState(VK_F8) & 0x8000) != 0;
      if (f8Down && !prevF8Down) {
        try {
          auto etPath = rlDir / "cp_broadcast" / "enemy_timeout.json";
          std::ofstream out(etPath, std::ios::out | std::ios::binary | std::ios::trunc);
          if (out.is_open()) out << "{\"active\":true,\"skipped\":true}";
        } catch (...) { }
        enemyTimeout.active = false;
      }
      prevF8Down = f8Down;
    } else {
      prevF8Down = false;
    }

    // 2. If animated Post-Game Broadcast Stats Screen is active, render across map load — and INSTANTLY clear the moment a NEW match enters the arena (NEVER blocks 3-2-1 countdown!)
    //    At the end of a series, keep the Post-Game Leaderboard up continuously (no winning-car podium flash) until RL closes!
    if (post.active) {
      auto curSrv = gw->GetCurrentGameState();
      if (!gw->IsInGame() || !curSrv) {
        post.leftArena = true;
      } else {
        const bool isNewServer = (post.endedSrvAddr != 0 && curSrv.memory_address != post.endedSrvAddr);
        const bool matchLiveAgain = (post.elapsed > 1.8f && !curSrv.GetbMatchEnded() && curSrv.GetSecondsRemaining() > 0);
        if (post.leftArena || isNewServer || matchLiveAgain) {
          post.active = false;
          post.fadingOut = false;
          enemyTimeout.active = false;
          goalBannerBlue = 0.0f;
          goalBannerOrange = 0.0f;
          prevBlueScore = -1;
          prevOrangeScore = -1;
          prevOvertime = false;
          pollMetaAndState(rlDir, true);
          triggerWingsExpand(3.6f);
        }
      }
    }
    if (post.active) {
      if (!enemyTimeout.active && !gw->IsInGame() && post.elapsed > 24.0f && !post.fadingOut) {
        post.fadingOut = true;
        post.fadeOutTimer = 0.0f;
      }
      renderPostGameScreen(canvas, dt);
      return;
    }

    // 2. Live In-Game Animated RLCS 2026 Top Bar Scorebug!
    auto srv = gw->GetCurrentGameState();
    bool shouldDrawHud = gw->IsInGame() && srv && meta.loaded && meta.enabled && careerLive;
    if (!shouldDrawHud) {
      syncVanillaTacticsMode(cvar, false, false);
      prevBlueScore = -1;
      prevOrangeScore = -1;
      prevOvertime = false;
      return;
    }

    syncVanillaTacticsMode(cvar, true, srv.GetbOverTime() != 0);
    renderTopBar(canvas, srv, dt);
  }
};

}  // namespace

// ============================================================================
// 4. Main BakkesMod Plugin Class
// ============================================================================
class RLCareerPlusPlugin : public BakkesMod::Plugin::BakkesModPlugin {
  bool applyingName = false;
  bool colorScheduled = false;
  bool loggedColorApply = false;
  bool fixTitlesEnabled = true;
  std::string cachedName;
  std::unordered_map<std::string, TitleSpec> titleSpecs;
  TitleColorReflector colorFx;
  BroadcastHudRenderer broadcastHud;
  std::shared_ptr<bool> alive = std::make_shared<bool>(true);

  void refreshCareerName() {
    cachedName.clear();
    if (!gameWrapper) return;
    auto p = gameWrapper->GetDataFolder() / "rlcareermode" / "career_name.txt";
    std::ifstream in(p, std::ios::in | std::ios::binary);
    if (!in.is_open()) return;
    std::string line;
    std::getline(in, line);
    while (!line.empty() && (line.back() == '\r' || line.back() == '\n' || line.back() == ' ' || line.back() == '\t'))
      line.pop_back();
    size_t start = 0;
    while (start < line.size() && (line[start] == ' ' || line[start] == '\t')) start++;
    if (start > 0) line.erase(0, start);
    if (line.size() > 32) line.resize(32);
    cachedName = std::move(line);
  }

  void refreshTitlesFile() {
    titleSpecs.clear();
    fixTitlesEnabled = true;
    if (!gameWrapper) return;
    auto dir = gameWrapper->GetDataFolder() / "rlcareermode";

    {
      std::ifstream flagIn(dir / "cp_fix_titles.txt", std::ios::in | std::ios::binary);
      if (flagIn.is_open()) {
        std::string fl;
        std::getline(flagIn, fl);
        if (!fl.empty() && fl[0] == '0') fixTitlesEnabled = false;
      }
    }

    std::ifstream in(dir / "titles.txt", std::ios::in | std::ios::binary);
    if (!in.is_open()) return;
    std::string line;
    while (std::getline(in, line)) {
      while (!line.empty() && (line.back() == '\r' || line.back() == '\n')) line.pop_back();
      if (line.empty() || (line.size() >= 2 && line[0] == '/' && line[1] == '/')) continue;
      size_t t1 = line.find('\t');
      if (t1 == std::string::npos) continue;
      size_t t2 = line.find('\t', t1 + 1);
      std::string rawKey = line.substr(0, t1);
      std::string tid = (t2 == std::string::npos) ? line.substr(t1 + 1) : line.substr(t1 + 1, t2 - t1 - 1);
      std::string txt = (t2 == std::string::npos) ? "" : line.substr(t2 + 1);
      std::string k = (rawKey == "@you") ? "@you" : normalizeKey(rawKey);
      if (!k.empty()) titleSpecs[k] = TitleSpec{std::move(tid), std::move(txt)};
    }
  }

  void applyName(const char* why, bool reloadFile = false) {
    if (applyingName || !gameWrapper) return;
    if (gameWrapper->IsInOnlineGame()) return;
    if (reloadFile) refreshCareerName();
    if (cachedName.empty()) return;

    PriWrapper pri(0);
    auto pc = gameWrapper->GetPlayerController();
    if (pc) pri = pc.GetPRI();
    if (!pri) {
      auto srv = gameWrapper->GetCurrentGameState();
      if (srv) {
        auto pris = srv.GetPRIs();
        for (int i = 0; i < pris.Count(); ++i) {
          auto p = pris.Get(i);
          if (p && p.IsLocalPlayerPRI()) {
            pri = p;
            break;
          }
        }
      }
    }
    if (!pri) return;

    if (pri.GetPlayerName().ToString() == cachedName) return;

    applyingName = true;
    pri.eventSetPlayerName(cachedName);
    applyingName = false;
    if (cvarManager) {
      cvarManager->log(std::string("RL Career+: set local player name to '") + cachedName + "' (" + why + ")");
    }
  }

  void ensureHealthyTeamColors(const char* why) {
    if (!gameWrapper || gameWrapper->IsInOnlineGame() || gameWrapper->IsInFreeplay() ||
        gameWrapper->IsInCustomTraining() || gameWrapper->IsInReplay()) {
      return;
    }
    auto srv = gameWrapper->GetCurrentGameState();
    if (!srv) return;
    auto teams = srv.GetTeams();
    if (teams.Count() < 2) return;

    auto isDarkOrGrey = [](const LinearColor& c) {
      // LinearColor from TeamWrapper::GetPrimaryColor() can be 0..1 or 0..255 depending on UE3/BM path
      float r = c.R, g = c.G, b = c.B;
      if (r > 1.5f || g > 1.5f || b > 1.5f) { r /= 255.0f; g /= 255.0f; b /= 255.0f; }
      float mx = std::max(r, std::max(g, b));
      float mn = std::min(r, std::min(g, b));
      float sat = mx - mn;
      // Near-black (all channels very dark) OR desaturated grey/white (sat < 0.14)
      return (mx < 0.18f) || (sat < 0.14f);
    };

    bool anyBroken = false;
    for (int i = 0; i < teams.Count(); ++i) {
      auto t = teams.Get(i);
      if (!t) continue;
      int tn = t.GetTeamNum();
      if (tn != 0 && tn != 1) continue;
      if (isDarkOrGrey(t.GetPrimaryColor())) {
        anyBroken = true;
        break;
      }
    }
    if (!anyBroken) return;

    for (int i = 0; i < teams.Count(); ++i) {
      auto t = teams.Get(i);
      if (!t) continue;
      int tn = t.GetTeamNum();
      if (tn != 0 && tn != 1) continue;
      t.SetDefaultColors();
      t.UpdateColors();
      t.NotifyKismetTeamColorChanged();
    }
    if (cvarManager) {
      cvarManager->log(std::string("RL Career+: restored default Blue/Orange team colors from black/grey (") + why + ")");
    }
  }

  void applyTitleColors(const char* why, bool reloadFile = false) {
    if (!gameWrapper || gameWrapper->IsInOnlineGame()) return;
    if (reloadFile || titleSpecs.empty()) refreshTitlesFile();
    if (!fixTitlesEnabled || titleSpecs.empty()) return;
    if (!colorFx.init(cvarManager.get())) return;

    uintptr_t pcAddr = 0;
    auto pc = gameWrapper->GetPlayerController();
    if (pc) pcAddr = pc.memory_address;

    int count = colorFx.applyAll(pcAddr, titleSpecs);
    if (count > 0 && !loggedColorApply && cvarManager) {
      loggedColorApply = true;
      cvarManager->log(std::string("RL Career+: applied official glow/color to ") + std::to_string(count) + " scoreboard titles (" + why + ")");
    }
  }

  void scheduleApply(const char* why, float delay = 0.05f, bool reloadFile = false) {
    if (!gameWrapper) return;
    auto guard = alive;
    std::string tag(why);
    gameWrapper->SetTimeout([this, guard, tag, reloadFile](GameWrapper*) {
      if (*guard) applyName(tag.c_str(), reloadFile);
    }, delay);
  }

  void scheduleTitleColors(const char* why, bool reloadFile = false) {
    if (!gameWrapper) return;
    if (reloadFile) {
      loggedColorApply = false;
      refreshTitlesFile();
    }
    if (colorScheduled) return;
    colorScheduled = true;
    auto guard = alive;
    std::string tag(why);
    gameWrapper->SetTimeout([this, guard, tag](GameWrapper*) {
      if (!*guard) return;
      colorScheduled = false;
      applyTitleColors(tag.c_str(), false);
    }, 0.06f);
    gameWrapper->SetTimeout([this, guard, tag](GameWrapper*) {
      if (!*guard) return;
      applyTitleColors((tag + "+250ms").c_str(), false);
    }, 0.25f);
  }

public:
  void onLoad() override {
    *alive = true;
    SetPriorityClass(GetCurrentProcess(), ABOVE_NORMAL_PRIORITY_CLASS);
    refreshCareerName();
    refreshTitlesFile();
    if (cvarManager) cvarManager->log("RL Career+: name sync, title colors & RLCS 2026 Broadcast HUD active");

    auto hookName = [this](const char* fn, const char* tag, bool reload) {
      gameWrapper->HookEventPost(fn, [this, tag, reload](std::string) { scheduleApply(tag, 0.05f, reload); });
    };
    hookName("Function TAGame.GameEvent_Soccar_TA.OnAllTeamsCreated", "teams", true);
    hookName("Function TAGame.GameEvent_Soccar_TA.EventMatchCountdownBegin", "countdown", true);
    hookName("Function TAGame.GFxHUD_TA.OpenScoreboard", "scoreboard", false);
    hookName("Function TAGame.GFxData_PRI_TA.HandlePlayerNameChanged", "pri-name", false);
    hookName("Function TAGame.GFxData_PRI_TA.HandleTitleChanged", "pri-title", false);
    hookName("Function Engine.PlayerReplicationInfo.SetPlayerName", "set-name", false);
    hookName("Function TAGame.PRI_TA.EventTeamChanged", "team-chg", false);

    auto hookColor = [this](const char* fn, const char* tag, bool reload) {
      gameWrapper->HookEventPost(fn, [this, tag, reload](std::string) { scheduleTitleColors(tag, reload); });
    };
    hookColor("Function TAGame.GameEvent_Soccar_TA.OnAllTeamsCreated", "teams", true);
    hookColor("Function TAGame.GameEvent_Soccar_TA.EventMatchCountdownBegin", "countdown", true);
    hookColor("Function TAGame.GFxData_PRI_TA.HandleTitleChanged", "title-chg", false);
    hookColor("Function TAGame.GFxData_GameEvent_TA.OnOpenScoreboard", "sb-open", true);
    hookColor("Function TAGame.GFxHUD_TA.OpenScoreboard", "hud-sb", false);
    hookColor("Function TAGame.GFxData_Scoreboard_TA.UpdateSortedPlayerIDs", "sb-sort", false);

    // Broadcast HUD & Post-Game Broadcast Stats Hooks
    auto hookKickoff = [this](const char* ev) {
      gameWrapper->HookEventPost(ev, [this](std::string) {
        if (!gameWrapper || gameWrapper->IsInOnlineGame()) return;
        broadcastHud.pollMetaAndState(gameWrapper->GetDataFolder() / "rlcareermode", true);
        broadcastHud.onKickoffBegin();
        ensureHealthyTeamColors("kickoff");
      });
    };
    hookKickoff("Function TAGame.GameEvent_Soccar_TA.EventMatchCountdownBegin");
    hookKickoff("Function GameEvent_Soccar_TA.Countdown.BeginState");
    gameWrapper->HookEventPost("Function GameEvent_Soccar_TA.Active.BeginState", [this](std::string) {
      if (!gameWrapper || gameWrapper->IsInOnlineGame()) return;
      broadcastHud.post.active = false;
      broadcastHud.post.fadingOut = false;
      broadcastHud.enemyTimeout.active = false;
      ensureHealthyTeamColors("active");
    });
    gameWrapper->HookEventPost("Function TAGame.GameEvent_Soccar_TA.OnAllTeamsCreated", [this](std::string) {
      if (!gameWrapper || gameWrapper->IsInOnlineGame()) return;
      broadcastHud.pollMetaAndState(gameWrapper->GetDataFolder() / "rlcareermode", true);
      broadcastHud.onKickoffBegin();
      ensureHealthyTeamColors("teams");
      auto guard = alive;
      gameWrapper->SetTimeout([this, guard](GameWrapper*) {
        if (*guard) ensureHealthyTeamColors("teams+350ms");
      }, 0.35f);
    });
    gameWrapper->HookEventPost("Function TAGame.GameEvent_Soccar_TA.EventMatchEnded", [this](std::string) {
      if (!gameWrapper || gameWrapper->IsInOnlineGame()) return;
      refreshCareerName();
      broadcastHud.onMatchEnded(gameWrapper.get(), gameWrapper->GetDataFolder() / "rlcareermode", cachedName);
    });
    // Also catch the podium/winner-camera transition in case EventMatchEnded fired early or was missed so the car podium scene never shows over the leaderboard
    gameWrapper->HookEventPost("Function GameEvent_Soccar_TA.PodiumSpotlight.BeginState", [this](std::string) {
      if (!gameWrapper || gameWrapper->IsInOnlineGame()) return;
      if (!broadcastHud.post.active) {
        refreshCareerName();
        broadcastHud.onMatchEnded(gameWrapper.get(), gameWrapper->GetDataFolder() / "rlcareermode", cachedName);
      }
    });

    gameWrapper->RegisterDrawable([this](CanvasWrapper canvas) {
      if (*alive) broadcastHud.render(canvas, gameWrapper.get(), cvarManager.get());
    });

    applyName("onload", false);
    scheduleApply("onload-400ms", 0.4f, false);
    scheduleApply("onload-1500ms", 1.5f, false);
    scheduleTitleColors("onload", true);
  }

  void onUnload() override {
    *alive = false;
    broadcastHud.syncVanillaTacticsMode(cvarManager.get(), false, false);
  }
};

BAKKESMOD_PLUGIN(RLCareerPlusPlugin, "RL Career+ Broadcast HUD, Title Colors & Name Sync", "1.3.0", PLUGINTYPE_FREEPLAY)
