# 云海圣城 · 制作资产手册

这套工具服务于六幕写实版。入口是 [资产清单](../assets/lotus.json)，不是把所有图片放进同一个提示词。使用 Node.js 22+、FFmpeg 和 FFprobe，在仓库根目录执行命令。以下命令不提交生成任务。

## 开始制作

```sh
node asset-kit.mjs export
node asset-kit.mjs verify
node asset-review.mjs inspect dist/media/lotus.mp4 artifacts/lotus-proof
```

打开 `artifacts/Lotus-Assets-1.0.1/README.md`。references 存放 11 张独立参考，shots 是按幕编排的拍摄单，rejected 是浓须反例。manifest.json 记录每项来源、文件校验值、对应幕、未找到的原件。verify 对照当前目录版本和文件内容检查变动，不是人脸识别。导出和检查均用新的输出目录，不覆盖旧版。

- 主角：用 48 秒主片第 12 帧的面容和浅胡茬。第 300、660 帧只能对照错误。成年青年始终穿同一套褪红围巾、米色卷袖、橄榄马甲。
- 持物：以青年本人的右手为准，正对镜头时通常在画面左侧。检查单灯、单芯、有无换手；不要为了纠正方向而翻转整个镜头。
- 伙伴与场景：白羽飞象、南迪、迦楼罗、湿婆雕像及神殿、石桥、云海、圣城各自独立。场景参照里出现的其他人物不能覆盖主角定妆。
- 原始设计：如找回红巾角色、飞象和灯的 5 张原件，将原文件按 `originals` 中的文件名放在同一私有目录。运行 `node asset-kit.mjs export artifacts/private-kit D:/LotusOriginals`，再运行 `node asset-kit.mjs verify artifacts/private-kit`。文件按原名和格式识别，不等于人工确认内容。原件只进指定输出目录，不自动发送或替代母片。不要将私有包放进 dist 或提交 Git。

## 改资产与接镜

1. 修改清单中的 lock、checks、aliases 和 scenes；common 为各幕共用，别名用于选入玩家点名的配角。改造型递增 version。更换主片或神像纹理必须重新核对 SHA-256 与帧号（从零起）；先检查按 24 fps 抽出的素材，不能只更新摘要。
2. [绑定逻辑](../lotus-assets.mjs)选取当前幕资产。六幕对白、普通分支、起名救援、续拍、[主线续镜](../six-relay.mjs)和[补拍](../lotus-splice.mjs)都读取主角规则。原开场不重拍。新分支的 cut.assets 记录版本、场次与资产 ID，版本进入去重键；切勿用重发旧任务验证升级。
3. 线上协议沿用首帧和尾帧。构图与运动交给真实帧，造型通过统一文字约束；没有将肖像冒充首帧，也没有向未验证的接口附加第三张图片。独立参考文件用于制作和人工核对。没有自动换脸、自动胡须识别或已绑定的 UE5 数字人。

## 制作复核开关

默认保持自动合片。要将新六幕视频改为**先看原片、再人工放行**，由管理员在服务环境设置 `LOTUS_REVIEW=manual` 后启动。已有任务沿用原规则；不自动拦截历史成片或独立的离线制作脚本。没有安排审核人时不要在公开试玩中打开此选项。玩家可以单独回看待审片，不能合入或当作下一段首帧。

在同一服务账号和同一个 FILM_DATA 下操作。下面是 PowerShell 示例，先从待审列表选取本次任务，检查页和原片都需看过再做决定：

```powershell
node asset-review.mjs list
$id = Read-Host "输入列表第一列任务 ID"
$dir = if ($env:FILM_DATA) { $env:FILM_DATA } else { "runtime/jobs" }
node asset-review.mjs inspect "$dir/$id.mp4" "artifacts/check-$id"
$hash = (Get-Content "artifacts/check-$id/proof.json" -Raw | ConvertFrom-Json).sha256
```

检查输出内 hero.jpg 和 page-*.jpg。每秒三帧，仅供定位，不能代替原片。检查人脸和胡须、遮挡前后、持灯手、衣着与接入动作。合格时才执行 `node asset-review.mjs approve $id $hash "造型、持灯手及动作连续"`；不合格改执行 `node asset-review.mjs reject $id $hash "复现时胡须消失"`。二选一，不能重复决定。文件摘要或资产版本变更时停止；通过后仍需原有接缝检测成功。退回不重拍，不影响之前合格的成片。刷新播放器同步。

## 部署与回归

服务文件除原模块外必须包含 `assets/lotus.json`、`lotus-assets.mjs`、`asset-review.mjs`。导出工具 asset-kit.mjs 可放制作机；不需要将 artifacts、原件或待审文件打入前端包。运行 `node --test`，可在装有 Chrome、Playwright 和 Pillow 的 Windows 上运行 `python test/six-browser.py --mix` 检查接力回放。
