# 云海圣城 · 开放互动影游

## 断桥 · 云海救援

Node.js 22+、FFmpeg（含 libvpx-vp9）/ ffprobe。先将两包中的三个互动 MP4 和三个透明 WebM 解压至同一目录。最后两个参数依次为无人云层与男主入云的 1-1 首帧。私有素材不入库。

```powershell
node render/prepare-hold.mjs "互动影游demo节点.mp4" "解压目录" "互动影游资产" "云层.png" "入云.png"
node render/prepare-hold.mjs "互动影游demo节点.mp4" --web dist/media/cloudhold-web.mp4
node server.mjs
```

打开 [本地新片](http://127.0.0.1:19571/?film=hold)。专用端口 19572 默认进入本片，`?film=six` 保留旧版。1920×1080、24 fps。原片 2759 帧，去除占位黑帧（从 0 起算，半开区间 `[2419,2450)`、`[2503,2532)`、`[2549,2568)`）和对应音频。成片 2680 帧，约 111.67 秒。生成服务需单独配置，无法生成时可看完原片。

- 主页使用《灯火越过云海》完整原曲（私有发布文件 `dist/media/title-theme.mp3`，安装版可离线播放）。默认以 45% 音量循环，浏览器拦截时点击主页空白处或声音按钮即可开启。声音开关记住手动设置；隐藏主页时暂停，进入正片时约半秒淡出。
- 首屏使用本地 `dist/media/cloudview.jpg` 展示云海圣城，在英文原图下显示中文名「云海圣城」，正片只请求元数据。右上角可切换声音、全屏。点击「开始游戏」或按回车才进入正片。有本地进度时优先「继续游戏」，显示上次章节，可选「从头开始」。普通播放按秒、暂停和离开时保存时间；断桥、支线草稿及待回执任务保留自己的检查点。标题页不会提交生成或调用旁白。
- 左上角「主线」显示当前幕次，点击可收起或展开，浏览器记住选择。点击前五幕可定位；「云海失重」回到断桥定格，「金翼归城」在进入结局后才可回看。第五幕旁列出当前浏览器的支线和状态。点「拍支线」可先写草稿、关闭回到断桥，不自动提交。
- 右下角控制声音和全屏。点空白处或按空格暂停、继续；暂停可说话、截取原分辨率 PNG。第 2418 帧（100.75 秒）凝时，画面固定。按住莲灯 650 毫秒 →「01-莲花灯觉醒」（12 秒）；单击指尖 →「02-指尖回应」（10 秒）；拖动眼睛上的光点至少 28 像素 →「触摸眼睛」（10 秒、60 fps）。播放后回到原帧，3.2 秒内可再选。点「跳过凝时」或按空格继续坠落，保留后面的救援表单。
- 指尖、莲灯各有四段原声字幕，和旁白共用宋体。字幕按各自视频的 24 fps 半开帧区间显示，跟随媒体帧、暂停与跳转，退出清空。眼睛片无声，不加虚构对白。
- 同一片单中，新救援是已完成救援的前段。例如先拍飞毯再拍象鼻，点象鼻会按「象鼻 → 飞毯 → 金翼归城」播放，点飞毯只播飞毯及结局。已完成的旧独立片在内部接点裁掉重复的落鸟、坠落动作（这组 4 秒原片象鼻播至第 62 帧之前，飞毯从第 33 帧开始），不改原片。下一条预解码，最后只回到主线第 2489 帧一次。只保留主片自带眨眼，不额外叠黑。
- 在暂停或断桥定帧按 Enter 或点说话。点输入栏右侧的旁白模型名，选择型号（支持方向键、Enter、Esc）。默认 GPT-5.4 Mini，另有 GPT-6 Luna、GPT-6.1 Terra、GPT-6.2 Sol。使用实际模型 ID，选择保存在本浏览器。每轮最多提交 20 次，所有型号合计，刷新不重置。服务端只保存轮次计数，不记录问题正文。网络失败时，标注本地旁白。开启声音且浏览器支持中文语音时可朗读。
- 第 2472 帧（103 秒）弹出救援表单，点击表单外可跳过。输入名字或动作后在模型下方拖动时长（4–30 秒，整数，默认 4），二次确认后才发起 Seedance 2.5 视频请求。提交后跳过只离开等待页，任务继续；同轮回执按浏览器和任务号查找，未确认时不自动重发。新版救援滚动 24 小时最多 6 段，单独计数，不同片单最多同时处理 3 个救援请求，同一片单有未决回执时不抢拍，转码逐条执行。可回放本浏览器已拍的救援视频，不重复收费。
- `production/hold-refs/1.jpg` 至 `6.jpg` 仅部署于服务端，固定顺序：男主、长柄金色莲灯、巨大飞象、大鹏、无人云层、男主入云。第一条（播放时最后一条）以六张参考图、16:9、1080p 生成。后拍前插片使用图 6 为首帧、同片单上一条成片的实际首帧为尾帧，不重复落上大鹏。时长和输入只影响救援动作段，固定右手持灯、大鹏从画右飞向画左、背对镜头收尾，要求仅环境和动作音。原片私存为 `.mp4.source`，播放版转为 H.264 / yuv420p 并保留可用音轨。参考图与提示词不保证逐帧匹配，须逐片核验。
- 等待或失败时可继续看原片，播放失败可重试或直达结局。不会自动重发或取消任务。片尾可查询、回放已生成支线或重新放映。
- 播放与布局：`dist/hold.*`；时间、坐标、型号、轮次上限：`dist/hold-story.mjs`；旁白和转场：`dist/hold-effects.mjs`。生成、参考图与计数：`server.mjs`、`engine.mjs`、`jobs.mjs`。
- 运行 `node --test` 及 `python -X utf8 test/hold-browser.py --full`（Windows Google Chrome + Python Playwright，通过 CDP）。浏览器测试拦截生成与分支回执，使用实片演练衔接，不发付费视频请求；`--nodes` 检查手势、误触、字幕、回帧和横竖屏定位；`--relay` 检查前插顺序与主线回接，附加 `--pair` 使用本机私有 `artifacts/release-115/{trunk,carpet}.mp4` 作为测试片单；`--skip-hold` 检查跳过凝时、刷新续玩、重访和救援，`--slider` 覆盖时长、确认与跳过，`--frame` 模拟窗口消息，`--music` 验证主页配乐循环、静音记忆和切入主片，`--title` 检查开始页、横竖屏、声音、全屏和续玩，`--rail` 检查目录、回看及支线接回，`--pause` 检查暂停、截图和模型切换，`--recovery` 检查失败恢复、片尾与支线回放。专项模式及本机测试都拦截旁白；远程完整测试会调用真实旁白。

网页发布另需将 `cloudhold-web.mp4` 部署至服务器媒体目录。启用 [Nginx 内部媒体位置](deploy/lotus-film.conf) 并由代理向本片服务传入 `X-Lotus-Accel: 1` 后，公开播放器通过服务器校验的固定资源列表读取网页片。安装包仍用原画主片。测试时用环境变量 `FILM_WEB_CUT` 指定网页片路径，运行 `node --test` 核验总帧数及三个落点。

## macOS 1.1.5 预览版

- 下载 `download/mac`，解压后将「云海圣城.app」移入「应用程序」。适用于 Apple 芯片与 Intel，最低 macOS 13.5。通过本机浏览器显示，内置原画媒体和双架构运行时。使用同一共享额度，不需要再输入试玩码。
- 构建时沿用 Windows 媒体清单与受限凭证。将官方 `node-v24.18.0-darwin-{arm64,x64}.tar.gz` 两个文件放入同一目录。Python 3.11+ 执行 `python desktop/build-mac.py <归档目录>`，再执行 `python test/mac-package.py`。产物为 `artifacts/CloudSanctuary-Mac.zip`。公开下载验证：`--public --download --mac`。当前为未签名、未公证包，包内结构测试不代替 macOS 真机验证。

## Windows 安装版

- [使用说明](desktop/使用说明.txt)。自带媒体和 Node。默认使用 WebView2 独立窗口（127.0.0.1:19588），切换全屏时由 Windows 恢复窗口边框和位置，Esc 可退出。缺少运行时或从开始菜单选择浏览器版（--browser）时仍使用 Chrome / Edge（127.0.0.1:19586），由浏览器控制全屏退出提示。新旧入口分别保存进度和支线，旧用户可通过浏览器版沿用原记录。构建脚本验证 WebView2 NuGet 包的 SHA-256 及 DLL 签名。联网只向本片服务提交对话、视频、查询和成片读取，不允许选择其他上游或转发任意请求。
- 品牌资源：将完整透明字标放在 `dist/media/city-logo.png`，将独立的方形金色 C 徽章原稿放在 `production/city-badge.png`。构建时 `desktop/Brand.cs` 生成网页图标、七档 Windows 图标与安装向导侧图，共用原版开场全景。发布网页时同步两张 `dist/media/city-*.png`。原稿和衍生文件仅随私有版本分发。试装后可运行 `powershell -NoProfile -File test/desktop-brand.ps1 -HomeDir <安装目录>` 校验图标，标准安装可附加 `-CheckShortcuts`。
- 在已备齐私有素材的 Windows 构建机，用签名的 Node x64 24.18.0，将对应 LICENSE 放到 artifacts/node.LICENSE.txt，解压 electron-builder 的 NSIS 3.0.4.1 至 artifacts/nsis。执行 `powershell -NoProfile -File desktop/build.ps1`。打包材料和 artifacts/access.key 不入库，不单独分发。只从放映服务分发审核过的成品安装包。重新构建复用已有凭证。
- 服务端在 FILM_DATA/passes 下用构建输出的 SHA-256 摘要命名 JSON 文件，仅在首次发行时创建，初始内容为 `{"story":20,"video":6,"assets":[]}`。目录 0700，文件 0600，由单个放映服务进程同步核减。复制安装包共用总额。保留原文件，禁止重新部署覆盖；设 disabled 为 true 即可停止该包联网。上游密钥只保存在放映服务。确认提交后若上游失败也占用次数；未确认、额度被拒、重查同一任务不重复占用。
- 把已校验安装包放入 FILM_DATA。默认网页和 `download` 均需放映登录。仅在本片放映服务启用 [免码配置](deploy/lotus-film.service.d/public-hold.conf) 后，网页和安装包均可直接访问。安装凭证、旁白上限、视频额度及提交确认保持不变。两端的支线分开保存。
- 免码验收：在全新 Chrome 配置中执行 `python -X utf8 test/hold-browser.py <放映根地址/> --public --nodes`，再将 `--nodes` 换成 `--download` 校验安装包散列。两项均不读取访问码。
- `python -X utf8 test/hold-browser.py --seams` 用测试回执记录模式、闭眼帧与主线启动次数。远程加 `--assets` 可从标准输入提供两条授权成片相对路径（旧片,新片），不上传到仓库。`--download` 校验登录后下载内容；独立窗口的本地服务可通过 `http://127.0.0.1:19588/ --installed <目录> --slider` 验证，窗口切换本身由 `test/WindowCheck.cs` 测试；本机安装目录可用 `http://127.0.0.1:19586/ --installed <目录> --balance` 检查真实余量及模拟耗尽后的片尾。

## 六幕写实试玩 · 灯火归途

**[制作资产与验片手册](docs/lotus-assets.md)** · 运行 `node asset-kit.mjs export` 导出 11 项独立参考、6 幕拍摄单和走样反例。角色定妆、道具和分幕选用规则在 [assets/lotus.json](assets/lotus.json)。可选择对新支线启用人工造型复核。

基线 `51d4e81`，制作分支 `film/ue5-sanctuary`。拉取该分支后，在仓库根目录运行 `node server.mjs`，打开 [本地六幕试玩](http://127.0.0.1:19571/?film=six)。Node.js 22+，主线和本地互动无需密钥。不要双击 HTML。分支名描述工程方向，**这条写实影片走视频接口制作，并非 UE5 人物渲染**。

直接观看 [48 秒主片](dist/media/lotus.mp4) 不含按钮；进入网页才有六次凝时、道具、星火收集、回溯、自由对话与视频支线。默认静音，底部“…”可打开声音。详细见 [六幕分镜、互动规则、制作流程、部署及接口](docs/lotus.md)。

救援版修改基线：`1478cdd`。开场点底部眼睛进入第一人称，固定机位只拖动转头，点灯台或湿婆神像；再点眼睛或 Esc 返回当前帧。“行动”展开预设选项，对话图标可自由输入。第 36 秒可只写救援者的名字，点击“生成并继续”才发起计费；点击“跳过”免费继续。回看已完成的救援支线会接入第 40 秒。

## 原版入口与 UE5 工程

**[UE5.6 电影版制作分支](ue5/README.md)**：服务器计算动作与镜头，本机 RTX 渲染和编码。仓库的网页默认影片仍是上一版，当前未包含通过验收的 UE5 成片。

默认作品是**新游戏《云海圣城》**，原《越界》可通过 `?film=boundary` 单独进入。二者共用播放器基础设施、三维取景、支线归档和服务端，剧情与本机进度隔离。

**[逐幕设计、制作过程、悬停原理、接口清单及改片指南](docs/interfaces.md)**

- 观看神殿盗灯、飞象追捕与南迪降临。跨云石桥断裂，影片自动在 11.25 秒凝时。拖动画面、触碰青年或莲花灯、试着说“让飞象接住他”，也可打开取景器戴帽、切焦距、拍照。
- 主线图在互动时显示，点左上角收起。已到达的前段可以回看；断桥旁箭头可直接试播“白翼回旋”。“拍支线”可改分镜，确认消耗额度之后才提交。视频按剧情命名并挂在起点，重访同一浏览器还可以回看。
- 试演结束回到原暂停点。**继续主线**才会播放坠云与金焰救援。正式终局独立，不会覆盖试演记录。
- [主线 19.5 秒](dist/media/sanctuary.mp4)与[白翼回旋 4 秒](dist/media/whitewing.mp4)使用三维角色逐帧渲染，均为 1080p / 24 fps。场景不依赖原画推拉。人物为风格化关节动画，播放时为预渲染视频；凝时时实时绘制视差、道具和粒子，不支持绕到画面背后。直接播放不消耗生成额度。
- [角色制作、运镜和重新出片](docs/character-film.md)：在仓库根目录用 Node 24、Chrome 和 FFmpeg 运行 `node build-cloud.mjs --proof` 检查构图，再运行 `node build-cloud.mjs` 同步生成两条片与 `dist/anchors.mjs`。

## 另一部作品 · 越界

《越界》是一个可以在电影动作中暂停、说话和改写剧情的网页影游 Demo。玩家在钢厂、森林与龙城之间穿行，带走物品和记忆，尝试不同结局。

本仓库保存的是已实现的 **HTML5 视频 + Three.js + Node.js + 大语言模型** 方案，没有使用 UE5 或 Unity。人物和动作是视频，悬停时的透视网格和粒子在浏览器实时渲染。拖动可产生视差，不能绕到角色背后。

## 与 Hexwave 的关系

**《越界》独立运行，不是 Hexwave 的分支。** 仓库没有合入 Hexwave 源码或子模块，启动、改剧情和制作镜头都不需要安装它。

[Hexwave 的 GitHub 仓库](https://github.com/Jaskowicz1/hexwave) 已归档，作者将开发迁至 [Codeberg](https://codeberg.org/Jaskowicz/hexwave)。核对的是 [`e39eb11`](https://codeberg.org/Jaskowicz/hexwave/src/commit/e39eb11f760416526dce930db81052783efad6e6)：其 [CMake 工程](https://codeberg.org/Jaskowicz/hexwave/src/commit/e39eb11f760416526dce930db81052783efad6e6/CMakeLists.txt) 构建 C++ 桌面程序，[视频数据结构](https://codeberg.org/Jaskowicz/hexwave/src/commit/e39eb11f760416526dce930db81052783efad6e6/include/engine/video.h) 描述片段、下一段、选项和显示时机。

我们需要玩家直接在浏览器里停住画面、自由输入、跨场景记忆和从暂停帧续拍。现有播放器和剧情规则已负责片段跳转；叠加第二套播放器会让暂停位置和分支状态更难保持一致。若以后要让编剧用桌面工具编排分支，优先评估**离线导入**：把视频 ID 映射为本项目的镜头名、把选项映射为行动，保留本项目对道具、记忆和结局的判断。目前没有实现 Hexwave 工程导入。

## 本机快速启动

准备 Node.js 22 或更高版本。仓库内已有两部作品的影片和前端依赖，无需 npm install、模型密钥或额外下载游戏引擎。

```sh
git clone -b film/ue5-sanctuary https://github.com/zzx3481332-hue/Interactive-Film-and-Game.git
cd Interactive-Film-and-Game
node server.mjs
```

在 Chrome 打开 [本机试玩页](http://127.0.0.1:19571/)，建议横屏。无需登录即可用预制镜头和本地规则探索。不要直接双击 HTML 文件。

验证[原版越界](http://127.0.0.1:19571/?film=boundary)：等钢厂镜头悬停，点击画面 →「飞越三界」→ 飞行中再点一次 →「继续飞行」。应当看到人物停在当前姿势、粒子继续移动，恢复后从原位置接着播放。终端按 Ctrl+C 停服。

自由输入与接拍是两条不同路径。要启用在线对话，在服务端设置 `STORY_KEY` 后重启；要启用视频续拍，另设 `VIDEO_KEY` 并安装 FFmpeg。没有密钥时仍可走预设分支，但不能用本地规则验证大模型记忆。模型配置见下文。

## 修改基线

云海圣城基于原独立网页引擎版本 `e94bebd` 延伸开发；默认入口由 [app.mjs](dist/app.mjs) 分发。以下是越界基线。功能对照版本为 [`4f89feb`（网页试玩版）](https://github.com/zzx3481332-hue/Interactive-Film-and-Game/commit/4f89febf254b00ad582a1cd10772b66ae7b6f9da)。日常开发从本仓库最新的 `origin/main` 开分支，不从 Hexwave 开始，也不必回退到旧提交。以下命令在克隆目录执行，分支名可自选：

```sh
git fetch origin
git switch -c feature/forest-story origin/main
git diff --stat 4f89feb HEAD
```

这里的 `dist/` 是**直接维护的前端源码和片库**，不是构建后可删除的输出。修改时按下列边界验收：

- **改剧情或结局**：从 [world.mjs](dist/world.mjs) 的 `places`、`play()`、`sequence()` 入手，在 [剧情测试](test/world.test.mjs) 验证不同道具和回溯路径。模型可建议行动，不能跳过结局条件。
- **改镜头或悬停**：主线顺序为 `forge → leap → glide → soar`。增删镜头时同步检查 [播放衔接](dist/camera.mjs)、[接拍取帧白名单](jobs.mjs) 和 [影片清单](check-film.mjs)。保留暂停时播放时间不变、粒子仍动、恢复不重播的行为。
- **改模型或任务**：在 [engine.mjs](engine.mjs) 和 [jobs.mjs](jobs.mjs) 修改服务端适配，保留生成前确认、任务去重和未确认结果不自动重提的规则。不要把提供商密钥写进前端。

## 这套框架如何工作

| 模块 | 作用 | 对应代码 |
| --- | --- | --- |
| 播放器 | 预载下一段、暂停、恢复，衔接首尾帧 | [camera.mjs](dist/camera.mjs) |
| 时间悬停 | 取当前画面投到 Three.js 网格，叠加视差、火星、天气和提示音 | [depth.mjs](dist/depth.mjs)、[fx.mjs](dist/fx.mjs) |
| 交互和故事 | 处理光点、自由输入、物品、记忆、旅程回溯和结局 | [game.mjs](dist/game.mjs)、[world.mjs](dist/world.mjs) |
| 服务和模型 | Node.js 提供媒体分段读取、访问码校验和模型转发 | [server.mjs](server.mjs)、[engine.mjs](engine.mjs) |
| 镜头生成 | 从暂停时间取帧，提交、去重、轮询并保存生成结果 | [jobs.mjs](jobs.mjs) |
| 影片制作 | 支线提示词、高清动作接拍和成片校验 | [production.mjs](production.mjs)、[relay.mjs](relay.mjs)、[check-film.mjs](check-film.mjs) |

玩家点线索时直接走剧情规则。自由输入时，前端会把当前场景、已有物品和近期行动交给服务端，模型返回行动意图、台词、记忆、天气和分镜建议。游戏规则决定是否能进入某个结局。模型不可用时会回退到本地规则，旅程保存在当前浏览器中。

## 进入越界

- 等到陆川悬停，轻触画面或按空格。鼠标移动或手指拖动产生有限视差，Esc 或再点空白处收起操作。
- 点「飞越三界」接上三段动作。途中点一下，停住人物，再点「继续飞行」从刚才的动作恢复。
- 按 Enter 打开输入，输入“让火星倒流，记住我给纸鹤取的名字是阿七”。换到森林后问“你还记得纸鹤叫什么吗？”。旅程记录里能看到回复来源和道具。
- 试试调查吊链、去森林触摸苔石、再去龙城敲钟；没拿苔石，结局不同。也可以在龙城呼唤巨龙，再乘龙离开。打开书本图标可回到以前的任一步。
- 胶片图标打开创作面板。对话会给出分镜草稿，可自行修改，生成需要第二次确认并消耗供应商额度。视频从当前镜头取帧续拍，图片按 4K 请求（尚未验收出图）。任务完成后可进入新镜头，文字继续推进故事；地图可离开。若任务显示「结果未确认」，不要重复提交。
- 模型只在开放输入时调用；点击现有场景和回溯不调用。模型不可用时会提示并改用简单规则，不会把规则对话标成模型回答。

## 可选模型和部署

需要视频接拍或完整测试时，请将 FFmpeg 和 ffprobe 加入 PATH。在启动 Node.js 进程前设置对应环境变量即可。

| 环境变量 | 用途 |
| --- | --- |
| `STORY_KEY` | 对话和图片模型的服务端密钥 |
| `VIDEO_KEY` | 视频模型的服务端密钥 |
| `FILM_DATA` | 生成结果和任务状态目录，默认 `runtime/jobs` |
| `ACCESS` | HTTPS 部署的独立试玩码。默认本机 HTTP 模式不要设置 |
| `FILM_PUBLIC_HOLD` | 仅在 lotus-film 单元设置为 `1`，公开云海圣城当前影片和安装包。移除单元的免码配置并重启即恢复验证。不要写入多项目共享的环境文件。 |

服务端读取 STORY_KEY、VIDEO_KEY、ACCESS、FILM_DATA。生产环境 NODE_ENV=production，缺访问码拒绝启动。服务仅监听 127.0.0.1，/boundary/ 由 nginx 反向代理，Cookie 为 HttpOnly、Secure、SameSite=Strict。任何登录凭据、.env、生成回执、访问码都不能打包到 dist。

[部署示例](deploy/) 提供 systemd 服务单元和 nginx 路径配置。试玩访问码是共享的，访客共用调用额度。仓库不包含生产主机信息、凭据或运行数据。制作脚本的提交开关可能产生付费请求，日常启动无需运行它们。

## 验证

```sh
node --test
node check-film.mjs
```

前者覆盖剧情状态、接口、模型请求结构与取帧，后者核对十二段成片及越界主线首尾接缝。两条命令都不会提交付费生成。另可保持本机服务运行，在已安装 Google Chrome、Python Playwright 和 Pillow 的 Windows 环境运行 `python test/browser.py --film --sample --hd`。脚本使用 Chrome CDP。指定 HTTPS 试玩地址时需要本机的 `runtime/access.txt`；再加 `--live` 会发出两次真实对话请求。

新篇验收用 `python test/browser.py --cloud`，旧篇附加交互用 `python test/browser.py --pause --film --sample --hd --threads`。前者使用模拟叙事响应，后者以已有素材模拟个人支线。两者都拦截收费镜头生成。新篇添加 `--live-text` 会真实提交一次文字试演。

## 越界制作记录

四段主线：forge → leap → glide → soar，1080p，生成提示及接拍逻辑见 relay.mjs。旧的动作样片不会随主线发布。其余六段支线为独立生成的约四秒短片，含森林、龙城、陆川近景、纸鹤和两段结局，使用 480p 档；不是全片 1080p。production.mjs 与 engine.mjs 的 sample 保留早期分镜提示，切勿把制作命令当作日常运行命令。未使用用户参考视频的图像或声音。

人物动作和运镜是模型生成的影片，暂停态使用 Three.js 的分层网格、透视相机和实时粒子，并非 UE5 可自由环绕的骨骼场景。视频源无声，打开声音后有合成提示音。Lucide 与 Three.js 的许可文件随本地脚本保存。交互采用 Vue Bits ClickSpark 的原理、Uiverse 加载点、Reicon 文件图标、Lucide 图标及 AI Elements 单行提示词输入的原生适配。
