# 云海救援实现计划

> **面向 AI 代理的工作者：** 在已有工作区内按 executing-plans 顺序执行。

**目标：** 三个触摸镜头、旁白对话、不可跳过的救援支线及第一视角过渡。

**架构：** 以主片时钟为准，互动镜头独立播放。服务端确定锚点，任务与当前玩家轮次关联。

**技术栈：** Node、FFmpeg、原生媒体与 Canvas、Chrome CDP。

---

- [x] 改 test/hold.test.mjs 与 test/hold-browser.py，运行 node --test test/hold.test.mjs，验证旧实现不符合锚点、素材与对白要求。
- [x] 用 render/prepare-rescue.mjs 处理三支私有素材。在 dist/hold-story.mjs 定义时间和热点，在 jobs.mjs、engine.mjs、server.mjs 约束首尾帧、任务和回复。
- [x] 改 dist/hold.html、hold.css、hold.mjs、hold-effects.mjs，验证进入和退出、按键、刷新、生成等待、对话和黑屏。
- [x] 运行 node --test 和 python -X utf8 test/hold-browser.py。只在 Chrome 拦截付费端点模拟回执，单独记录真实触摸镜头和线上验证。
