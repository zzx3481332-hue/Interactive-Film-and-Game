# 多线归一实现计划

> **面向 AI 代理的工作者：** 使用 executing-plans 在已有隔离工作树内联执行。

**目标：** 同一幕的多条成片都有机会出现在主线，略放大截图标注的两处界面。
**架构：** 服务端提取前段出点与下一幕首帧，在合成前校验实片接缝。六幕播放器只接受已合成片，保留单段回看和主线原始停点。

1. 用 test/confluence.test.mjs 验证来源列表完整、同幕、回归时间；实现 dist/six-story.mjs 的 joinPlan。
2. 用 test/continuity.test.mjs 和 test/seam.test.mjs 检查两个拍摄请求、续拍帧序号、跳切拒绝和去重。调整 jobs、engine、server，增加 continuity 与旧片修复工具 lotus-splice。
3. 用 test/six-browser.py --mix 在 Chrome 验证「合入主线」、尺寸、单条回看、退出恢复及错误处理。更新 docs/lotus.md，运行 node --test 和六幕回归。
4. 只提交批准的两个镜头；核对服务器基线与在途任务，备份后部署。以 --live-mix 验证线上播放器使用同一个视频文件、恢复主线，检查原服务未更换进程。
