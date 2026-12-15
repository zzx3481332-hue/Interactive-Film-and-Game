# 安装版首次进入实现计划

> **面向 AI 代理的工作者：** 使用 superpowers:executing-plans 逐任务实现此计划。步骤使用复选框跟踪进度。

**目标：** 只在首次安装或升级后将片头作为默认入口，随后优先当前版本的进度。

**架构：** desktop/host.mjs 在 data-desktop 中传版本，dist/hold.mjs 保存 packageVersion 并复用现有两种入口。桌面版与网站继续共用播放逻辑。

**技术栈：** Node、Chrome CDP、NSIS、Python zipfile。

---

### 任务 1：复现与修复

- [x] 在 test/hold-browser.py 增加 --start-default。用真实旧版宿主和独立配置打开第五幕，重载后检查以下断言应先失败：

```python
assert page.inner_text('#startGame').strip()=='开始游戏'
```

- [x] 在 test/desktop-host.test.mjs 比对宿主版本与 desktop/setup.nsi 的 DisplayVersion。desktop/build-mac.py 提取相同版本，test/mac-package.py 验证打包结果。desktop/使用说明.txt 及 Mac 包说明同步。
- [x] 在 dist/hold.mjs 用以下判断决定主次入口，回车复用主入口，存档时只给安装版写版本，网页不变：

```js
const freshByDefault=installed&&resume?.packageVersion!==document.documentElement.dataset.desktop
```

- [x] 运行 node --test 和 python -X utf8 test/hold-browser.py --title，确认原有网页入口正常，提交任务 1。

### 任务 2：打包交付

- [x] 备份 1.1.7。makensis 编译 desktop/setup.nsi，运行 python -X utf8 desktop/build-mac.py artifacts/release-115 和 python -X utf8 test/mac-package.py。校验两个归档的版本、文件清单及哈希。
- [x] 从短路径静默试装新版。运行 python -X utf8 test/hold-browser.py http://127.0.0.1:19587/ --installed D:/CloudSanctuary-Pack-117/check-release118 --start-default，确认片头与续播可切换。
- [x] 在服务器检查负载和活动请求，备份切换并验证下载及设备余额；核实本机进程、备份后安装并验证。提交验证记录。

### 2026-12-15 验收记录 · 1.1.8

- 旧版 1.1.7 的第五幕旧存档会抢占默认入口，新测试先失败；新版独立试装和实际安装目录通过 Chrome CDP --start-default，包含鼠标、回车、手动旧档续播、相同版本重启及保留支线标识。使用临时浏览器配置，不修改玩家存档。
- Node 101/101。Windows 从短路径安装，退出码 0，35 个安装文件和快捷方式已核对。Mac 已校验双架构运行时、版本与共享播放器内容，未在 macOS 实机启动。
- 网页与安装版 Chrome 均通过 --title 和 --score，安装版通过 --music。绑定同一设备的 1.1.7 和 1.1.8 均读到 20 次对话和 6 次视频；额度耗尽用模拟数据验证，无付费提交。
- 服务器先备份、校验后切换；等待切换的 SSH 命令超时，未重试写入。随后独立核对现行 7 份文件、2 个安装包、旧文件备份、设备开关和范围读取。Chrome 从公开入口完整下载并匹配以下 SHA-256。
  - Windows: `b736c1a99eb5109c221090b22b15b72f36caa8f1ac8a4ac6576d37cf06739c64`
  - macOS: `bec7aab04a38b874d742a0076ab34fd0c53272092a2bf383b7c3b765be2342d4`
