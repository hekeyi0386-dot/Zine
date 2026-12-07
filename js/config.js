/* Design... I guess?  -  interactive zine, configuration.
   Everything you might change lives here. The logic in app.js reads it; you never need to edit app.js.

   HAND-DRAWN UI: every entry in `art` is null (= the built-in placeholder is used).
   To use your own drawing, put the file in assets/ui/ and write its path, e.g.  turnOver: "assets/ui/turn-over.png"  */
window.ZINE = {
  pageAspect: 2953 / 2079,          // the zine page = proportion of the question cards
  drawingAspect: 1800 / 1320,       // drawings keep their own proportion inside the page (never cropped)

  // the strip in order; front = black & white side, back = colour side of the same page.
  // pages with a scanimation also have frame1 / frame2 and zones (the parts that move, as fractions of the drawing)
  pages: [
  {
    "n": 1,
    "id": "cover",
    "back": "assets/pages/back/01_intro.png",
    "front": "assets/pages/front/01_cover.png",
    "question": "Cover"
  },
  {
    "n": 2,
    "id": "prologue",
    "back": "assets/pages/back/02_who_am_i.png",
    "front": "assets/pages/front/02_prologue_printed.png",
    "frame1": "assets/scan/02_prologue_frame1.png",
    "frame2": "assets/scan/02_prologue_frame2.png",
    "zones": [
      [
        0.75758,
        0.00152,
        0.90909,
        0.21364
      ],
      [
        0.48485,
        0.14545,
        0.66667,
        0.43106
      ]
    ],
    "question": "Who am I?"
  },
  {
    "n": 3,
    "id": "cups",
    "back": "assets/pages/back/03_what_is_art_what_is_design.png",
    "front": "assets/pages/front/03_cups_printed.png",
    "frame1": "assets/scan/03_cups_frame1.png",
    "frame2": "assets/scan/03_cups_frame2.png",
    "zones": [
      [
        0.33333,
        0.14924,
        0.63636,
        0.49773
      ]
    ],
    "question": "What is art? What is design?"
  },
  {
    "n": 4,
    "id": "cooking",
    "back": "assets/pages/back/04_what_is_design.png",
    "front": "assets/pages/front/04_cooking_printed.png",
    "frame1": "assets/scan/04_cooking_frame1.png",
    "frame2": "assets/scan/04_cooking_frame2.png",
    "zones": [
      [
        0.39394,
        0.4553,
        0.58333,
        0.63409
      ]
    ],
    "question": "What is design?"
  },
  {
    "n": 5,
    "id": "umbrella",
    "back": "assets/pages/back/05_who_should_be_considered.png",
    "front": "assets/pages/front/05_umbrella_printed.png",
    "frame1": "assets/scan/05_umbrella_frame1.png",
    "frame2": "assets/scan/05_umbrella_frame2.png",
    "zones": [
      [
        0.03788,
        0.09697,
        0.9697,
        0.72576
      ],
      [
        0.38636,
        0.80606,
        0.44697,
        0.88258
      ],
      [
        0.55303,
        0.88864,
        0.61364,
        0.96742
      ],
      [
        0.77273,
        0.93258,
        0.83333,
        1.0
      ]
    ],
    "question": "Who should be considered when designing?"
  },
  {
    "n": 6,
    "id": "gate",
    "back": "assets/pages/back/06_who_can_be_a_designer.png",
    "front": "assets/pages/front/06_gate_printed.png",
    "frame1": "assets/scan/06_gate_frame1.png",
    "frame2": "assets/scan/06_gate_frame2.png",
    "zones": [
      [
        0.0,
        0.00909,
        1.0,
        0.66591
      ]
    ],
    "question": "Who can be a designer?"
  },
  {
    "n": 7,
    "id": "iceberg",
    "back": "assets/pages/back/07_am_i_solving_all_the_problems.png",
    "front": "assets/pages/front/07_iceberg_printed.png",
    "frame1": "assets/scan/07_iceberg_frame1.png",
    "frame2": "assets/scan/07_iceberg_frame2.png",
    "zones": [
      [
        0.0,
        0.38712,
        1.0,
        1.0
      ]
    ],
    "question": "Am I solving all the problems?"
  },
  {
    "n": 8,
    "id": "path",
    "back": "assets/pages/back/08_does_design_ever_end.png",
    "front": "assets/pages/front/08_path_printed.png",
    "frame1": "assets/scan/08_path_frame1.png",
    "frame2": "assets/scan/08_path_frame2.png",
    "zones": [
      [
        0.60606,
        0.0,
        0.9697,
        0.44318
      ]
    ],
    "question": "Does design ever end?"
  }
],

  lang: "en",                       // "en" | "zh" (set at start from the visitor's choice / browser language, see js/i18n.js)
  scan: {
    stripeFraction: 1.25 / 122,     // stripe width / drawing width: identical to the printed zine and the printed card
    cardMarginStripes: 4,           // the Grid Card is 4 stripes wider than a drawing on each side = room to slide
    cardMarginY: 0.035
  },
  snap: { approachPx: 84, lockPx: 13, releasePx: 64, minOverlap: 0.5, hoverFocusMs: 380 },
  fold: { closed: 178, overview: 62, focus: 64, tiltIntro: 24, tiltOverview: 17 },

  words: {
    wordmark: "Design\u2026 I guess?",
    byline: "A scanimation Zine by Keyi He",
    unfold: "Click the Zine to unfold it",
    turnOver: "Turn over",
    wholeStrip: "View Full Zine",
    gridCard: "Grid Card"
  },
  hints: {
    level: "Bring it level with the drawing.",
    slide: "Slide it sideways.",
    lift: "Lift it up or down to take it off.",
    nothing: "Nothing moves on this side.",
    question: "The question behind this drawing. Turn over to go back.",
    carry: "Hold it over a drawing to step in.",
    tuck: "Release to tuck away"
  },

  art: {
    wordmark: null, unfold: null, turnOver: null, wholeStrip: null, chevronLeft: null, chevronRight: null,
    viewerFilm: null, viewerTab: null, alignedChip: null, journeyMark: null, cursor: null,
    hints: { level: null, slide: null, lift: null, nothing: null, question: null, carry: null, tuck: null }
  }
};
