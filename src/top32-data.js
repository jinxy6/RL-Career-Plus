'use strict';
// Auto-curated from Liquipedia RLCS Club Championship 2027 Kick-Off (EU, NA, SAM, MENA)
// 64 conflict-free Top 32 clubs (16/region) + 52 young prodigy free agents.

const TOP32_REGIONS = ['eu', 'na', 'sam', 'mena'];

const TOP32_CLUBS = {
  "eu": [
    {
      "region": "eu",
      "name": "OGC FC",
      "abbrev": "OGF",
      "seed": 17,
      "strength": 74,
      "colors": [
        "#1d4ed8",
        "#93c5fd"
      ],
      "logo": "OGCFC.png",
      "players": [
        {
          "name": "Zamberg",
          "nation": "Sweden",
          "age": 17,
          "rating": 74,
          "potential": 85
        },
        {
          "name": "flexx",
          "nation": "Sweden",
          "age": 16,
          "rating": 74,
          "potential": 85
        },
        {
          "name": "Viktor",
          "nation": "Sweden",
          "age": 16,
          "rating": 73,
          "potential": 84
        }
      ]
    },
    {
      "region": "eu",
      "name": "WLT Gaming",
      "abbrev": "WLG",
      "seed": 18,
      "strength": 76,
      "colors": [
        "#b91c1c",
        "#fca5a5"
      ],
      "logo": null,
      "players": [
        {
          "name": "reeho!",
          "nation": "England",
          "age": 17,
          "rating": 75,
          "potential": 87
        },
        {
          "name": "pukis",
          "nation": "Lithuania",
          "age": 17,
          "rating": 77,
          "potential": 91
        },
        {
          "name": "prysm!",
          "nation": "France",
          "age": 17,
          "rating": 75,
          "potential": 87
        }
      ]
    },
    {
      "region": "eu",
      "name": "RMH EZ",
      "abbrev": "RME",
      "seed": 19,
      "strength": 75,
      "colors": [
        "#0f766e",
        "#5eead4"
      ],
      "logo": null,
      "players": [
        {
          "name": "Mikeboy",
          "nation": "Netherlands",
          "age": 17,
          "rating": 77,
          "potential": 91
        },
        {
          "name": "Hyderr",
          "nation": "England",
          "age": 19,
          "rating": 73,
          "potential": 78
        },
        {
          "name": "rust ez95",
          "nation": "France",
          "age": 20,
          "rating": 74,
          "potential": 77
        }
      ]
    },
    {
      "region": "eu",
      "name": "Frites Esports Club",
      "abbrev": "FEC",
      "seed": 20,
      "strength": 74,
      "colors": [
        "#7e22ce",
        "#d8b4fe"
      ],
      "logo": "FritesEsportsClub.png",
      "players": [
        {
          "name": "JWeyts",
          "nation": "Belgium",
          "age": 21,
          "rating": 73,
          "potential": 77
        },
        {
          "name": "wozyen",
          "nation": "Norway",
          "age": 17,
          "rating": 73,
          "potential": 83
        },
        {
          "name": "Kiroxsinho",
          "nation": "Spain",
          "age": 17,
          "rating": 76,
          "potential": 90
        }
      ]
    },
    {
      "region": "eu",
      "name": "Rotation Station",
      "abbrev": "ROS",
      "seed": 21,
      "strength": 74,
      "colors": [
        "#c2410c",
        "#fdba74"
      ],
      "logo": null,
      "players": [
        {
          "name": "Chippy",
          "nation": "England",
          "age": 20,
          "rating": 75,
          "potential": 78
        },
        {
          "name": "mimillo sama",
          "nation": "Italy",
          "age": 20,
          "rating": 75,
          "potential": 78
        },
        {
          "name": "noahsaki",
          "nation": "England",
          "age": 19,
          "rating": 72,
          "potential": 77
        }
      ]
    },
    {
      "region": "eu",
      "name": "TheCollector",
      "abbrev": "THE",
      "seed": 22,
      "strength": 70,
      "colors": [
        "#15803d",
        "#86efac"
      ],
      "logo": null,
      "players": [
        {
          "name": "Pisky",
          "nation": "England",
          "age": 17,
          "rating": 72,
          "potential": 83
        },
        {
          "name": "Mat.",
          "nation": "France",
          "age": 21,
          "rating": 62,
          "potential": 66
        },
        {
          "name": "GiuK",
          "nation": "France",
          "age": 19,
          "rating": 75,
          "potential": 83
        }
      ]
    },
    {
      "region": "eu",
      "name": "RRG",
      "abbrev": "RRG",
      "seed": 23,
      "strength": 73,
      "colors": [
        "#be123c",
        "#fda4af"
      ],
      "logo": null,
      "players": [
        {
          "name": "Rxii",
          "nation": "Spain",
          "age": 19,
          "rating": 72,
          "potential": 79
        },
        {
          "name": "Gawfs",
          "nation": "England",
          "age": 21,
          "rating": 74,
          "potential": 78
        },
        {
          "name": "rysfox.",
          "nation": "France",
          "age": 20,
          "rating": 74,
          "potential": 77
        }
      ]
    },
    {
      "region": "eu",
      "name": "NOKAR Esport",
      "abbrev": "NOE",
      "seed": 24,
      "strength": 71,
      "colors": [
        "#0369a1",
        "#7dd3fc"
      ],
      "logo": "NOKAREsport.png",
      "players": [
        {
          "name": "ThO.",
          "nation": "Netherlands",
          "age": 16,
          "rating": 70,
          "potential": 80
        },
        {
          "name": "Jup",
          "nation": "Norway",
          "age": 18,
          "rating": 70,
          "potential": 77
        },
        {
          "name": "chaaneel.",
          "nation": "Italy",
          "age": 20,
          "rating": 74,
          "potential": 77
        }
      ]
    },
    {
      "region": "eu",
      "name": "NOVO Esports",
      "abbrev": "NOE",
      "seed": 25,
      "strength": 73,
      "colors": [
        "#a16207",
        "#fde047"
      ],
      "logo": "NOVOEsports.png",
      "players": [
        {
          "name": "WTE_Greg",
          "nation": "France",
          "age": 17,
          "rating": 74,
          "potential": 88
        },
        {
          "name": "Kawa",
          "nation": "France",
          "age": 21,
          "rating": 73,
          "potential": 77
        },
        {
          "name": "mhtss",
          "nation": "Belgium",
          "age": 18,
          "rating": 72,
          "potential": 79
        }
      ]
    },
    {
      "region": "eu",
      "name": "Oxalys Bunch",
      "abbrev": "OXB",
      "seed": 26,
      "strength": 71,
      "colors": [
        "#4338ca",
        "#a5b4fc"
      ],
      "logo": null,
      "players": [
        {
          "name": "Nolta",
          "nation": "Kosovo",
          "age": 17,
          "rating": 73,
          "potential": 87
        },
        {
          "name": "Tomio",
          "nation": "Algeria",
          "age": 19,
          "rating": 69,
          "potential": 74
        },
        {
          "name": "Encore",
          "nation": "England",
          "age": 21,
          "rating": 71,
          "potential": 75
        }
      ]
    },
    {
      "region": "eu",
      "name": "joseadores",
      "abbrev": "JOS",
      "seed": 27,
      "strength": 71,
      "colors": [
        "#047857",
        "#6ee7b7"
      ],
      "logo": null,
      "players": [
        {
          "name": "energizer",
          "nation": "Germany",
          "age": 20,
          "rating": 70,
          "potential": 73
        },
        {
          "name": "sml.",
          "nation": "Spain",
          "age": 19,
          "rating": 72,
          "potential": 80
        },
        {
          "name": "dj.",
          "nation": "Germany",
          "age": 17,
          "rating": 70,
          "potential": 81
        }
      ]
    },
    {
      "region": "eu",
      "name": "CKA",
      "abbrev": "CKA",
      "seed": 28,
      "strength": 69,
      "colors": [
        "#9d174d",
        "#f9a8d4"
      ],
      "logo": null,
      "players": [
        {
          "name": "Aspect",
          "nation": "Netherlands",
          "age": 17,
          "rating": 69,
          "potential": 80
        },
        {
          "name": "kadely",
          "nation": "England",
          "age": 21,
          "rating": 68,
          "potential": 72
        },
        {
          "name": "Cofam",
          "nation": "England",
          "age": 17,
          "rating": 71,
          "potential": 84
        }
      ]
    },
    {
      "region": "eu",
      "name": "Seleção",
      "abbrev": "SEO",
      "seed": 29,
      "strength": 69,
      "colors": [
        "#334155",
        "#cbd5e1"
      ],
      "logo": null,
      "players": [
        {
          "name": "MayKo",
          "nation": "Portugal",
          "age": 20,
          "rating": 69,
          "potential": 72
        },
        {
          "name": "Ever",
          "nation": "France",
          "age": 21,
          "rating": 69,
          "potential": 73
        },
        {
          "name": "zeko",
          "nation": "Switzerland",
          "age": 20,
          "rating": 69,
          "potential": 72
        }
      ]
    },
    {
      "region": "eu",
      "name": "SniR Esport",
      "abbrev": "SNE",
      "seed": 30,
      "strength": 68,
      "colors": [
        "#6d28d9",
        "#c4b5fd"
      ],
      "logo": null,
      "players": [
        {
          "name": "k3laer",
          "nation": "France",
          "age": 21,
          "rating": 67,
          "potential": 71
        },
        {
          "name": "Taro",
          "nation": "France",
          "age": 21,
          "rating": 69,
          "potential": 73
        },
        {
          "name": "ghosttinhoo.",
          "nation": "France",
          "age": 17,
          "rating": 69,
          "potential": 81
        }
      ]
    },
    {
      "region": "eu",
      "name": "Reijin Corp",
      "abbrev": "REC",
      "seed": 31,
      "strength": 69,
      "colors": [
        "#0e7490",
        "#67e8f9"
      ],
      "logo": null,
      "players": [
        {
          "name": "slazz",
          "nation": "France",
          "age": 19,
          "rating": 68,
          "potential": 74
        },
        {
          "name": "galax",
          "nation": "France",
          "age": 18,
          "rating": 68,
          "potential": 74
        },
        {
          "name": "xanox",
          "nation": "France",
          "age": 19,
          "rating": 71,
          "potential": 80
        }
      ]
    },
    {
      "region": "eu",
      "name": "The Great Grizzlies",
      "abbrev": "TGG",
      "seed": 32,
      "strength": 67,
      "colors": [
        "#b45309",
        "#fcd34d"
      ],
      "logo": null,
      "players": [
        {
          "name": "Elias.",
          "nation": "Denmark",
          "age": 21,
          "rating": 66,
          "potential": 70
        },
        {
          "name": "Jepsidepsi",
          "nation": "Denmark",
          "age": 21,
          "rating": 68,
          "potential": 72
        },
        {
          "name": "Fluffyalfr3d",
          "nation": "Denmark",
          "age": 21,
          "rating": 66,
          "potential": 70
        }
      ]
    }
  ],
  "na": [
    {
      "region": "na",
      "name": "Passion FC",
      "abbrev": "PAF",
      "seed": 17,
      "strength": 75,
      "colors": [
        "#c2410c",
        "#fdba74"
      ],
      "logo": null,
      "players": [
        {
          "name": "life",
          "nation": "United States",
          "age": 18,
          "rating": 74,
          "potential": 80
        },
        {
          "name": "Mech",
          "nation": "United States",
          "age": 17,
          "rating": 76,
          "potential": 86
        },
        {
          "name": "plexi",
          "nation": "United States",
          "age": 20,
          "rating": 74,
          "potential": 77
        }
      ]
    },
    {
      "region": "na",
      "name": "Gulp",
      "abbrev": "GUL",
      "seed": 18,
      "strength": 71,
      "colors": [
        "#15803d",
        "#86efac"
      ],
      "logo": null,
      "players": [
        {
          "name": "aris",
          "nation": "United States",
          "age": 21,
          "rating": 75,
          "potential": 79
        },
        {
          "name": "Eris",
          "nation": "United States",
          "age": 21,
          "rating": 74,
          "potential": 78
        },
        {
          "name": "Impoh",
          "nation": "United States",
          "age": 21,
          "rating": 65,
          "potential": 69
        }
      ]
    },
    {
      "region": "na",
      "name": "LOB",
      "abbrev": "LOB",
      "seed": 19,
      "strength": 75,
      "colors": [
        "#be123c",
        "#fda4af"
      ],
      "logo": null,
      "players": [
        {
          "name": "Ahduhm",
          "nation": "United States",
          "age": 21,
          "rating": 73,
          "potential": 77
        },
        {
          "name": "ivan",
          "nation": "United States",
          "age": 20,
          "rating": 76,
          "potential": 79
        },
        {
          "name": "oath",
          "nation": "United States",
          "age": 18,
          "rating": 76,
          "potential": 85
        }
      ]
    },
    {
      "region": "na",
      "name": "PLAYHOUSE",
      "abbrev": "PLA",
      "seed": 20,
      "strength": 74,
      "colors": [
        "#0369a1",
        "#7dd3fc"
      ],
      "logo": null,
      "players": [
        {
          "name": "DappDapp",
          "nation": "United States",
          "age": 20,
          "rating": 75,
          "potential": 78
        },
        {
          "name": "Juice",
          "nation": "United States",
          "age": 20,
          "rating": 75,
          "potential": 78
        },
        {
          "name": "monk",
          "nation": "United States",
          "age": 17,
          "rating": 71,
          "potential": 81
        }
      ]
    },
    {
      "region": "na",
      "name": "WASSUP",
      "abbrev": "WAS",
      "seed": 21,
      "strength": 75,
      "colors": [
        "#a16207",
        "#fde047"
      ],
      "logo": null,
      "players": [
        {
          "name": "Alxx",
          "nation": "Canada",
          "age": 21,
          "rating": 74,
          "potential": 78
        },
        {
          "name": "scythe",
          "nation": "United States",
          "age": 16,
          "rating": 74,
          "potential": 87
        },
        {
          "name": "xpurt",
          "nation": "United States",
          "age": 21,
          "rating": 78,
          "potential": 82
        }
      ]
    },
    {
      "region": "na",
      "name": "Lil Step Bros",
      "abbrev": "LSB",
      "seed": 22,
      "strength": 71,
      "colors": [
        "#4338ca",
        "#a5b4fc"
      ],
      "logo": null,
      "players": [
        {
          "name": "AlphaKep",
          "nation": "United States",
          "age": 18,
          "rating": 74,
          "potential": 83
        },
        {
          "name": "guh",
          "nation": "United States",
          "age": 20,
          "rating": 70,
          "potential": 73
        },
        {
          "name": "GarrettG",
          "nation": "United States",
          "age": 20,
          "rating": 70,
          "potential": 73
        }
      ]
    },
    {
      "region": "na",
      "name": "Zero2One",
      "abbrev": "ZER",
      "seed": 23,
      "strength": 70,
      "colors": [
        "#047857",
        "#6ee7b7"
      ],
      "logo": null,
      "players": [
        {
          "name": "Angel",
          "nation": "United States",
          "age": 17,
          "rating": 74,
          "potential": 88
        },
        {
          "name": "Tool",
          "nation": "United States",
          "age": 18,
          "rating": 71,
          "potential": 77
        },
        {
          "name": "astro.",
          "nation": "United States",
          "age": 19,
          "rating": 65,
          "potential": 73
        }
      ]
    },
    {
      "region": "na",
      "name": "AVID Academy",
      "abbrev": "AVA",
      "seed": 24,
      "strength": 71,
      "colors": [
        "#9d174d",
        "#f9a8d4"
      ],
      "logo": null,
      "players": [
        {
          "name": "MannyLR!",
          "nation": "United States",
          "age": 18,
          "rating": 71,
          "potential": 78
        },
        {
          "name": "Cybur.",
          "nation": "Canada",
          "age": 19,
          "rating": 73,
          "potential": 82
        },
        {
          "name": "Demetree.",
          "nation": "United States",
          "age": 19,
          "rating": 69,
          "potential": 74
        }
      ]
    },
    {
      "region": "na",
      "name": "Dignitas Academy",
      "abbrev": "DIA",
      "seed": 25,
      "strength": 69,
      "colors": [
        "#334155",
        "#cbd5e1"
      ],
      "logo": "DignitasAcademy.png",
      "players": [
        {
          "name": "DeaconXT",
          "nation": "United States",
          "age": 16,
          "rating": 70,
          "potential": 81
        },
        {
          "name": "Bolt",
          "nation": "Norway",
          "age": 19,
          "rating": 66,
          "potential": 72
        },
        {
          "name": "Pika",
          "nation": "United States",
          "age": 17,
          "rating": 71,
          "potential": 83
        }
      ]
    },
    {
      "region": "na",
      "name": "Gentlemen",
      "abbrev": "GEN",
      "seed": 26,
      "strength": 71,
      "colors": [
        "#6d28d9",
        "#c4b5fd"
      ],
      "logo": null,
      "players": [
        {
          "name": "kahzii",
          "nation": "United States",
          "age": 16,
          "rating": 71,
          "potential": 84
        },
        {
          "name": "Zineel",
          "nation": "United States",
          "age": 19,
          "rating": 71,
          "potential": 79
        },
        {
          "name": "gman",
          "nation": "United States",
          "age": 19,
          "rating": 72,
          "potential": 81
        }
      ]
    },
    {
      "region": "na",
      "name": "Blackout",
      "abbrev": "BLA",
      "seed": 27,
      "strength": 71,
      "colors": [
        "#0e7490",
        "#67e8f9"
      ],
      "logo": null,
      "players": [
        {
          "name": "Envy-.",
          "nation": "United States",
          "age": 19,
          "rating": 72,
          "potential": 81
        },
        {
          "name": "Cay",
          "nation": "United States",
          "age": 21,
          "rating": 72,
          "potential": 76
        },
        {
          "name": "rich.rl",
          "nation": "Canada",
          "age": 18,
          "rating": 70,
          "potential": 77
        }
      ]
    },
    {
      "region": "na",
      "name": "LSR",
      "abbrev": "LSR",
      "seed": 28,
      "strength": 61,
      "colors": [
        "#b45309",
        "#fcd34d"
      ],
      "logo": null,
      "players": [
        {
          "name": "Roxrz",
          "nation": "United States",
          "age": 21,
          "rating": 61,
          "potential": 65
        },
        {
          "name": "snaz.",
          "nation": "United States",
          "age": 20,
          "rating": 61,
          "potential": 64
        },
        {
          "name": "lunarbrawler",
          "nation": "United States",
          "age": 19,
          "rating": 60,
          "potential": 67
        }
      ]
    },
    {
      "region": "na",
      "name": "Polars Redemption",
      "abbrev": "POR",
      "seed": 29,
      "strength": 66,
      "colors": [
        "#1d4ed8",
        "#93c5fd"
      ],
      "logo": null,
      "players": [
        {
          "name": "jerbear",
          "nation": "United States",
          "age": 17,
          "rating": 60,
          "potential": 72
        },
        {
          "name": "KnightYuh",
          "nation": "United States",
          "age": 19,
          "rating": 67,
          "potential": 72
        },
        {
          "name": "Kehvn",
          "nation": "United States",
          "age": 18,
          "rating": 70,
          "potential": 78
        }
      ]
    },
    {
      "region": "na",
      "name": "ET",
      "abbrev": "ET",
      "seed": 30,
      "strength": 69,
      "colors": [
        "#b91c1c",
        "#fca5a5"
      ],
      "logo": null,
      "players": [
        {
          "name": "Tiz",
          "nation": "United States",
          "age": 19,
          "rating": 69,
          "potential": 77
        },
        {
          "name": "mercii",
          "nation": "United States",
          "age": 21,
          "rating": 68,
          "potential": 72
        },
        {
          "name": "Lunar",
          "nation": "United States",
          "age": 16,
          "rating": 70,
          "potential": 81
        }
      ]
    },
    {
      "region": "na",
      "name": "chiwiwis",
      "abbrev": "CHI",
      "seed": 31,
      "strength": 63,
      "colors": [
        "#0f766e",
        "#5eead4"
      ],
      "logo": null,
      "players": [
        {
          "name": "Pollo",
          "nation": "Mexico",
          "age": 16,
          "rating": 62,
          "potential": 74
        },
        {
          "name": "seek",
          "nation": "United States",
          "age": 20,
          "rating": 60,
          "potential": 63
        },
        {
          "name": "Super.",
          "nation": "Mexico",
          "age": 21,
          "rating": 68,
          "potential": 72
        }
      ]
    },
    {
      "region": "na",
      "name": "Cumberland-Parker tech",
      "abbrev": "CPT",
      "seed": 32,
      "strength": 66,
      "colors": [
        "#7e22ce",
        "#d8b4fe"
      ],
      "logo": null,
      "players": [
        {
          "name": "Mylk",
          "nation": "United States",
          "age": 21,
          "rating": 65,
          "potential": 69
        },
        {
          "name": "Perscope",
          "nation": "United States",
          "age": 21,
          "rating": 68,
          "potential": 72
        },
        {
          "name": "aug",
          "nation": "United States",
          "age": 17,
          "rating": 65,
          "potential": 75
        }
      ]
    }
  ],
  "sam": [
    {
      "region": "sam",
      "name": "ExOdreams",
      "abbrev": "EXO",
      "seed": 17,
      "strength": 73,
      "colors": [
        "#a16207",
        "#fde047"
      ],
      "logo": "ExOdreams.png",
      "players": [
        {
          "name": "nachosky",
          "nation": "Chile",
          "age": 20,
          "rating": 74,
          "potential": 77
        },
        {
          "name": "Tyzai",
          "nation": "Brazil",
          "age": 17,
          "rating": 73,
          "potential": 86
        },
        {
          "name": "edu",
          "nation": "Brazil",
          "age": 20,
          "rating": 72,
          "potential": 75
        }
      ]
    },
    {
      "region": "sam",
      "name": "Arrogantchi",
      "abbrev": "ARR",
      "seed": 18,
      "strength": 72,
      "colors": [
        "#4338ca",
        "#a5b4fc"
      ],
      "logo": null,
      "players": [
        {
          "name": "courtz",
          "nation": "Brazil",
          "age": 17,
          "rating": 71,
          "potential": 83
        },
        {
          "name": "Maathzudo",
          "nation": "Brazil",
          "age": 17,
          "rating": 73,
          "potential": 87
        },
        {
          "name": "nahuz",
          "nation": "Argentina",
          "age": 18,
          "rating": 72,
          "potential": 80
        }
      ]
    },
    {
      "region": "sam",
      "name": "Atypical",
      "abbrev": "ATY",
      "seed": 19,
      "strength": 71,
      "colors": [
        "#047857",
        "#6ee7b7"
      ],
      "logo": "Atypical.png",
      "players": [
        {
          "name": "lunnz",
          "nation": "Brazil",
          "age": 17,
          "rating": 70,
          "potential": 81
        },
        {
          "name": "nikko",
          "nation": "Argentina",
          "age": 18,
          "rating": 73,
          "potential": 82
        },
        {
          "name": "Reaper",
          "nation": "Argentina",
          "age": 21,
          "rating": 70,
          "potential": 74
        }
      ]
    },
    {
      "region": "sam",
      "name": "Dynasty",
      "abbrev": "DYN",
      "seed": 20,
      "strength": 68,
      "colors": [
        "#9d174d",
        "#f9a8d4"
      ],
      "logo": null,
      "players": [
        {
          "name": "Ferraz",
          "nation": "Brazil",
          "age": 20,
          "rating": 72,
          "potential": 75
        },
        {
          "name": "zeeph",
          "nation": "Brazil",
          "age": 16,
          "rating": 60,
          "potential": 70
        },
        {
          "name": "Iguinn",
          "nation": "Brazil",
          "age": 18,
          "rating": 71,
          "potential": 79
        }
      ]
    },
    {
      "region": "sam",
      "name": "VORTEX",
      "abbrev": "VOR",
      "seed": 21,
      "strength": 70,
      "colors": [
        "#334155",
        "#cbd5e1"
      ],
      "logo": null,
      "players": [
        {
          "name": "Daloyy.",
          "nation": "Argentina",
          "age": 16,
          "rating": 70,
          "potential": 82
        },
        {
          "name": "Faxu.",
          "nation": "Argentina",
          "age": 18,
          "rating": 71,
          "potential": 79
        },
        {
          "name": "Mistery",
          "nation": "Brazil",
          "age": 21,
          "rating": 68,
          "potential": 72
        }
      ]
    },
    {
      "region": "sam",
      "name": "Eighty6 Esports",
      "abbrev": "EIE",
      "seed": 22,
      "strength": 70,
      "colors": [
        "#6d28d9",
        "#c4b5fd"
      ],
      "logo": null,
      "players": [
        {
          "name": "daavi",
          "nation": "Brazil",
          "age": 21,
          "rating": 71,
          "potential": 75
        },
        {
          "name": "Sivicao",
          "nation": "Brazil",
          "age": 20,
          "rating": 69,
          "potential": 72
        },
        {
          "name": "pancardes",
          "nation": "Brazil",
          "age": 19,
          "rating": 69,
          "potential": 76
        }
      ]
    },
    {
      "region": "sam",
      "name": "Moonastery E-Sports",
      "abbrev": "MES",
      "seed": 23,
      "strength": 69,
      "colors": [
        "#0e7490",
        "#67e8f9"
      ],
      "logo": null,
      "players": [
        {
          "name": "adway",
          "nation": "Brazil",
          "age": 18,
          "rating": 67,
          "potential": 72
        },
        {
          "name": "zephyr^^",
          "nation": "Brazil",
          "age": 18,
          "rating": 70,
          "potential": 78
        },
        {
          "name": "hellboy",
          "nation": "Brazil",
          "age": 17,
          "rating": 71,
          "potential": 85
        }
      ]
    },
    {
      "region": "sam",
      "name": "pobres team",
      "abbrev": "POT",
      "seed": 24,
      "strength": 68,
      "colors": [
        "#b45309",
        "#fcd34d"
      ],
      "logo": null,
      "players": [
        {
          "name": "twistt",
          "nation": "Brazil",
          "age": 17,
          "rating": 69,
          "potential": 81
        },
        {
          "name": "pl",
          "nation": "Brazil",
          "age": 16,
          "rating": 66,
          "potential": 76
        },
        {
          "name": "dreankz",
          "nation": "Brazil",
          "age": 19,
          "rating": 68,
          "potential": 75
        }
      ]
    },
    {
      "region": "sam",
      "name": "totem",
      "abbrev": "TOT",
      "seed": 25,
      "strength": 69,
      "colors": [
        "#1d4ed8",
        "#93c5fd"
      ],
      "logo": null,
      "players": [
        {
          "name": "Zago",
          "nation": "Brazil",
          "age": 19,
          "rating": 70,
          "potential": 79
        },
        {
          "name": "red",
          "nation": "Brazil",
          "age": 21,
          "rating": 69,
          "potential": 73
        },
        {
          "name": "sneak",
          "nation": "Brazil",
          "age": 20,
          "rating": 67,
          "potential": 70
        }
      ]
    },
    {
      "region": "sam",
      "name": "BoDySplash",
      "abbrev": "BOD",
      "seed": 26,
      "strength": 67,
      "colors": [
        "#b91c1c",
        "#fca5a5"
      ],
      "logo": null,
      "players": [
        {
          "name": "darkZera.",
          "nation": "Brazil",
          "age": 16,
          "rating": 65,
          "potential": 75
        },
        {
          "name": "brittrl",
          "nation": "Brazil",
          "age": 17,
          "rating": 69,
          "potential": 83
        },
        {
          "name": "snawkCRL",
          "nation": "Brazil",
          "age": 21,
          "rating": 67,
          "potential": 71
        }
      ]
    },
    {
      "region": "sam",
      "name": "No need memory",
      "abbrev": "NNM",
      "seed": 27,
      "strength": 67,
      "colors": [
        "#0f766e",
        "#5eead4"
      ],
      "logo": null,
      "players": [
        {
          "name": "Ribas",
          "nation": "Brazil",
          "age": 21,
          "rating": 65,
          "potential": 69
        },
        {
          "name": "Polarrl12",
          "nation": "Brazil",
          "age": 21,
          "rating": 67,
          "potential": 71
        },
        {
          "name": "enzxx_.",
          "nation": "Brazil",
          "age": 20,
          "rating": 68,
          "potential": 71
        }
      ]
    },
    {
      "region": "sam",
      "name": "teletubies",
      "abbrev": "TEL",
      "seed": 28,
      "strength": 67,
      "colors": [
        "#7e22ce",
        "#d8b4fe"
      ],
      "logo": null,
      "players": [
        {
          "name": "DarkElPapa",
          "nation": "Chile",
          "age": 19,
          "rating": 68,
          "potential": 77
        },
        {
          "name": "Dimsµ",
          "nation": "Chile",
          "age": 16,
          "rating": 66,
          "potential": 78
        },
        {
          "name": "mvnuuu.",
          "nation": "Chile",
          "age": 20,
          "rating": 67,
          "potential": 70
        }
      ]
    },
    {
      "region": "sam",
      "name": "timezin",
      "abbrev": "TIM",
      "seed": 29,
      "strength": 65,
      "colors": [
        "#c2410c",
        "#fdba74"
      ],
      "logo": null,
      "players": [
        {
          "name": "granado",
          "nation": "Brazil",
          "age": 20,
          "rating": 64,
          "potential": 67
        },
        {
          "name": "Ashes",
          "nation": "Bolivia",
          "age": 18,
          "rating": 65,
          "potential": 71
        },
        {
          "name": "G0ld3en",
          "nation": "Brazil",
          "age": 17,
          "rating": 65,
          "potential": 76
        }
      ]
    },
    {
      "region": "sam",
      "name": "Joya's",
      "abbrev": "JOS",
      "seed": 30,
      "strength": 66,
      "colors": [
        "#15803d",
        "#86efac"
      ],
      "logo": null,
      "players": [
        {
          "name": "retraitt",
          "nation": "Argentina",
          "age": 19,
          "rating": 65,
          "potential": 72
        },
        {
          "name": "helpersito",
          "nation": "Argentina",
          "age": 17,
          "rating": 67,
          "potential": 81
        },
        {
          "name": "k1hl",
          "nation": "Chile",
          "age": 20,
          "rating": 65,
          "potential": 68
        }
      ]
    },
    {
      "region": "sam",
      "name": "losh tresh",
      "abbrev": "LOT",
      "seed": 31,
      "strength": 66,
      "colors": [
        "#be123c",
        "#fda4af"
      ],
      "logo": null,
      "players": [
        {
          "name": "Nyde",
          "nation": "Peru",
          "age": 18,
          "rating": 66,
          "potential": 74
        },
        {
          "name": "Mixel",
          "nation": "Peru",
          "age": 17,
          "rating": 66,
          "potential": 79
        },
        {
          "name": "SecretSpams.",
          "nation": "Peru",
          "age": 18,
          "rating": 65,
          "potential": 72
        }
      ]
    },
    {
      "region": "sam",
      "name": "Anashe",
      "abbrev": "ANA",
      "seed": 32,
      "strength": 64,
      "colors": [
        "#0369a1",
        "#7dd3fc"
      ],
      "logo": null,
      "players": [
        {
          "name": "Wipes",
          "nation": "Argentina",
          "age": 16,
          "rating": 62,
          "potential": 72
        },
        {
          "name": "Tato.",
          "nation": "Argentina",
          "age": 18,
          "rating": 64,
          "potential": 71
        },
        {
          "name": "Zaell",
          "nation": "Uruguay",
          "age": 18,
          "rating": 65,
          "potential": 73
        }
      ]
    }
  ],
  "mena": [
    {
      "region": "mena",
      "name": "The white horse",
      "abbrev": "TWH",
      "seed": 17,
      "strength": 67,
      "colors": [
        "#334155",
        "#cbd5e1"
      ],
      "logo": null,
      "players": [
        {
          "name": "Bang",
          "nation": "Saudi Arabia",
          "age": 18,
          "rating": 64,
          "potential": 72
        },
        {
          "name": "isRakan",
          "nation": "Saudi Arabia",
          "age": 17,
          "rating": 64,
          "potential": 77
        },
        {
          "name": "nmj",
          "nation": "Saudi Arabia",
          "age": 21,
          "rating": 73,
          "potential": 77
        }
      ]
    },
    {
      "region": "mena",
      "name": "Vorpal Sword",
      "abbrev": "VOS",
      "seed": 18,
      "strength": 68,
      "colors": [
        "#6d28d9",
        "#c4b5fd"
      ],
      "logo": null,
      "players": [
        {
          "name": "Nym0",
          "nation": "Saudi Arabia",
          "age": 20,
          "rating": 72,
          "potential": 75
        },
        {
          "name": "Raed",
          "nation": "Saudi Arabia",
          "age": 20,
          "rating": 70,
          "potential": 73
        },
        {
          "name": "doffy",
          "nation": "Saudi Arabia",
          "age": 20,
          "rating": 63,
          "potential": 66
        }
      ]
    },
    {
      "region": "mena",
      "name": "ASTRION ESPORT",
      "abbrev": "ASE",
      "seed": 19,
      "strength": 71,
      "colors": [
        "#0e7490",
        "#67e8f9"
      ],
      "logo": null,
      "players": [
        {
          "name": "TBSEK",
          "nation": "Saudi Arabia",
          "age": 17,
          "rating": 71,
          "potential": 83
        },
        {
          "name": "Fonx",
          "nation": "Saudi Arabia",
          "age": 21,
          "rating": 70,
          "potential": 74
        },
        {
          "name": "lanx",
          "nation": "Saudi Arabia",
          "age": 19,
          "rating": 71,
          "potential": 78
        }
      ]
    },
    {
      "region": "mena",
      "name": "EON Esports",
      "abbrev": "EOE",
      "seed": 20,
      "strength": 68,
      "colors": [
        "#b45309",
        "#fcd34d"
      ],
      "logo": null,
      "players": [
        {
          "name": "HMO",
          "nation": "Saudi Arabia",
          "age": 18,
          "rating": 68,
          "potential": 73
        },
        {
          "name": "Hassn507",
          "nation": "Saudi Arabia",
          "age": 21,
          "rating": 68,
          "potential": 72
        },
        {
          "name": "Vaxeiiiii",
          "nation": "France",
          "age": 21,
          "rating": 68,
          "potential": 72
        }
      ]
    },
    {
      "region": "mena",
      "name": "Nashmi",
      "abbrev": "NAS",
      "seed": 21,
      "strength": 64,
      "colors": [
        "#1d4ed8",
        "#93c5fd"
      ],
      "logo": null,
      "players": [
        {
          "name": "Bustanji",
          "nation": "Jordan",
          "age": 20,
          "rating": 71,
          "potential": 74
        },
        {
          "name": "jello",
          "nation": "Saudi Arabia",
          "age": 20,
          "rating": 60,
          "potential": 63
        },
        {
          "name": "gatwan",
          "nation": "Saudi Arabia",
          "age": 16,
          "rating": 60,
          "potential": 71
        }
      ]
    },
    {
      "region": "mena",
      "name": "UNREAL",
      "abbrev": "UNR",
      "seed": 22,
      "strength": 67,
      "colors": [
        "#b91c1c",
        "#fca5a5"
      ],
      "logo": null,
      "players": [
        {
          "name": "Sami",
          "nation": "Saudi Arabia",
          "age": 20,
          "rating": 67,
          "potential": 70
        },
        {
          "name": "7aidar",
          "nation": "Kuwait",
          "age": 18,
          "rating": 67,
          "potential": 72
        },
        {
          "name": "Splash !",
          "nation": "Saudi Arabia",
          "age": 18,
          "rating": 67,
          "potential": 72
        }
      ]
    },
    {
      "region": "mena",
      "name": "Team Neon",
      "abbrev": "TEN",
      "seed": 23,
      "strength": 69,
      "colors": [
        "#0f766e",
        "#5eead4"
      ],
      "logo": null,
      "players": [
        {
          "name": "EAAD_24",
          "nation": "Saudi Arabia",
          "age": 16,
          "rating": 70,
          "potential": 83
        },
        {
          "name": "Az-yy",
          "nation": "Saudi Arabia",
          "age": 20,
          "rating": 67,
          "potential": 70
        },
        {
          "name": "Vetrax",
          "nation": "Saudi Arabia",
          "age": 16,
          "rating": 71,
          "potential": 85
        }
      ]
    },
    {
      "region": "mena",
      "name": "We Don't Know",
      "abbrev": "WDT",
      "seed": 24,
      "strength": 69,
      "colors": [
        "#7e22ce",
        "#d8b4fe"
      ],
      "logo": null,
      "players": [
        {
          "name": "z4",
          "nation": "Saudi Arabia",
          "age": 16,
          "rating": 70,
          "potential": 84
        },
        {
          "name": "Nawaf.",
          "nation": "Saudi Arabia",
          "age": 17,
          "rating": 67,
          "potential": 78
        },
        {
          "name": "ghost.",
          "nation": "Saudi Arabia",
          "age": 19,
          "rating": 70,
          "potential": 79
        }
      ]
    },
    {
      "region": "mena",
      "name": "1v1",
      "abbrev": "1V1",
      "seed": 25,
      "strength": 67,
      "colors": [
        "#c2410c",
        "#fdba74"
      ],
      "logo": null,
      "players": [
        {
          "name": "Willie",
          "nation": "Saudi Arabia",
          "age": 18,
          "rating": 68,
          "potential": 76
        },
        {
          "name": "vFbi",
          "nation": "Saudi Arabia",
          "age": 19,
          "rating": 68,
          "potential": 75
        },
        {
          "name": "shadi",
          "nation": "Saudi Arabia",
          "age": 19,
          "rating": 64,
          "potential": 69
        }
      ]
    },
    {
      "region": "mena",
      "name": "Not bad",
      "abbrev": "NOB",
      "seed": 26,
      "strength": 65,
      "colors": [
        "#15803d",
        "#86efac"
      ],
      "logo": null,
      "players": [
        {
          "name": "kitt9",
          "nation": "Saudi Arabia",
          "age": 17,
          "rating": 67,
          "potential": 79
        },
        {
          "name": "KSA28",
          "nation": "Saudi Arabia",
          "age": 21,
          "rating": 60,
          "potential": 64
        },
        {
          "name": "s7wt",
          "nation": "Saudi Arabia",
          "age": 21,
          "rating": 69,
          "potential": 73
        }
      ]
    },
    {
      "region": "mena",
      "name": "team ala7lam",
      "abbrev": "TEA",
      "seed": 27,
      "strength": 67,
      "colors": [
        "#be123c",
        "#fda4af"
      ],
      "logo": null,
      "players": [
        {
          "name": "Yuffie",
          "nation": "Saudi Arabia",
          "age": 16,
          "rating": 67,
          "potential": 79
        },
        {
          "name": "inav",
          "nation": "Kuwait",
          "age": 16,
          "rating": 67,
          "potential": 79
        },
        {
          "name": "BxRw_rl",
          "nation": "Kuwait",
          "age": 16,
          "rating": 66,
          "potential": 77
        }
      ]
    },
    {
      "region": "mena",
      "name": "Mdmryn",
      "abbrev": "MDM",
      "seed": 28,
      "strength": 66,
      "colors": [
        "#0369a1",
        "#7dd3fc"
      ],
      "logo": null,
      "players": [
        {
          "name": "al Ameer",
          "nation": "Bahrain",
          "age": 19,
          "rating": 66,
          "potential": 73
        },
        {
          "name": "ABO KHALID",
          "nation": "Saudi Arabia",
          "age": 21,
          "rating": 65,
          "potential": 69
        },
        {
          "name": "Erv",
          "nation": "Saudi Arabia",
          "age": 17,
          "rating": 66,
          "potential": 78
        }
      ]
    },
    {
      "region": "mena",
      "name": "SQ",
      "abbrev": "SQ",
      "seed": 29,
      "strength": 68,
      "colors": [
        "#a16207",
        "#fde047"
      ],
      "logo": null,
      "players": [
        {
          "name": "Phoenixrl",
          "nation": "Saudi Arabia",
          "age": 19,
          "rating": 68,
          "potential": 77
        },
        {
          "name": "M7mdrl",
          "nation": "Saudi Arabia",
          "age": 21,
          "rating": 67,
          "potential": 71
        },
        {
          "name": "Ozm",
          "nation": "Saudi Arabia",
          "age": 16,
          "rating": 68,
          "potential": 82
        }
      ]
    },
    {
      "region": "mena",
      "name": "elite",
      "abbrev": "ELI",
      "seed": 30,
      "strength": 64,
      "colors": [
        "#4338ca",
        "#a5b4fc"
      ],
      "logo": null,
      "players": [
        {
          "name": "t9berh",
          "nation": "Saudi Arabia",
          "age": 16,
          "rating": 67,
          "potential": 81
        },
        {
          "name": "kd",
          "nation": "Kuwait",
          "age": 21,
          "rating": 63,
          "potential": 67
        },
        {
          "name": "Abo Turki",
          "nation": "Saudi Arabia",
          "age": 17,
          "rating": 63,
          "potential": 75
        }
      ]
    },
    {
      "region": "mena",
      "name": "shadow",
      "abbrev": "SHA",
      "seed": 31,
      "strength": 65,
      "colors": [
        "#047857",
        "#6ee7b7"
      ],
      "logo": null,
      "players": [
        {
          "name": "HzM RL",
          "nation": "Saudi Arabia",
          "age": 19,
          "rating": 66,
          "potential": 74
        },
        {
          "name": "frfsyyyr",
          "nation": "Saudi Arabia",
          "age": 16,
          "rating": 65,
          "potential": 77
        },
        {
          "name": "t w z.",
          "nation": "Saudi Arabia",
          "age": 21,
          "rating": 65,
          "potential": 69
        }
      ]
    },
    {
      "region": "mena",
      "name": "ZZN",
      "abbrev": "ZZN",
      "seed": 32,
      "strength": 65,
      "colors": [
        "#9d174d",
        "#f9a8d4"
      ],
      "logo": null,
      "players": [
        {
          "name": "+966 T",
          "nation": "Saudi Arabia",
          "age": 16,
          "rating": 66,
          "potential": 80
        },
        {
          "name": "ZayedRikow.",
          "nation": "United Arab Emirates",
          "age": 17,
          "rating": 66,
          "potential": 80
        },
        {
          "name": "Noth",
          "nation": "Saudi Arabia",
          "age": 19,
          "rating": 64,
          "potential": 71
        }
      ]
    }
  ]
};

const EXTRA_PRODIGIES = [
  {
    "name": "AztraL",
    "nation": "Belgium",
    "region": "eu",
    "age": 17,
    "rating": 74,
    "potential": 84
  },
  {
    "name": "rebmob",
    "nation": "England",
    "region": "eu",
    "age": 16,
    "rating": 71,
    "potential": 83
  },
  {
    "name": "vorce",
    "nation": "Germany",
    "region": "eu",
    "age": 18,
    "rating": 71,
    "potential": 85
  },
  {
    "name": "Stake",
    "nation": "Germany",
    "region": "eu",
    "age": 15,
    "rating": 64,
    "potential": 86
  },
  {
    "name": "Denisinho",
    "nation": "Spain",
    "region": "eu",
    "age": 16,
    "rating": 70,
    "potential": 91
  },
  {
    "name": "cocoo",
    "nation": "France",
    "region": "eu",
    "age": 16,
    "rating": 67,
    "potential": 87
  },
  {
    "name": "Smokez",
    "nation": "Northern Ireland",
    "region": "eu",
    "age": 16,
    "rating": 69,
    "potential": 87
  },
  {
    "name": "Shark.",
    "nation": "Ireland",
    "region": "eu",
    "age": 16,
    "rating": 66,
    "potential": 87
  },
  {
    "name": "scream.",
    "nation": "Belgium",
    "region": "eu",
    "age": 16,
    "rating": 65,
    "potential": 87
  },
  {
    "name": "Kérian",
    "nation": "Poland",
    "region": "eu",
    "age": 15,
    "rating": 72,
    "potential": 90
  },
  {
    "name": "jelly.",
    "nation": "Australia",
    "region": "eu",
    "age": 15,
    "rating": 67,
    "potential": 82
  },
  {
    "name": "Kaydop",
    "nation": "Sweden",
    "region": "eu",
    "age": 15,
    "rating": 70,
    "potential": 82
  },
  {
    "name": "Fairy Peak!",
    "nation": "Spain",
    "region": "eu",
    "age": 18,
    "rating": 69,
    "potential": 93
  },
  {
    "name": "Matt",
    "nation": "United States",
    "region": "na",
    "age": 18,
    "rating": 73,
    "potential": 93
  },
  {
    "name": "pyrix",
    "nation": "Canada",
    "region": "na",
    "age": 18,
    "rating": 75,
    "potential": 93
  },
  {
    "name": "Glowing",
    "nation": "United States",
    "region": "na",
    "age": 15,
    "rating": 70,
    "potential": 90
  },
  {
    "name": "Kiro",
    "nation": "Mexico",
    "region": "na",
    "age": 15,
    "rating": 71,
    "potential": 82
  },
  {
    "name": "Exiled",
    "nation": "United States",
    "region": "na",
    "age": 17,
    "rating": 73,
    "potential": 84
  },
  {
    "name": "m4.",
    "nation": "United States",
    "region": "na",
    "age": 17,
    "rating": 73,
    "potential": 88
  },
  {
    "name": "Vaden .",
    "nation": "Canada",
    "region": "na",
    "age": 18,
    "rating": 63,
    "potential": 93
  },
  {
    "name": "sxtn",
    "nation": "United States",
    "region": "na",
    "age": 17,
    "rating": 73,
    "potential": 92
  },
  {
    "name": "bolti",
    "nation": "Canada",
    "region": "na",
    "age": 18,
    "rating": 68,
    "potential": 93
  },
  {
    "name": "Widow",
    "nation": "United States",
    "region": "na",
    "age": 18,
    "rating": 71,
    "potential": 89
  },
  {
    "name": "Baahee",
    "nation": "United States",
    "region": "na",
    "age": 18,
    "rating": 65,
    "potential": 93
  },
  {
    "name": "Nytrx.",
    "nation": "United States",
    "region": "na",
    "age": 17,
    "rating": 74,
    "potential": 88
  },
  {
    "name": "Hexic",
    "nation": "United States",
    "region": "na",
    "age": 17,
    "rating": 71,
    "potential": 92
  },
  {
    "name": "LeoDkn",
    "nation": "Colombia",
    "region": "sam",
    "age": 17,
    "rating": 69,
    "potential": 84
  },
  {
    "name": "klaus",
    "nation": "Brazil",
    "region": "sam",
    "age": 16,
    "rating": 69,
    "potential": 83
  },
  {
    "name": "davinsano",
    "nation": "Colombia",
    "region": "sam",
    "age": 15,
    "rating": 68,
    "potential": 82
  },
  {
    "name": "brunozyy",
    "nation": "Argentina",
    "region": "sam",
    "age": 18,
    "rating": 73,
    "potential": 89
  },
  {
    "name": "vtrzxs",
    "nation": "Brazil",
    "region": "sam",
    "age": 15,
    "rating": 63,
    "potential": 86
  },
  {
    "name": "Ltkmønster",
    "nation": "Brazil",
    "region": "sam",
    "age": 16,
    "rating": 75,
    "potential": 84
  },
  {
    "name": "noctnx.",
    "nation": "Brazil",
    "region": "sam",
    "age": 18,
    "rating": 72,
    "potential": 89
  },
  {
    "name": "regisspd",
    "nation": "Brazil",
    "region": "sam",
    "age": 15,
    "rating": 70,
    "potential": 90
  },
  {
    "name": "kng",
    "nation": "Argentina",
    "region": "sam",
    "age": 16,
    "rating": 69,
    "potential": 91
  },
  {
    "name": "Rougez",
    "nation": "Paraguay",
    "region": "sam",
    "age": 18,
    "rating": 64,
    "potential": 93
  },
  {
    "name": "betinhorl_",
    "nation": "Brazil",
    "region": "sam",
    "age": 18,
    "rating": 67,
    "potential": 93
  },
  {
    "name": "azr7.",
    "nation": "Brazil",
    "region": "sam",
    "age": 16,
    "rating": 65,
    "potential": 87
  },
  {
    "name": "above",
    "nation": "Brazil",
    "region": "sam",
    "age": 17,
    "rating": 67,
    "potential": 88
  },
  {
    "name": "lynx17",
    "nation": "Morocco",
    "region": "mena",
    "age": 15,
    "rating": 66,
    "potential": 90
  },
  {
    "name": "Ronsy",
    "nation": "Saudi Arabia",
    "region": "mena",
    "age": 17,
    "rating": 70,
    "potential": 84
  },
  {
    "name": "Swizx",
    "nation": "Saudi Arabia",
    "region": "mena",
    "age": 17,
    "rating": 70,
    "potential": 84
  },
  {
    "name": "Rxa",
    "nation": "Saudi Arabia",
    "region": "mena",
    "age": 15,
    "rating": 63,
    "potential": 90
  },
  {
    "name": "Whm.",
    "nation": "Saudi Arabia",
    "region": "mena",
    "age": 18,
    "rating": 74,
    "potential": 89
  },
  {
    "name": "ncdf7",
    "nation": "Saudi Arabia",
    "region": "mena",
    "age": 16,
    "rating": 75,
    "potential": 87
  },
  {
    "name": "abo3zh",
    "nation": "Saudi Arabia",
    "region": "mena",
    "age": 17,
    "rating": 69,
    "potential": 92
  },
  {
    "name": "Aser",
    "nation": "Saudi Arabia",
    "region": "mena",
    "age": 17,
    "rating": 68,
    "potential": 88
  },
  {
    "name": "Snipez",
    "nation": "Jordan",
    "region": "mena",
    "age": 17,
    "rating": 67,
    "potential": 92
  },
  {
    "name": "derpy",
    "nation": "Jordan",
    "region": "mena",
    "age": 18,
    "rating": 65,
    "potential": 85
  },
  {
    "name": "RS2F",
    "nation": "Saudi Arabia",
    "region": "mena",
    "age": 17,
    "rating": 69,
    "potential": 92
  },
  {
    "name": "x_mw_",
    "nation": "Saudi Arabia",
    "region": "mena",
    "age": 16,
    "rating": 65,
    "potential": 87
  },
  {
    "name": "M7",
    "nation": "Saudi Arabia",
    "region": "mena",
    "age": 18,
    "rating": 74,
    "potential": 85
  }
];

module.exports = { TOP32_REGIONS, TOP32_CLUBS, EXTRA_PRODIGIES };
