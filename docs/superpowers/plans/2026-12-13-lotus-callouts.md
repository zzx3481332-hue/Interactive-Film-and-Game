# 凝时标注与预演记录实现计划

> 面向 AI 代理的工作者：使用 superpowers:executing-plans 在现有分支内联执行。

**目标：** 六幕每个凝时点可直接读到目标，旁白与记录同色易读。

**架构：** 原生按钮复用画面投影坐标，CSS 绘制引线。预演记录使用原有 dialog，不添加远端依赖。

**技术栈：** 浏览器 ES 模块、CSS、Google Chrome CDP。

---

- [x] 1. 在 test/six-browser.py 验证标签可见、点击、屏幕内布局、记录语义色及回到最新。运行 python -X utf8 test/six-browser.py --callouts，确认旧版无法通过常显检查。
- [x] 2. 修改 dist/sanctuary.mjs、dist/six.css，沿用 targets、track 和 caption，给记录补上可访问的滚动控制。复测 --callouts，检查横屏和竖屏截图，运行 node --test。dist/six-story.mjs 只校准画面落点。
- [ ] 3. 检查发布范围和文件摘要，备份并只更新六幕前端，运行 test/six-browser.py 的公网六幕和接力回归；不调用生成接口。
