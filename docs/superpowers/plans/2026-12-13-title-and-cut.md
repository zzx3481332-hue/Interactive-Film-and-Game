# 云海圣城开场与接片实现计划

> **面向 AI 代理的工作者：** 使用 executing-plans 内联执行，沿用现有隔离分支。

**目标：** 网站和安装包先到标题页；连播只在最后回主片时眨眼。

**架构：** 复用原生双播放器、云城美术、莲花与光粒。开场等待用户操作，切换关卡与恢复任务仍走原有状态机。

**技术栈：** 原生 HTML/CSS/JS、Chrome CDP、Node 和 NSIS。

**追加设计：** 标题页的声音在右上角。救援表单将 4–30 秒滑条置于模型下方，确认时锁定并展示秒数；点遮罩接回主线，等待时跳过不撤回已提交的任务。桌面窗口通过原生无边框模式切换，保留 Esc 退出。网页版保留浏览器的全屏控制。

---

- [x] 任务 1：在 test/hold-browser.py 中按可见眼睑记录首次出现时已播出的片段数量，断言 `data['blinks']==[len(expected)]`。修改 dist/hold.mjs，非末段只交叉叠化。运行 `python -X utf8 test/hold-browser.py --seams`。
- [x] 任务 4：先验证时长透传、拒绝超界、拖出面板不误跳及等待时跳过。检查双端确认与草稿、安装版窗口切换。
- [x] 任务 2：在 dist/hold.html、dist/hold.css、dist/hold.mjs 添加标题、开始和续玩入口。用 `python -X utf8 test/hold-browser.py --title` 验证初始暂停、横竖屏、声音、全屏、键盘、刷新续玩和从头开始。
- [x] 任务 3：desktop/host.mjs、desktop/setup.nsi 白名单加入云城底图。运行 `node --test`、`powershell -File desktop/build.ps1`，复用限次凭证，试装并在 Chrome 验证标题及在线成片。
