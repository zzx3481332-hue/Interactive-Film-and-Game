# 云海圣城｜镜头、交互与工程说明

《云海圣城》是一部关于“我能不能在这一秒救下他”的互动影游短样。它和《越界》共用网页放映及存储服务，各有独立故事、指令、支线档案和本机进度。没有把两部作品的剧情或角色记忆混在一起。

## 放映顺序

单条主片 [sanctuary.mp4](../dist/media/sanctuary.mp4)，1920×1080、24 fps。分镜时码按秒，左闭右开。分段、命名与收尾规则见 [cloud-story.mjs](../dist/cloud-story.mjs)，人物运动与摄影机见[逐帧制作说明](character-film.md)。时间不包含玩家停留、阅读和预演。

| 时间 | 章节与镜头 | 画面上的互动和下一步 |
| --- | --- | --- |
| 0–3.50 | 神殿盗灯。沿供台横移，青年伸手、握灯，转头后绕开供台。 | 点灯收集，转动立体灯盏；点青年、神殿试演。新分镜以号角与圣城追捕作结。 |
| 3.50–6.25 | 飞象追捕。镜头横穿跑动中轴，拉开白翼、石柱与桥面。 | 触碰飞象、青年、石桥；把观众的行动引向南迪现身。 |
| 6.25–8.50 | 南迪降临。仰望白牛和湿婆，机位随步伐升高，闪光接侧面跟拍。 | 点南迪、断桥、青年，尝试改变冲击的后果。 |
| 8.50–11.50 | 断桥凝时。镜头从急速后撤逐渐减速，**11.25 秒**青年的红巾、灯和碎石同时停住。 | 触碰青年、莲花灯、断桥、飞象；可以取景、语音或文字干预、拍摄视频支线。这里是唯一的强制停点。 |
| 11.50–14.00 | 坠入云海。从腾空的侧面绕向上方，青年失重翻身，金翼从云中接近。 | 按继续主线才进入。允许暂停看青年、云海或取景，不再发起救援预演。 |
| 14.00–19.50 | 金焰迦楼罗。云层明场接火羽，拉远至双翼铺满画面。 | 触碰神鸟、查看灯和取景。片尾只提供记录与主动重放；不会循环触发救援。 |
| 支线 4 秒 | [白翼回旋](../dist/media/whitewing.mp4)。飞象从下方托住青年，镜头拉开，露出圣城与断桥。 | 用左侧箭头回看；也可在断桥触碰飞象试演。退回原点，不会用飞象改写正式结局。 |

### 从视觉设定到可播放样片

1. 先拆出服装、道具与空间锚点：卷发青年、米色衫、红巾、赤脚，赤金莲花油灯，白羽飞象与云上石桥。资料片只作景别、转头、前景遮挡和尺度变化参考，没有剪入主片。
2. [旧概念画](../art/cloud/README.md)只留作设定档案。现行版在 [render](../render) 下建角色、坐骑、布光与动作，用 [build-cloud.mjs](../build-cloud.mjs) 渲染 564 帧。主角的关节和衣料独立运动。摄像机同步导出每帧的投影坐标，播放器无需现场重算整套角色。
3. 用一条主片而不是六个播放器，避免换场时重建视频元素。把每幕时间、取景热点和可回看的章节分开配置。字幕中青绿色为角色、浅蓝为地点、金色为道具；拍摄页展示本幕的收尾约束，收费操作必须二次确认。
4. 先验证本地规则、入口、支线索引，再在真实 Chrome 中播放。用一次取景、连续两种试演、一次支线视频和一次跨幕回溯检查复位。检查的重点是原视频地址和播放时刻、状态是否保留、结局是否只进一次，不以接口成功代替画面验收。

## 悬停、预演与回溯

- **悬停不是换一条循环视频。** [sanctuary.mjs](../dist/sanctuary.mjs) 的 `clock()` 监听帧时钟和播放进度。首次越过 `holdAt`，主片先暂停，再精确定位到 11.25，等待 `seeked` 后才取帧。`finale` 负责越过同一检查点且不二次进入。普通暂停直接保留原播放位置。
- **景深与操控。** [depth.mjs](../dist/depth.mjs) 在 Three.js 中将原帧交给 100 × 64 的透视网格。网格按近景、人物区域和背景估算深度，拖动调整虚拟相机位置与视窗偏移，释放指针后保留构图。主观视角和特写改变焦距。它能在已有图像内做有限的 2.5D 视差，不提供原片之外的背面几何。WebGL 不可用时保留视频与剧情操作。
- **拾取与特写。** [artifact.mjs](../dist/artifact.mjs) 旋转剖面生成灯座，参数曲面组成两层二十片莲瓣，环、宝石、火焰、点光、方向光与环境光在独立画布实时渲染。拖动可绕轴检查。收集记录只解锁图鉴，不能代替主线行动。[hat.mjs](../dist/hat.mjs) 的帽子也由三维几何构成；点头顶放置，拖帽檐移动，拖背景改构图。鼠标射线映射到网格 UV，所以切焦距不丢帽子。重新放映时不把道具烙进影片。
- **取景。** [viewfinder.mjs](../dist/viewfinder.mjs) 的快门在渲染后同步复制画布，合成天气、道具和火星，生成当前视口像素的 PNG，无控件。取景中心投射到画面后按最近的标定目标触发本地试演，不传照片做视觉识别。浏览器支持语音识别时话筒可填入草稿，玩家确认发送再预演；识别依赖浏览器环境。
- **粒子。** [fx.mjs](../dist/fx.mjs) 的 `resize/tick` 维护 #air 的 140 个粒子，`flow` 控制逆流和风暴，`weather` 控制雨雪和色调。#depth 内另有 350 个加色光点。影片停住后渲染时钟仍走；用户自行设置减弱动画时尊重该偏好。
- **两种回溯。** 视频试演单独挂在 #trialFilm，原片不卸载。准备好再淡入；返回时保留最后一帧，底下重建原来的网格和镜头，520ms 淡出。跨幕回看 `jump()` 也等目标帧就绪。预演不推进主片；主动回看已到过的章节会改变游标。正式结局中禁止重入救援。
- **分支记忆。** 当前对话、每幕分镜草稿、试演日志、镜头列表、道具、焦距、帽檐大小、折叠状态均在本浏览器。试演单次独立，上一次结果不改变下一次。视频档案还以本机随机标识在服务器分开留存。刷新后可找回档案；不是账号同步，清除站点数据或换浏览器无法自动找回。未提交的分镜不上传。历史版本未标记来源的镜头不猜测章节。

## 接口表与修改位置

入口 [app.mjs](../dist/app.mjs) 默认载入新篇，`?film=boundary` 载入《越界》。服务只监听本机 19571，公网反向代理剥掉 `/boundary/`，下表路径相对站点根目录。服务端路由都在 [server.mjs](../server.mjs) 的 `createService()`。POST 使用同源 JSON，登录后由浏览器带会话 Cookie；不要把访问码、私钥或个人档案标识放入 URL。

| 请求 | 输入 / 输出 | 谁调用、如何修改 |
| --- | --- | --- |
| GET /、login.js、login.css | 未登录是访问页；登录后 / 为游戏入口 | [gate.html](../dist/gate.html)、[login.js](../dist/login.js)、[index.html](../dist/index.html)。静态文件支持 HEAD。 |
| POST api/login | `{code}` → `{ok:true}` 及 HttpOnly 会话 | 仅启用共享访问码的部署需要。拒绝 403，过频 429。 |
| GET api/info | `story, video, sampleImage, sampleVideo` 四个开关 | 前端据此判断服务配置，不证明能实际出片。不会返回供应商密钥或型号。 |
| GET media/文件名.mp4 | 普通 200 或单字节段 206，超界 416 | `sendFile()` 从 dist/media 读。代码、CSS、图标为同源静态资源。换文件名同时更新取帧白名单。 |
| POST api/story | `{state:{film:"sanctuary",target:"飞象"},text:"请用白翼接住他"}` → `{line,visual,effect}` | [sanctuary.mjs](../dist/sanctuary.mjs) 的 prompt.onsubmit → [engine.mjs](../engine.mjs) 的 cloudDirector。文字最多 260 字，失败则按 trial() 本地预演，不伪造在线回复。 |
| POST api/render | `{kind:"video",state,prompt,frame:{src:"media/sanctuary.mp4",time:11.25},confirm:true,reel}` → 202 | 仅二次确认才提交。分镜最多 500 字，服务端根据实际秒数取 cueAt()，再用 cloudPrompt() 拼接人物、世界、玩家行动和收尾约束。返回 id、kind、status、可用时的 asset，以及分支的 from、to、title、label、frame、cue、at。收尾是生成引导，不是对成片逐帧的保证。 |
| POST api/branches | `{reel}` → `{branches:[...]}` | 浏览器随机生成 32 位小写十六进制标识。服务端按其摘要分目录，按任务 ID 去重；返回该档案的全部视频，不截取最后 24 条。它不是独立用户认证。 |
| GET api/job/:id | `{id,kind,status,asset?}` | 查单项任务，不返回上游回执。状态 pending、ready、failed、uncertain；后两种不自动补发。 |
| GET art/:id.mp4 或图片 | 已完成的本机文件；允许 mp4/jpg/png/webp 和 sample | [jobs.mjs](../jobs.mjs) 的 finish/materialize 将供应商结果保存到 FILM_DATA，前端不直连上游。 |

缺会话 401，非法状态或未确认 400，正文过长 413，未配置 503，限流、同类任务在途或到达日限额 429，上游错误 502。202 仅表示任务已登记。视频以 **原片帧** 接拍，不含临时帽子、界面或视角，按提示词和取帧点去重。共享访问码并不等于独立账户。

## 动手改第一段、热点和支线

- **云海圣城**：[sanctuary.mjs](../dist/sanctuary.mjs) 底部的 `film.src` 接第一段。换分镜先改 [stage.mjs](../render/stage.mjs) 的 director 和 [actor.mjs](../render/actor.mjs) 的 act，再改章节时码、stamps、holdAt 和验收值。角色和灯的逐帧坐标保存在 [anchors.mjs](../dist/anchors.mjs)，由 [locate()](../dist/cloud-targets.mjs) 绑定；静态地点与缺省目标写在 `sets`，每项是 `[键,名称,画面横向比例,画面纵向比例]`。由 targets() 建按钮，track() 逐帧投影，touch() 选预演，collect() 开图鉴。主线按钮由 [rail.mjs](../dist/rail.mjs) 传给 jump()；右侧箭头交给 review() → playTrial() → restore()。预制支线和个人视频采用同一种回放方式。
- **越界**：[world.mjs](../dist/world.mjs) 的 start().shot 是 forge，初次进入由 [game.mjs](../dist/game.mjs) 的 display() → sequence(state) → [camera.mjs](../dist/camera.mjs) 的 playCuts/roll，实际请求 media/forge.mp4。有存档时先读最后一步。替换开场时同步核对 places.forge.base、主线拼接、jobs.mjs 的 sourceFile、check-film.mjs 和剧情测试。不要只改 sequence 的 opening 参数，它不是默认入口。
- “检查吊链”由 places.forge.points 中的 chain 生成，move({key}) → play() 取得铜哨，同一镜头不重播。“穿入林隙”通过 leap 接 forest，“穿过树洞”通过 glide 接 city，“飞越三界”依次 leap → glide → soar → city。纸鹤是 game.mjs 内的 paper 特例。bell 按物品选 answer / face，ride 需要信任并经 soar 接 ride。普通热点只从服务器取片，不经过导演。
- 旧篇自由对话同样走 api/story，传 place、items、history、memories、motion 等，返回 intent、line、memory、visual、flow、stunt、camera、trust、prop、weather。剧情规则拥有最终判断权。旧篇支持 api/render 的 image 选项，不要求视频帧。老篇的 [threads.mjs](../dist/threads.mjs) 负责从正在播放的帧推断起点；“只回看”不推进剧情，“接入主线”才会衔接下一段并留下旅程摘要。新篇没有该自动跳段逻辑。
- 输入、视角和按钮分别见 [index.html](../dist/index.html)、[style.css](../dist/style.css) 和两篇的控制器。参考 [Vue Bits Dock](https://vue-bits.dev/components/dock) 的邻近放大与点击火星、[Uiverse](https://uiverse.io/radio-buttons) 的分段切换、[Reicon](https://reicon.dev/file-icons) 的影片图标、[Lucide](https://lucide.dev/icons/camera) 的线性图标及 [AI Elements](https://ui.shadcn.com/docs/ai-elements) 的提示输入模式，以原生 DOM 实现，未引入一整套组件运行时。
