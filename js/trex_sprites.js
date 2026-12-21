// Frame layout of the T-Rex sprite atlases cut from the supplied sprite sheets
// (projects/cece_game/art_assets/t_rex_race/). One row per animation, frames
// left to right, each frame bottom-centered in its cell.
export const TREX_SPRITES = {
  "rear": {
    "cellW": 127,
    "cellH": 169,
    "anims": {
      "run": {
        "row": 0,
        "count": 8
      },
      "jump": {
        "row": 1,
        "count": 8
      },
      "idle": {
        "row": 2,
        "count": 4
      },
      "boost": {
        "row": 3,
        "count": 8
      },
      "stumble": {
        "row": 4,
        "count": 4
      }
    },
    "src": "assets/trex_rear.png"
  },
  "diagonal": {
    "cellW": 184,
    "cellH": 127,
    "anims": {
      "run": {
        "row": 0,
        "count": 8
      },
      "jump": {
        "row": 1,
        "count": 8
      },
      "idle": {
        "row": 2,
        "count": 4
      },
      "boost": {
        "row": 3,
        "count": 8
      },
      "stumble": {
        "row": 4,
        "count": 4
      }
    },
    "src": "assets/trex_diagonal.png"
  }
};
