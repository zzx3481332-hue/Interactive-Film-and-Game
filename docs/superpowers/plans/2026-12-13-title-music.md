# 主页配乐实现计划

> **面向 AI 代理的工作者：** 使用 executing-plans 在现有隔离工作区执行。

**目标：** 主页以 45% 音量循环原曲，进正片用 500 毫秒淡出，保留主动静音。

**架构：** 在标题场景增加独立音轨。仅共享原播放器的声音选择，不关联剧情进度，两个服务仅开放指定曲目。

**技术栈：** HTML Audio、原生 JS、Node.js、Chrome CDP、NSIS。

---

- [x] 在 `test/desktop-host.test.mjs` 验证音频资源与分段请求，在 `test/hold-browser.py` 检查实际解码、音量、循环、交互解锁及切片。先运行 `node --test test/desktop-host.test.mjs` 和 `python -X utf8 test/hold-browser.py --music`，旧版应缺少音轨。
- [x] 在 `dist/hold.html` 加入 `#titleMusic`，在 `dist/hold.mjs` 接入 `play()`、`loop`、`volume` 渐变和 `pause()`。主动设置写入 `cloudhold.v2.muted`；自动播放拦截只临时等待主页点击。开始、继续和直接重播均不让配乐滞留。
- [x] 在 `server.mjs`、`desktop/host.mjs` 以 `audio/mpeg` 提供 `media/title-theme.mp3`；在 `.gitignore` 忽略原曲，`desktop/setup.nsi` 增加安装与卸载条目，更新 `README.md`、`desktop/使用说明.txt`。
- [x] 运行 `node --test`、Chrome 的 `--music`（另用 `--music --allow-autoplay` 验证允许自动播放的独立本地环境）、`--title`、`--pause`、`--skip-hold`，验证循环、偏好、续玩和原有交互。运行 `powershell -NoProfile -File desktop/build.ps1` 并隔离试装，核对原曲与安装版哈希，验证发布版本。
