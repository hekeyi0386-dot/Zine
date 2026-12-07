/* Design... I guess?  -  onboarding tutorial: the content of every step.
   This file is the only thing you need to touch to replace the temporary text / arrows with your own drawings.
   The logic lives in js/tutorial.js and never has to change.

   Every step (and, for step 2, every phase of it) has these independent fields:
     hint          temporary hint text (also used as the alt text of `art`)
     art           hand-drawn hint image, e.g. "assets/ui/tutorial/step1.png" or .svg   (null = show `hint` as text)
     arrow         hand-drawn arrow image (draw it pointing DOWN, it is rotated towards the highlight automatically)
                   null = built-in temporary arrow, false = no arrow
     arrowRotate   true = rotate the arrow towards the highlight, false = use your drawing exactly as it is
     target        what is highlighted (see TARGETS in tutorial.js: "zine", "gridCardHome", "drawingAndCard", "storageAndCard", "nextChevron",
                   "viewFullZine", "turnOver", "journey", or any CSS selector such as "#turnBtn")
     pad / radius  breathing room around the highlight, and its corner radius, in px
     position      where the hint sits: prefer = sides in order of preference ("above" | "below" | "left" | "right"),
                   align = "center" | "start" | "end" along that side, gap = distance to the highlight in px.
                   The hint moves to another side by itself if the preferred one would cover the zine or does not fit.
     size          "md" | "large"
     trigger       when the step may begin            (names in TRIGGERS in tutorial.js)
     completion    what the visitor has to do         (names in COMPLETIONS in tutorial.js)
     transition    spotlightMs = how long the spotlight takes to glide there, hintDelayMs = delay before the hint fades in
     afterMs       pause after the step is done, before the next one starts (lets the visitor enjoy what they just did) */
window.ZINE_TUTORIAL = {
  dim: "rgba(18, 30, 44, .5)",          // colour of the dimmed overlay (kept light, the zine stays visible)
  steps: [
    {
      id: "stepInside",
      trigger: "overviewIdle", completion: "enteredFocus",
      hint: "Click any page to step inside.", art: null,
      target: "zine", pad: 26, radius: 22,
      arrow: false, arrowRotate: true,
      position: { prefer: ["above", "below"], align: "center", gap: 22 },
      size: "large",
      transition: { spotlightMs: 700, hintDelayMs: 350 },
      afterMs: 0
    },
    {
      id: "gridCard",
      trigger: "focusIdle", completion: "scanimationTried", phaseResolver: "gridCard",
      slideStripes: 10,                                  // how far the card has to be slid (in stripes) before the step counts as done
      afterMs: 900,
      // the visitor is on a page without a scanimation: send them to one
      noScan: {
        hint: "This page stands still. Step to the next one — it moves.", art: null,
        target: "nextChevron", pad: 14, radius: 30,
        arrow: null, arrowRotate: true,
        position: { prefer: ["left", "above"], align: "center", gap: 14 },
        allowArrows: true,                               // arrow keys / wheel / the chevron may be used in this phase
        transition: { spotlightMs: 600, hintDelayMs: 300 }
      },
      // 2a: the Grid Card is still in its slot
      pickup: {
        hint: "Pick up the Grid Card and slide it over the illustration to bring it to life.", art: null,
        target: "gridCardHome", pad: 12, radius: 18,
        arrow: null, arrowRotate: true,
        position: { prefer: ["left", "above"], align: "center", gap: 16 },
        transition: { spotlightMs: 750, hintDelayMs: 400 }
      },
      // 2b: the Grid Card is out: the spotlight moves to the illustration and the card
      slide: {
        hint: "Line it up, then slide it sideways.", art: null,
        target: "drawingAndCard", pad: 26, radius: 18,
        arrow: false, arrowRotate: true,
        position: { prefer: ["above", "below"], align: "center", gap: 16 },
        transition: { spotlightMs: 750, hintDelayMs: 300 }
      },
      // safety net: the visitor left the page view by accident
      recover: {
        hint: "Click any page to step inside.", art: null,
        target: "zine", pad: 26, radius: 22,
        arrow: false, arrowRotate: true,
        position: { prefer: ["above", "below"], align: "center", gap: 22 },
        size: "large",
        transition: { spotlightMs: 600, hintDelayMs: 300 }
      }
    },
    {
      id: "putAway",
      trigger: "focusSettled", completion: "cardStored",
      hint: "Drag the Grid Card back here to put it away.", art: null,
      target: "storageAndCard",                          // two highlights: the card's slot and the Grid Card itself (the first one is what the hint points at)
      pad: 12, radius: 18,
      arrow: null, arrowRotate: true,
      position: { prefer: ["left", "above"], align: "center", gap: 16 },
      transition: { spotlightMs: 700, hintDelayMs: 350 },
      afterMs: 400
    },
    {
      id: "viewFullZine",
      trigger: "focusIdle", completion: "backToOverview",
      hint: "Click here to see the whole journey.", art: null,
      target: "viewFullZine", pad: 10, radius: 999,
      arrow: null, arrowRotate: true,
      position: { prefer: ["below"], align: "end", gap: 12 },
      transition: { spotlightMs: 700, hintDelayMs: 350 },
      afterMs: 300
    },
    {
      id: "turnOver",
      trigger: "overviewIdle", completion: "turnedOver",
      hint: "Turn it over to discover the questions behind the illustrations.", art: null,
      target: "turnOver", pad: 10, radius: 999,
      arrow: null, arrowRotate: true,
      position: { prefer: ["below"], align: "end", gap: 12 },
      transition: { spotlightMs: 700, hintDelayMs: 350 },
      afterMs: 500
    },
    {
      id: "yourJourney",
      trigger: "overviewIdle", completion: "hoveredJourney",
      dwellTouchMs: 4500,                                // on a touch screen (no hovering): how long the hint stays before the tutorial ends
      dwellMs: 1400,                                     // how long the pointer has to rest over the journey line
      hint: "Follow your journey and see which pages you’ve explored.", art: null,
      // small key under the hint (temporary text; dot = white | black | yellow)
      legend: [
        { dot: "white", text: "not explored yet" },
        { dot: "black", text: "explored" },
        { dot: "yellow", text: "you are here" }
      ],
      note: "Click a dot to jump straight to that page.",
      target: "journey", pad: 20, radius: 26,
      arrow: null, arrowRotate: true,
      position: { prefer: ["left", "right", "above"], align: "center", gap: 16 },
      transition: { spotlightMs: 700, hintDelayMs: 350 },
      afterMs: 0
    }
  ]
};
