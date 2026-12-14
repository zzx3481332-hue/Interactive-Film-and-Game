# 设备额度和主片混音实现计划

> **面向 AI 代理的工作者：** 使用 superpowers:executing-plans 逐任务实现此计划。步骤使用复选框跟踪进度。

**目标：** 新安装版独立计数，主片音画同步暂停。

**架构：** 桌面侧提供游戏专用匿名设备标识，服务端验证并隔离余额；旧协议不自动发放。主片离线混音，沿用既有播放器。

**技术栈：** Node.js、FFmpeg、Chrome CDP、NSIS、macOS app。

---

### 1. 设备账户

- [ ] 在 test/device.test.mjs 用临时目录验证两设备、重装、更新、撤销、不重复扣款以及网页限额隔离，运行 node --test test/device.test.mjs 观察失败。
- [ ] 修改 desktop/host.mjs、jobs.mjs、server.mjs 的认证和扣款。只信任包签名，不以存档号决定余额。保留旧回放；服务端控制并发。
- [ ] 校正 dist/hold.mjs 和安装说明，验证空余额、旧版兼容，运行 node --test。

### 2. 主片音轨

- [ ] 用 test/score.test.mjs 对照原片与 WAV 的分段波形和 H.264 摘要，先验证旧版未混入新音轨。
- [ ] 在 render/mix-score.mjs 对两版主片无损复制视频，双声道混音，更新 dist/hold.html 媒体版本；验证音频、帧数和各段对齐。
- [ ] 用 test/hold-browser.py --score 在 Chrome 检查播放、暂停、凝时和续播，分别检查首页、热点和支线。

### 3. 交付

- [ ] 更新 desktop/setup.nsi、desktop/build-mac.py、test/mac-package.py，校验双端包。仅备份并替换目标文件，先查在途任务。
- [ ] 本机与线上分别核对版本、媒体和余额；测试不得发起真实计费。
