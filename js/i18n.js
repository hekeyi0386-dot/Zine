/* Design... I guess?  -  translations. English is the base (js/config.js + js/tutorial.config.js); this file holds the Chinese.
   Everything the visitor reads is here, so you can improve any sentence without touching the logic.
   Hand-drawn art (config `art`, tutorial `art`) is English: in Chinese the plain text is shown instead,
   unless you also give a Chinese drawing (tutorial: `artZh`). */
window.ZINE_I18N = {
  zh: {
    words: {
      wordmark: "设计……吗？",
      byline: "一本光栅故事书，作者 @柯熠Keyi",
      unfold: "点击故事书把它展开",
      turnOver: "翻面",
      wholeStrip: "查看完整故事书",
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
      zine: "故事书",
      langButton: "EN",                                  // the button shows the language you can switch TO
      langLabel: "切换到英文"
    },
    questions: ["封面", "我是谁？", "什么是艺术？什么是设计？", "什么是设计？", "设计时应该考虑谁？", "谁可以成为设计师？", "我在解决所有问题吗？", "设计会有终点吗？"],
    // tutorial: keyed by "<step id>" (single-phase steps) or "<step id>.<phase>"
    tutorial: {
      stepInside: { hint: "点击任意一页更近地探索。" },
      "gridCard.noScan": { hint: "这一页是静止的。去下一页吧——它会动。" },
      "gridCard.pickup": { hint: "拿起这张卡片，把它滑过插画，让画面动起来。" },
      "gridCard.slide": { hint: "对齐之后，左右滑动。" },
      "gridCard.recover": { hint: "点击任意一页更近地探索。" },
      putAway: { hint: "把这张卡片拖回这里收起来。" },
      viewFullZine: { hint: "点这里，看完整的旅程。" },
      turnOver: { hint: "翻到背面，看看插画背后的问题。" },
      yourJourney: { hint: "这里可以看到你探索过哪些页面。", legend: ["还没探索", "已探索", "你在这里"], note: "点一个圆点，直接跳到那一页。" }
    }
  }
};
