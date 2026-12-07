/* Design... I guess?  -  translations. English is the base (js/config.js + js/tutorial.config.js); this file holds the Chinese.
   Everything the visitor reads is here, so you can improve any sentence without touching the logic.
   Hand-drawn art (config `art`, tutorial `art`) is English: in Chinese the plain text is shown instead,
   unless you also give a Chinese drawing (tutorial: `artZh`). */
window.ZINE_I18N = {
  zh: {
    words: {
      wordmark: "设计……大概吧？",
      byline: "一本光栅动画 Zine，作者 Keyi He",
      unfold: "点击 Zine，把它展开",
      turnOver: "翻面",
      wholeStrip: "查看完整 Zine",
      gridCard: "Grid Card"
    },
    hints: {
      level: "和插画对齐。",
      slide: "左右滑动它。",
      lift: "向上或向下拉起，就能取下。",
      nothing: "这一面没有会动的画面。",
      question: "这幅插画背后的问题。再翻一次面就能回去。",
      carry: "把它停在一幅插画上，就能走进去。",
      tuck: "松手收起"
    },
    ui: {
      aligned: "已对齐",
      pages: (n) => `共 ${n} 页`,
      page: (i, q) => `第 ${i} 页：${q}`,
      pageAlt: (i) => `第 ${i} 页`,
      prev: "上一页",
      next: "下一页",
      zine: "Zine",
      langButton: "EN",                                  // the button shows the language you can switch TO
      langLabel: "切换到英文"
    },
    questions: ["封面", "我是谁？", "什么是艺术？什么是设计？", "什么是设计？", "设计时应该考虑谁？", "谁可以成为设计师？", "我在解决所有问题吗？", "设计会有终点吗？"],
    // tutorial: keyed by "<step id>" (single-phase steps) or "<step id>.<phase>"
    tutorial: {
      stepInside: { hint: "点击任意一页，走进去。" },
      "gridCard.noScan": { hint: "这一页是静止的。去下一页吧——它会动。" },
      "gridCard.pickup": { hint: "拿起 Grid Card，把它滑过插画，让画面动起来。" },
      "gridCard.slide": { hint: "对齐之后，左右滑动。" },
      "gridCard.recover": { hint: "点击任意一页，走进去。" },
      putAway: { hint: "把 Grid Card 拖回这里收起来。" },
      viewFullZine: { hint: "点这里，看完整的旅程。" },
      turnOver: { hint: "翻到背面，看看插画背后的问题。" },
      yourJourney: { hint: "跟着你的旅程走，看看你探索过哪些页面。", legend: ["还没探索", "已探索", "你在这里"], note: "点一个圆点，直接跳到那一页。" }
    }
  }
};
