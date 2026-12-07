# Design… I guess? — 互动电子 Zine（第二版）

## 打开方式
双击 `index.html`，用 Chrome、Edge、Firefox 或 Safari 打开即可，不需要服务器。
如果浏览器拦截本地文件，在这个文件夹里运行 `python3 -m http.server`，再打开 http://localhost:8000 。
推荐在电脑上用鼠标或触控板浏览。

## 怎么玩
- **开场：** 合起来的 zine 在中间，鼠标移上去会轻轻掀开。点击它（或按 Enter）展开整条手风琴。
- **整体视图：** 8 页连成一条立体折纸带。鼠标经过的页会亮起黄色边框，点一下就进入那一页。
- **进入一页：** 镜头沿纸带滑过去，这一页正面朝你、完全平整，左右两页向后折开。
  - 去相邻的页：点旁边露出的页、键盘 ← →、滚轮，或屏幕两侧的箭头。
  - 回到整体视图：点空白处、"View Full Zine"，或按 Esc。
- **翻面：** "Turn over"、F 键或空格键。整条纸带上下翻过来，问题就在对应图片背后，位置保持不变。
- **旅程线：** 底部 8 个点代表 8 页。没看过的是黑点，看过的是白点，当前页是黄色，点一下直接跳过去。
- **Grid Card（光栅卡）：** 右下角那片透明胶片。
  - 拖到图上，靠近时出现对齐线，卡被轻轻吸过去，对上时锁住并出现 "Aligned"。
  - 锁住后只固定上下位置，左右可以随意滑，滑出图的边缘也没关系，不会被拉回去。卡下方的刻度跟着卡走，黄点落在刻度上时就是一帧干净的画面。
  - 上下拉开就脱离。
  - 收起来：拖着卡，把鼠标移到右下角放卡的位置，卡会缩小并出现 "Release to tuck away"，松手就收回去；移开就恢复原样。在空白处松手、双击卡片或按 Esc，卡也会回到原位。
  - 在整体视图里把卡停在某张图上一会儿，会自动进入那一页。
  - 对齐状态下翻到下一张图，卡保持对齐。

## 文件结构
```
index.html            页面结构
css/style.css         视觉：颜色、字体、版面、光栅卡样式
js/config.js          所有可调整的内容：页面文件、文字、提示、条纹与吸附参数、手绘 UI 路径
js/app.js             交互逻辑（不需要改）
assets/pages/front    正面：封面 + 7 张"印刷效果"交错图（只有会动的部分交错）
assets/pages/back     背面：开篇文字 + 7 个问题（你的原图，未改动）
assets/scan           每张图的 frame1 / frame2 原图（未改动），光栅动画用它们实时计算
assets/ui             放你手绘的 UI 素材
assets/fonts          界面字体 Bricolage Grotesque（OFL 开源授权）
```

## 换成你手绘的 UI
1. 把图片（PNG 带透明背景，或 SVG）放进 `assets/ui/`。
2. 打开 `js/config.js`，在最下面的 `art` 里把对应项的 `null` 改成文件路径，例如：
   `turnOver: "assets/ui/turn-over.png",`
3. 刷新页面。改回 `null` 就恢复成默认样式。

| 名称 | 用在哪里 |
|---|---|
| wordmark | 左上角标题 |
| unfold | 开场的"点击展开"提示 |
| turnOver / wholeStrip | 右上角的翻面、整条纸带按钮 |
| chevronLeft / chevronRight | 屏幕两侧的箭头 |
| viewerFilm | 光栅卡的胶片外观（条纹本身由程序画，保证精确） |
| viewerTab | 光栅卡右侧的拉手 |
| alignedChip | 对齐成功时出现的标签 |
| cursor | 鼠标指针（建议 32 × 32 px） |
| hints 里的每一项 | 对应的提示语：level、slide、lift、nothing、question、carry、tuck（收纳提示） |

界面上的文字（标题、署名、按钮名、提示语）也都在 `js/config.js` 的 `words` 和 `hints` 里，可以直接改。

## 可调参数（js/config.js）
- `scan.stripeFraction`：条纹宽度 = 图宽 × 这个比例。现在是 1.25/122，和印刷版、实体光栅卡完全一样。
- `scan.cardMarginStripes`：卡片比图左右各宽几条，也就是可以滑动的范围。
- `snap`：开始吸附的距离、锁定距离、拉开脱离的距离，以及卡在整体视图里停留多久会自动进入那一页。
- `fold`：合起来、整体视图、聚焦时的折角，以及俯视角度。
- 每页的 `zones`：会动的区域。区域以外永远显示 frame 1，保持静止。

## 已测试
在无头 Chrome 里用真实鼠标和键盘，跑了 1280×720、1440×900（2 倍屏）、1920×1080（1.5 倍屏）三种尺寸：
- 所有导航、翻面、光栅卡的吸附、滑动、脱离和回位都按预期工作，控制台没有报错。
- 对齐和滑动后截屏，与 frame 1 / frame 2 逐像素比对：对的那一帧误差 0.0–0.2%，另一帧 99–100%。
- 动画进行中快速连按方向键和翻面，最终状态正确，页面停在正中间。


## 新手引导（Tutorial）

每次打开或刷新网站、第一次展开 Zine 后自动启动（不再记录"已完成"，同一次访问里只会出现一遍），共 6 步：
Step Inside → Grid Card（取出并滑动）→ Put Away（收回右下角）→ View Full Zine → Turn Over → Your Journey。
它是独立模块，只读取网站状态，不改动原有交互。

| 文件 | 作用 |
|---|---|
| `js/tutorial.config.js` | **每一步的内容**：提示文字 `hint`、手绘提示图 `art`、箭头图 `arrow`、高亮目标 `target`、提示位置 `position`、触发条件 `trigger`、完成条件 `completion`、过渡动画 `transition`。替换手绘素材只改这里。 |
| `js/tutorial.js` | 逻辑（遮罩、聚光灯、提示位置计算、条件判断），一般不用改。 |
| `css/tutorial.css` | 遮罩和提示文字的样式。 |

**换成手绘素材：** 把 PNG/SVG 放进 `assets/ui/tutorial/`，在 `tutorial.config.js` 里把对应步骤的 `art`（提示图）或 `arrow`（箭头，请画成朝下，程序会自动旋转）写成路径即可；`null` 表示继续用临时文字/箭头。

**测试：** 刷新页面就会重新开始。`Shift + Esc` 跳过；控制台运行 `ZineTutorial.start()` 立即开始。

## 字体、标题和图标

- 网站文字统一使用 Gochi Hand（`assets/fonts/GochiHand-Regular.ttf`，随网站一起发布），另外用 Google Fonts 引入 Nerko One 作为备用字体。字体在 `css/style.css` 顶部的 `--ui` 里设置。
- 浏览器标签页标题是 `My Design Mind`（`index.html` 里的 `<title>`）。
- 标签页图标 `assets/favicon.png` 是由根目录的 `icon.png` 裁掉多余透明边后生成的（原图保留）。换图标时：替换 `icon.png`，再重新生成 `assets/favicon.png` 和 `assets/apple-touch-icon.png`。

## 中文版 / 语言切换

- 左下角有一个语言按钮（英文界面显示"中文"，中文界面显示"EN"），点一下立即切换，包括正在进行的 Tutorial。每次打开或刷新网站都默认显示英文；切到中文后，在这一次访问里翻页都保持中文（不会记在浏览器里）。
- 所有中文文字都在 `js/i18n.js`（网站文字、提示、Tutorial 的每一句、页面问题），想改哪句直接改这个文件。英文原文仍在 `js/config.js` 和 `js/tutorial.config.js`。
- 中文使用 Google Fonts 的 ZCOOL KuaiLe（手写感），加载失败时退回系统中文字体；Gochi Hand 没有中文字符，英文和数字仍然是 Gochi Hand。
- 你的手绘文字/箭头图是英文的：中文界面会改用文字提示。如果也画了中文版，可以在 Tutorial 某一步里加 `artZh: "assets/ui/tutorial/xxx-zh.png"`。
- 浏览器标签页标题保持 `My Design Mind`。
