# 云海圣城资产实现计划

> **面向 AI 代理的工作者：** 使用 superpowers:executing-plans 在现有制作分支内联执行。

**目标：** 主角造型、镜头引用和独立验片可追溯，并产出本机可用的参考文件包。
**架构：** 服务端 JSON 目录和 ES 模块，按幕装配。FFmpeg 提帧，文件摘要核验和人工审核独立于合片。
**技术栈：** Node.js 22、FFmpeg、node:test。

---

- [x] 1. test/assets.test.mjs 先验证六幕均使用浅胡茬、特殊救援与过桥不丢角色，运行 node --test test/assets.test.mjs 确认失败。增加 assets/lotus.json 与 lotus-assets.mjs；engine.mjs、six-relay.mjs、lotus-splice.mjs 复用角色。复测并提交。
- [x] 2. 在 test/asset-kit.test.mjs 验证导出 manifest.json 的真实文件及哈希、原图缺失和改动拦截。实现 asset-kit.mjs，运行 node asset-kit.mjs export 和 node asset-kit.mjs verify，核对六张拍摄单与实体图，再提交。
- [x] 3. test/asset-review.test.mjs 检查待审不可合入、内容变更和跨版本拒绝。接入 jobs.mjs、server.mjs、continuity.mjs、dist/six-story.mjs，制作端审批后调用原有 publishTake。运行 node --test，检查真实帧与干净分支。更新 README.md 与 docs/lotus.md，验证后只同步制作分支。
