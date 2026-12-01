"""RL Career+ Real-Time Teammate Chemistry Relay for RLBot v5.

Usage:
    python chem_relay.py <chem_spec.json>

Spec JSON:
    {
      "cmd": "...",       # original bot run_command from vanilla .bot.toml
      "cwd": "...",       # original bot root_dir from vanilla .bot.toml
      "chem": 88,         # teammate chemistry 0..100
      "name": "Vatira"    # teammate display name (for logs only)
    }

Wraps ANY RLBot v5 bot (Nexto, Ripple, Galactus, Fury, SeerV6, Switching, etc.)
via a transparent local TCP proxy without modifying any vanilla RL Career Hub
files. Scales three zero-own-goal teamplay behaviors with teammate chemistry:

  1. Respect Human Possession / Anti-Double-Commit (chem >= 68):
     When the human is carrying/dribbling near the ball outside our goal box,
     shifts the bot's perceived ball/human spacing so it naturally holds a
     2nd-man passing lane or rotates behind instead of double-committing,
     plus a gentle rear-bumper bump guard when < 380 uu away.

  2. Wing-to-Mid Passing Assist (chem >= 78, enhanced at chem >= 90):
     When this bot is on the ground approaching the ball on a wing/corner and
     the human teammate is open mid-field / far-post with no closer opponent,
     angles the final approach steer through the outside of the ball toward the
     human's lead vector so the touch feeds an infield pass instead of booming
     blindly into the opponent corner. Never interferes with aerials/kickoffs.

  3. Boost Sharing (chem >= 85):
     When the human is low boost (< 35) and driving straight toward an active
     big boost pad while this bot already has >= 58 boost and is off the ball,
     marks that pad inactive in the bot's packet so the bot leaves the 100-pad
     for the human naturally.
"""

import json
import math
import os
import socket
import subprocess
import sys
import threading
import time

import rlbot.flat as flat

KICKOFF_SPOT = 2.0
FIELD_HALF_X = 3980.0
FIELD_HALF_Y = 5020.0
OWN_DANGER_Y = -3400.0


def say(msg):
    print(f"[chem-relay] {msg}", flush=True)


def clip(v, lo, hi):
    return lo if v < lo else (hi if v > hi else v)


def wrap_angle(a):
    return (a + math.pi) % (2.0 * math.pi) - math.pi


def dist2d(ax, ay, bx, by):
    return math.hypot(ax - bx, ay - by)


def dist3d(ax, ay, az, bx, by, bz):
    return math.sqrt((ax - bx) ** 2 + (ay - by) ** 2 + (az - bz) ** 2)


def read_exact(sock, n):
    buf = bytearray()
    while len(buf) < n:
        chunk = sock.recv(n - len(buf))
        if not chunk:
            return None
        buf += chunk
    return bytes(buf)


def kill_tree(proc):
    try:
        import psutil
        for child in psutil.Process(proc.pid).children(recursive=True):
            try:
                child.kill()
            except psutil.Error:
                pass
    except Exception:
        pass
    try:
        proc.kill()
    except OSError:
        pass


class ChemEngine:
    """Stateless-per-tick chemistry packet + controller advisor.

    Separated from sockets so every behavior can be unit-tested offline against
    synthetic rlbot.flat.GamePacket and rlbot.flat.PlayerInput frames.
    """

    def __init__(self, chem, name="Teammate"):
        self.chem = int(clip(chem, 0, 100))
        self.name = str(name or "Teammate")
        self.own_indices = set()
        self.big_pads = []          # list of (pad_index, x, y)
        self.kickoff_open = True
        self.active_pass = {}       # bot_idx -> {steer, blend, expire_frame}
        self.active_guard = {}      # bot_idx -> {steer, max_throttle, expire_frame}
        self.last_frame = -1
        self.stats = {"anti_chase": 0, "bump_guard": 0, "wing_pass": 0, "boost_share": 0}

    def on_field_info(self, msg):
        pads = []
        for idx, pad in enumerate(getattr(msg, "boost_pads", []) or []):
            if getattr(pad, "is_full_boost", False):
                loc = pad.location
                pads.append((idx, float(loc.x), float(loc.y)))
        self.big_pads = pads

    def on_controllables(self, msg):
        self.own_indices = {c.index for c in (getattr(msg, "controllables", []) or [])}

    def _is_kickoff(self, packet):
        info = packet.match_info
        phase = info.match_phase
        if phase in (flat.MatchPhase.Countdown, flat.MatchPhase.Kickoff):
            self.kickoff_open = True
            return True
        if phase != flat.MatchPhase.Active:
            self.kickoff_open = False
            return True
        if self.kickoff_open:
            if not packet.balls:
                return True
            bl = packet.balls[0].physics.location
            if abs(bl.x) <= KICKOFF_SPOT and abs(bl.y) <= KICKOFF_SPOT:
                return True
            self.kickoff_open = False
        return False

    def _find_human_mate(self, packet, team):
        for idx, p in enumerate(packet.players):
            if idx in self.own_indices:
                continue
            if p.team == team and not p.is_bot:
                return idx, p
        return None, None

    def process_game_packet(self, packet):
        """Inspects and optionally rewrites GamePacket in place.
        Returns True if the packet was modified."""
        if self.chem < 68 or not self.own_indices or not packet.balls or not packet.players:
            return False
        if self._is_kickoff(packet):
            self.active_pass.clear()
            self.active_guard.clear()
            return False

        frame = int(packet.match_info.frame_num)
        self.last_frame = frame
        ball = packet.balls[0].physics
        bx, by, bz = float(ball.location.x), float(ball.location.y), float(ball.location.z)
        bvx, bvy = float(ball.velocity.x), float(ball.velocity.y)
        changed = False

        for bot_idx in self.own_indices:
            if bot_idx < 0 or bot_idx >= len(packet.players):
                continue
            bot = packet.players[bot_idx]
            if bot.demolished_timeout > 0.0:
                self.active_pass.pop(bot_idx, None)
                self.active_guard.pop(bot_idx, None)
                continue

            team = int(bot.team)
            dir_y = 1.0 if team == 0 else -1.0
            human_idx, human = self._find_human_mate(packet, team)
            if human is None or human.demolished_timeout > 0.0:
                self.active_pass.pop(bot_idx, None)
                self.active_guard.pop(bot_idx, None)
                continue

            bl = bot.physics.location
            bv = bot.physics.velocity
            hl = human.physics.location
            hv = human.physics.velocity
            bpx, bpy, bpz = float(bl.x), float(bl.y), float(bl.z)
            hpx, hpy, hpz = float(hl.x), float(hl.y), float(hl.z)

            d_bot_ball = dist3d(bpx, bpy, bpz, bx, by, bz)
            d_hum_ball = dist3d(hpx, hpy, hpz, bx, by, bz)
            d_bot_hum = dist2d(bpx, bpy, hpx, hpy)

            # Danger check: never interfere if ball is deep in our defensive box or shot on our net
            ball_fwd_y = by * dir_y
            ball_heading_own_net = (bvy * dir_y) < -700.0 and ball_fwd_y < -1500.0
            in_own_danger = ball_fwd_y < OWN_DANGER_Y or ball_heading_own_net

            # ------------------------------------------------------------------
            # Behavior 1: Respect Human Possession / Anti-Double-Commit (>= 68)
            # ------------------------------------------------------------------
            self.active_guard.pop(bot_idx, None)
            if not in_own_danger:
                poss_range = 720.0 + (self.chem - 68) * 5.5  # 720..896 uu
                h_speed = math.hypot(hv.x, hv.y)
                h_to_ball_dot = ((bx - hpx) * hv.x + (by - hpy) * hv.y) / max(1.0, dist2d(hpx, hpy, bx, by) * max(1.0, h_speed))
                human_possesses = (
                    d_hum_ball < poss_range
                    and d_hum_ball + 110.0 < d_bot_ball
                    and (d_hum_ball < 340.0 or h_to_ball_dot > 0.25 or (hv.y * dir_y) > 250.0)
                )
                if human_possesses and d_bot_ball < 1700.0:
                    # Shift perceived human onto ball's immediate tail and ball slightly upfield
                    # so neural-net bots read "teammate has possession" and hold 2nd-man support!
                    push_y = 260.0 + (self.chem - 68) * 5.0  # 260..420 uu
                    new_by = clip(by + push_y * dir_y, -FIELD_HALF_Y, FIELD_HALF_Y)
                    ball.location.y = new_by
                    h_tail_x = clip(bx - (hv.x / max(300.0, h_speed)) * 130.0, -FIELD_HALF_X, FIELD_HALF_X)
                    h_tail_y = clip(by - 120.0 * dir_y, -FIELD_HALF_Y, FIELD_HALF_Y)
                    hl.x = h_tail_x
                    hl.y = h_tail_y
                    changed = True
                    self.stats["anti_chase"] += 1

                    # Hard bump guard when bot is dangerously close behind human's car
                    if d_bot_hum < 390.0 and bot.air_state == flat.AirState.OnGround:
                        ang_to_hum = math.atan2(hpy - bpy, hpx - bpx)
                        rel = wrap_angle(ang_to_hum - float(bot.physics.rotation.yaw))
                        if abs(rel) < 0.85:
                            # Steer gently away from human bumper and ease off boost
                            away_steer = -0.75 if rel >= 0.0 else 0.75
                            self.active_guard[bot_idx] = {
                                "steer": away_steer,
                                "max_throttle": 0.25,
                                "expire_frame": frame + 18,
                            }
                            self.stats["bump_guard"] += 1

            # ------------------------------------------------------------------
            # Behavior 2: Wing-to-Mid Passing Assist (>= 78, elite >= 90)
            # ------------------------------------------------------------------
            self.active_pass.pop(bot_idx, None)
            if self.chem >= 78 and not in_own_danger and bot.air_state == flat.AirState.OnGround:
                wing_min_x = 1100.0 if self.chem >= 90 else 1350.0
                on_wing = abs(bx) > wing_min_x and -500.0 < ball_fwd_y < 4650.0
                bot_approaching = 135.0 < d_bot_ball < 560.0 and bz < 230.0
                # Check bot is closest on its team and no opponent is closer
                min_opp_dist = 99999.0
                closest_mate_dist = 99999.0
                for j, op in enumerate(packet.players):
                    if j == bot_idx or op.demolished_timeout > 0.0:
                        continue
                    ol = op.physics.location
                    d = dist3d(ol.x, ol.y, ol.z, bx, by, bz)
                    if op.team == team:
                        if d < closest_mate_dist:
                            closest_mate_dist = d
                    else:
                        if d < min_opp_dist:
                            min_opp_dist = d

                hum_fwd_y = hpy * dir_y
                human_open_mid = (
                    850.0 < d_hum_ball < 3800.0
                    and (abs(hpx) < 1950.0 or (hpx * bx) < 0.0)
                    and (hum_fwd_y > ball_fwd_y - 1150.0)
                    and hum_fwd_y < 4750.0
                )

                if on_wing and bot_approaching and human_open_mid and d_bot_ball < closest_mate_dist - 120.0 and min_opp_dist > d_bot_ball + 90.0:
                    # Lead pass toward human + slightly toward opponent net so human can shoot in stride
                    lead_t = clip(d_hum_ball / 2200.0, 0.22, 0.72)
                    tx = clip(hpx + float(hv.x) * lead_t, -3600.0, 3600.0)
                    ty = clip(hpy + float(hv.y) * lead_t + 260.0 * dir_y, -4850.0, 4850.0)

                    dx_pass = tx - bx
                    dy_pass = ty - by
                    plen = math.hypot(dx_pass, dy_pass)
                    if plen > 200.0:
                        ux, uy = dx_pass / plen, dy_pass / plen
                        # Approach the side of the ball opposite the desired pass vector
                        offset = 170.0 if d_bot_ball > 240.0 else 95.0
                        aim_x = bx - ux * offset
                        aim_y = by - uy * offset
                        desired_yaw = math.atan2(aim_y - bpy, aim_x - bpx)
                        err = wrap_angle(desired_yaw - float(bot.physics.rotation.yaw))
                        # Only nudge when angle is reasonable (never spin bot around backwards!)
                        if abs(err) < 1.35:
                            steer = clip(err * 2.1, -1.0, 1.0)
                            blend = 0.55 + ((self.chem - 78) / 22.0) * 0.30  # 0.55 .. 0.85
                            self.active_pass[bot_idx] = {
                                "steer": steer,
                                "blend": clip(blend, 0.50, 0.88),
                                "expire_frame": frame + 14,
                            }
                            self.stats["wing_pass"] += 1

            # ------------------------------------------------------------------
            # Behavior 3: Boost Sharing / Leave Big Pads for Low-Boost Human (>= 85)
            # ------------------------------------------------------------------
            if self.chem >= 85 and self.big_pads and float(human.boost) < 35.0 and float(bot.boost) >= 58.0 and d_bot_ball > 1400.0:
                h_speed = math.hypot(hv.x, hv.y)
                if h_speed > 150.0:
                    pads = packet.boost_pads
                    for pad_idx, px, py in self.big_pads:
                        if pad_idx >= len(pads) or not pads[pad_idx].is_active:
                            continue
                        d_hp = dist2d(hpx, hpy, px, py)
                        if d_hp > 1450.0:
                            continue
                        heading = ((px - hpx) * hv.x + (py - hpy) * hv.y) / max(1.0, d_hp * h_speed)
                        if heading > 0.65:
                            pads[pad_idx] = flat.BoostPadState(is_active=False, timer=5.0)
                            changed = True
                            self.stats["boost_share"] += 1

        return changed

    def process_player_input(self, msg):
        """Optionally blends controller_state for active bump-guard or wing-pass.
        Returns modified PlayerInput or None to pass untouched."""
        idx = int(msg.player_index)
        cs = msg.controller_state
        guard = self.active_guard.get(idx)
        if guard is not None:
            if self.last_frame <= guard["expire_frame"]:
                new_cs = flat.ControllerState(
                    throttle=min(float(cs.throttle), guard["max_throttle"]),
                    steer=float(guard["steer"]),
                    pitch=float(cs.pitch),
                    yaw=float(cs.yaw),
                    roll=float(cs.roll),
                    jump=False,
                    boost=False,
                    handbrake=bool(cs.handbrake),
                    use_item=bool(cs.use_item),
                )
                return flat.PlayerInput(player_index=idx, controller_state=new_cs)
            self.active_guard.pop(idx, None)

        ap = self.active_pass.get(idx)
        if ap is not None:
            if self.last_frame <= ap["expire_frame"]:
                b = ap["blend"]
                blended_steer = clip(float(cs.steer) * (1.0 - b) + ap["steer"] * b, -1.0, 1.0)
                new_cs = flat.ControllerState(
                    throttle=max(float(cs.throttle), 0.85),
                    steer=blended_steer,
                    pitch=float(cs.pitch),
                    yaw=float(cs.yaw),
                    roll=float(cs.roll),
                    jump=bool(cs.jump),
                    boost=bool(cs.boost),
                    handbrake=bool(cs.handbrake),
                    use_item=bool(cs.use_item),
                )
                return flat.PlayerInput(player_index=idx, controller_state=new_cs)
            self.active_pass.pop(idx, None)
        return None


class ChemLink:
    """Single TCP proxy pair between child bot and RLBotServer."""

    def __init__(self, bot_sock, server_sock, engine, agent_id=None):
        self.bot = bot_sock
        self.server = server_sock
        self.engine = engine
        self.agent_id = agent_id
        self.closed = False
        self.warned = False
        for s in (bot_sock, server_sock):
            try:
                s.setsockopt(socket.IPPROTO_TCP, socket.TCP_NODELAY, 1)
            except OSError:
                pass
        threading.Thread(target=self.upstream, daemon=True).start()
        threading.Thread(target=self.downstream, daemon=True).start()

    def close(self):
        if self.closed:
            return
        self.closed = True
        for s in (self.bot, self.server):
            try:
                s.shutdown(socket.SHUT_RDWR)
            except OSError:
                pass
            try:
                s.close()
            except OSError:
                pass

    def upstream(self):
        try:
            while True:
                head = read_exact(self.bot, 2)
                if head is None:
                    break
                body = read_exact(self.bot, int.from_bytes(head, "big"))
                if body is None:
                    break
                try:
                    msg = flat.InterfacePacket.unpack(body).message
                    if isinstance(msg, flat.ConnectionSettings) and self.agent_id and msg.agent_id != self.agent_id:
                        said = flat.ConnectionSettings(
                            agent_id=self.agent_id,
                            wants_ball_predictions=msg.wants_ball_predictions,
                            wants_comms=msg.wants_comms,
                            close_between_matches=msg.close_between_matches,
                        )
                        body = flat.InterfacePacket(said).pack()
                        head = len(body).to_bytes(2, "big")
                    elif isinstance(msg, flat.PlayerInput):
                        mod = self.engine.process_player_input(msg)
                        if mod is not None:
                            packed = flat.InterfacePacket(mod).pack()
                            if len(packed) < 65536:
                                body, head = packed, len(packed).to_bytes(2, "big")
                except Exception as exc:
                    if not self.warned:
                        self.warned = True
                        say(f"upstream passthrough fallback: {exc!r}")
                self.server.sendall(head + body)
        except OSError:
            pass
        self.close()

    def downstream(self):
        try:
            while True:
                head = read_exact(self.server, 2)
                if head is None:
                    break
                body = read_exact(self.server, int.from_bytes(head, "big"))
                if body is None:
                    break
                try:
                    msg = flat.CorePacket.unpack(body).message
                    if isinstance(msg, flat.FieldInfo):
                        self.engine.on_field_info(msg)
                    elif isinstance(msg, flat.ControllableTeamInfo):
                        self.engine.on_controllables(msg)
                    elif isinstance(msg, flat.GamePacket):
                        if self.engine.process_game_packet(msg):
                            packed = flat.CorePacket(msg).pack()
                            if len(packed) < 65536:
                                body, head = packed, len(packed).to_bytes(2, "big")
                except Exception as exc:
                    if not self.warned:
                        self.warned = True
                        say(f"downstream passthrough fallback: {exc!r}")
                self.bot.sendall(head + body)
        except OSError:
            pass
        self.close()


def main():
    spec = json.loads(open(sys.argv[1], encoding="utf-8").read())
    chem = int(spec.get("chem", 55))
    name = spec.get("name", "Teammate")
    server = (
        os.environ.get("RLBOT_SERVER_IP", "127.0.0.1"),
        int(os.environ.get("RLBOT_SERVER_PORT", "23234")),
    )
    listener = socket.create_server(("127.0.0.1", 0))
    listener.settimeout(0.5)
    local_port = listener.getsockname()[1]

    env = dict(os.environ, RLBOT_SERVER_IP="127.0.0.1", RLBOT_SERVER_PORT=str(local_port))
    say(f"{name} (chem {chem}) relay port {local_port} -> server {server[1]}: {spec['cmd']}")
    child = subprocess.Popen(spec["cmd"], cwd=spec["cwd"], env=env, shell=True)
    links = []
    agent_id = os.environ.get("RLBOT_AGENT_ID")
    try:
        while child.poll() is None:
            try:
                bot_sock, _ = listener.accept()
            except socket.timeout:
                if links and all(l.closed for l in links):
                    time.sleep(1.5)
                    break
                continue
            eng = ChemEngine(chem=chem, name=name)
            links.append(ChemLink(bot_sock, socket.create_connection(server), eng, agent_id=agent_id))
    finally:
        exit_status = child.poll()
        if exit_status is None:
            kill_tree(child)
        for l in links:
            l.close()
        listener.close()
    return 0 if links or exit_status == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
