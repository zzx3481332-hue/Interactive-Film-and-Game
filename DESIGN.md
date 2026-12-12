---
name: "越界"
description: "在动作中停住时间，画面还在呼吸。"
colors:
  gold: "#f8d595"
  ivory: "#fffcf4"
  cue-core: "#ffdfa5"
  cue-label: "#fff9e7"
  cue-glow: "#f7c869"
  ember: "#ffe2a0"
  change: "#ffe1a9"
  stage: "#12110f"
  sheet: "#171b1e"
  sheet-title: "#fffaf1"
  sheet-copy: "#dfdfda"
  sheet-note: "#d0cec6"
  field: "#0e1012"
typography:
  title:
    fontFamily: "\"Microsoft YaHei UI\", \"PingFang SC\", sans-serif"
    fontSize: "23px"
  section:
    fontFamily: "\"Microsoft YaHei UI\", \"PingFang SC\", sans-serif"
    fontSize: "16px"
  body:
    fontFamily: "\"Microsoft YaHei UI\", \"PingFang SC\", sans-serif"
    fontSize: "15px"
    lineHeight: 1.7
  note:
    fontFamily: "\"Microsoft YaHei UI\", \"PingFang SC\", sans-serif"
    fontSize: "14px"
  subtitle:
    fontFamily: "\"Microsoft YaHei UI\", \"PingFang SC\", sans-serif"
    fontSize: "clamp(14px, 1.22vw, 19px)"
    fontWeight: 400
    lineHeight: 1.65
    letterSpacing: ".04em"
  input:
    fontFamily: "\"Microsoft YaHei UI\", \"PingFang SC\", sans-serif"
    fontSize: "16px"
  label:
    fontFamily: "\"Microsoft YaHei UI\", \"PingFang SC\", sans-serif"
    fontSize: "13px"
  hint:
    fontFamily: "\"Microsoft YaHei UI\", \"PingFang SC\", sans-serif"
    fontSize: "12px"
rounded:
  field: "8px"
  action: "9px"
  sheet: "16px"
  round: "50%"
spacing:
  stack: "4px"
  icon: "6px"
  cue: "7px"
  entry: "8px"
  pair: "10px"
  field: "12px"
  row: "15px"
  compact: "22px"
  sheet: "30px"
components:
  subtitle:
    textColor: "{colors.ivory}"
    typography: "{typography.subtitle}"
  scene-cue:
    textColor: "{colors.cue-label}"
    typography: "{typography.label}"
    padding: "0 4px"
  actions:
    textColor: "{colors.ivory}"
    typography: "{typography.label}"
    padding: "0 7px"
  actions-hover:
    textColor: "{colors.gold}"
  prompt:
    textColor: "{colors.ivory}"
    typography: "{typography.input}"
    width: "min(410px, 90vw)"
  sheet:
    backgroundColor: "{colors.sheet}"
    textColor: "{colors.sheet-title}"
    rounded: "{rounded.sheet}"
    padding: "{spacing.sheet}"
    width: "min(92vw, 520px)"
  sheet-compact:
    padding: "{spacing.compact}"
  history-row:
    textColor: "{colors.sheet-title}"
    padding: "15px 0"
    width: "100%"
  history-current:
    textColor: "{colors.gold}"
  scene-description:
    backgroundColor: "{colors.field}"
    textColor: "{colors.sheet-title}"
    padding: "{spacing.field}"
    rounded: "{rounded.field}"
    width: "100%"
  dialog-action:
    rounded: "{rounded.action}"
    textColor: "{colors.sheet-title}"
    padding: "0 12px"
  dialog-confirm:
    textColor: "{colors.gold}"
    rounded: "{rounded.action}"
  close:
    rounded: "{rounded.round}"
    textColor: "{colors.sheet-title}"
---

# Design System: 越界

## Overview

**Creative North Star: "停在半空的一秒"**

人物跃到半空时，围巾还指向来路。让玩家先看懂这个动作，再决定要不要打断它。字幕贴近下沿，只有玩家唤起互动，吊链、人物和裂隙旁边才出现可选的动作。

停住的是影片里的动作。镜头仍能随指针轻移，近处火星与远处钢梁产生视差。玩家开始说话时，线索和工具都让位给一句输入；需要查记录时，深灰面板才覆盖画面。

**Key Characteristics:**

- 画面铺满视口，字幕和提示都有退场时间。
- 火星可以漂移，菱形线索留在对应的物件旁。
- 操作、输入和记录分别展开，不常驻在画面上。

## Colors

镜头决定大面积色彩。只有需要玩家辨认的光点、字和选择状态才沿用固定色。

### Primary

- 炉火金（gold）用于按钮悬停、键盘焦点、发送箭头、输入光标和记录中的当前一步。收获浅金（change）标出新物品、信任变化与结局。
- 灯芯金（cue-core）和金色余辉（cue-glow）组成可点的菱形。悬浮火星（ember）采用加色混合，不带文字或点击行为。

### Neutral

- 熄炉黑（stage）在镜头下衬底。字幕象牙白（ivory）用于对白和工具，暖白线索（cue-label）贴在物件旁。
- 冷钢灰（sheet）把需要细读的记录从亮景中分出来。暖瓷白、雾灰正文、灰白旁注依次表示标题、说明和历史台词。暗铁黑只用于分镜编辑区。

**The 一粒金光 Rule.** 金色标出能行动的位置和当前选择，不给整排工具铺金色底。

## Typography

中文字体依序取 Microsoft YaHei UI、PingFang SC、无衬线回退。片名不占用画面内的展示字号。

- **对白**：常规字重，字号随视口变化，居中均衡换行。行宽限制为 `min(92vw, 40em)`，不压成横贯屏幕的一长句。
- **操作**：场景线索、工具文字和状态变化共用 label；短提示用 hint；单行输入用 input。
- **长读内容**：弹窗标题用 title，金色分节用 section，解释用 body，历史行下方的补充台词用 note。

**The 先读台词 Rule.** 互动文字小于正常高度下的对白，物品和信任变化另起一行。

## Layout

影片、剧照和深度层共用整个视口（100dvh）。画面按覆盖方式裁切，视觉锚点略高于中心（50% 45%）。底部内容按字幕、短提示、当前操作垂直排开，间隔 4px，下沿取 4.6dvh 与设备安全区中的较大值。临时通知单独放在距顶部 8% 处。

- 宽度不超过 680px：操作行收至 `min(368px, 98vw)`，均分可用宽度并隐藏图标旁的文字；线索改成菱形在上、文字在下。弹窗减小内边距，成对操作保留文字。
- 高度不超过 540px：下沿留 6px，去掉纵向间隙，字幕改为 14px、1.35 倍行高，宽度上限 90vw。
- 独立弹窗居中，高度上限为 `min(84dvh, 800px)`。长记录在弹窗内滚动，标题右侧留出关闭按钮的位置。

## Elevation & Depth

普通播放时，底部渐暗从画面高度的 78% 才开始。字幕叠两层短黑影，菱形用局部金色光晕。弹窗用细亮边和半透明深色幕布分层，不靠浮起的卡片阴影。

暂停时从视频取当前帧，投到 100 × 64 分段的透视网格。人物、钢厂吊链和下沿前景用近似深度分离。视角随指针缓动并略有呼吸，350 个加色光点独立缓旋，深度层用 320ms 淡入或淡出。WebGL 不可用时保留平面画面。用户偏好减少动态时，深度相机回正，粒子停止旋转，CSS 动画和过渡关闭。

**The 动作停，空间动 Rule.** 保留原帧的人物姿势，用小幅视差和独立火星表现仍在流动的空间。

## Shapes

场景线索是旋转 45° 的 7px 方块，外圈细线反复扩散。工具图标是 17px 的细描边，弹窗图标为 21px。单行输入只露底线；分镜输入、成对操作、弹窗依次使用 field、action、sheet 圆角。圆形只承担局部功能，如关闭热区和未读点。

## Components

### 字幕与提示

进入新一步时，字幕从下方 4px 处移入。普通播放的台词至少显示 6.8 秒，较长台词按每字 240ms 延长；交互中和结局时保留。镜头停稳后的操作提示约 4.9 秒后消失。通知约 4.2 秒后消失。

### 线索和操作行

轻触空白画面或按空格进入互动，再次触发回到影片。拖动超过 10px 不算轻触。线索从各物件的相对坐标展开，横向锚点距边缘至少 42px；悬停或按下时放大至 1.055 倍，外圈每 2.4 秒消散一次。穿梭时用“继续飞行”替换地点入口；穿梭、生成世界、预览和结局都隐藏场景线索。

工具图标与文字间隔 6px，悬停只改变前景色。普通按钮按下缩至 95%，键盘焦点使用外移 3px 的 2px 金色轮廓。制作中或未读时，胶片旁有 5px 金点。

### 一行对话

点“说话”或按 Enter，用一条输入线替换操作行并聚焦。最多 260 字，右端是发送箭头。Esc 回到影片。等待回应时收起输入，显示带三个跳动圆点的短句。

### 记录、分镜与确认

弹窗从下方 18px 淡入。记录按时间倒序，每行先写动作，再写较小的台词；当前一步金色且不可选，其余可回溯。生成镜头使用独立的多行分镜框和并排按钮，提交前另开确认框。右上角关闭或 Esc 退出当前弹窗。

## Do's and Don'ts

### Do:

- Do 在物件旁放可辨认的动词，把视觉标记和点击区域分开。
- Do 在穿梭中保留继续飞行入口，等抵达后再给出当地线索。
- Do 让玩家能收起控件，回到完整的动作镜头。

### Don't:

- Don’t 在影片上常驻片名、顶栏、侧边圆按钮或输入框。
- Don’t 用全屏重暗角和大面积模糊修补字幕对比度。
- Don’t 把冻结帧的网格视差描述为可绕人物自由旋转的模型。
