# 断桥定帧实现计划

> **面向 AI 代理的工作者：** 使用 executing-plans 在现有独立工作区内执行。

**目标：** 让真实影片与三个指定交互共用一个可恢复的画面。

**架构：** 保持主播放器常驻，用覆盖层播放特效和全景。服务端以独立 film 值绑定时间和素材。

**技术栈：** Node、FFmpeg、HTMLVideoElement、Canvas、Chrome CDP。

---

### 任务 1：帧与素材

- [x] 在 test/hold.test.mjs 断言媒体 1113 帧、hold.time===849/24 和热点坐标。node --test test/hold.test.mjs 应先失败。
- [x] render/prepare-hold.mjs 复用 H264 并转 AAC、提取全景。dist/hold-story.mjs 定义章节时间与坐标。重跑测试。

### 任务 2：入口、交互、回帧

- [x] test/hold-browser.py 通过真实 Chrome CDP 验证定帧、手、灯、眼、拖动、照片和续播。
- [x] 在 dist/hold.html、hold.css、hold.mjs、hold-effects.mjs 接入布局、状态和动画；server.mjs、engine.mjs、jobs.mjs 按新影片接入故事与同帧支线。
- [x] 运行 node --test 和 python -X utf8 test/hold-browser.py；测试不提交付费请求。只提交代码，线上检查默认入口与旧版隔离。
