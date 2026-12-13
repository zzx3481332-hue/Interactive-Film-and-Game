# 多线归一实现计划

> **面向 AI 代理的工作者：** 使用 executing-plans 在已有隔离工作树内联执行。

**目标：** 同一幕的多条成片都有机会出现在主线，略放大截图标注的两处界面。
**架构：** 浏览器内按幕编排，原视频独立暂停，结束后只定位一次。复用支线档案，不修改服务端接口。
**技术栈：** ES modules、CSS、HTMLVideoElement、Node test、Chrome CDP。

---

- [ ] 1. 在 test/confluence.test.mjs 先断言 `assert.equal(plan.time,40)`、去重、跨幕、末幕和状态过滤；运行 `node --test test/confluence.test.mjs` 确认缺失后在 dist/six-story.mjs 实现 `joinPlan(key,jobs)`，复测。
- [ ] 2. test/six-browser.py 在 Chrome 中先测 `assert page.is_visible('[data-join=fall]')`、尺寸、三段顺序、退出与恢复、错误跳过；修改 dist/rail.mjs、dist/sanctuary.mjs、dist/six.css，复用两层视频并预读下一条。运行 `python -X utf8 test/six-browser.py --mix`。
- [ ] 3. 更新 docs/lotus.md，运行 `node --test` 和六幕回归。核对服务器原始版本并备份本次静态文件，验证线上尺寸与浏览器播放，保留当前代码分支。
