# 云海圣城｜UE5.6 拍摄工程与双机制作

这是拍摄源工程和动画初稿，不含已渲染的 UE5 影片、写实人头、服装或场景美术。服务器运行的是轨迹计算，非 GPU 云渲染。无 UE5 资产时不自动使用原画或旧片代替。请保留网页正在使用的两条片，直至候选片完成互动验收。

## 1. 先拿到运动数据

仓库根目录，Python 3.12，远程模式另需 Paramiko。将制作服务器的主机密钥预先核验并加入 SSH known_hosts。命令中的制作账号须有独立任务目录写权限。主机名、账号由环境变量设置；默认使用 SSH 密钥，可加 `--prompt` 交互输入密码。

```powershell
python -m unittest discover -s ue5 -p "test_*.py"
python ue5/dispatch.py $env:FILM_HOST $env:FILM_USER
python ue5/worker.py probe
python ue5/worker.py check
```

- dispatch 通过 SFTP 将纯 Python 计算和测试发至服务器 `/opt/boundary-film/ue5/jobs/<唯一编号>`，无常驻进程、无公网新端口。校验回传大小、名单、哈希、时间轴及全部曲线，在本机 `ue5/Saved` 落地 `take.json`、`performance.zip`。不发送凭据文件或参考片，不写线上 dist。
- 没有服务器时也能重建相同数据。先创建空的 ue5/Saved，再运行 `python ue5/take.py ue5/Saved/take.json` 和 `python ue5/motion.py ue5/Saved/performance.zip ue5/Saved/take.json`。
- probe 只用返回数据驱动诊断色条，验证 FFmpeg 的 h264_nvenc，读回帧数、时长规格后清理临时文件。它不启动引擎，也不代表画面达标。

## 2. 角色表演与美术

- 两套片名：sanctuary（主线 468 帧）和 whitewing（4 秒 96 帧），24 fps，从 0 编号。BVH 使用厘米、Y 向上、+Z 向前，关节依次 ZXY 旋转。动作源按原地动作制作；UE 世界位移另由 take.json 驱动（X 前，Y 右，Z 上），不要把行进位移烘焙两次。青年、飞象、白牛、神鸟各有独立骨架。面部 CSV 是六条归一化曲线，不是面捕或完整表情动画。
- 在 DCC 工具导入 BVH，按目标骨架做方向与比例校正、IK 重定向、落脚和手指修正，眼神跟随巨物；将表情曲线逐帧映射到角色面部 Rig 并精修。把最终原地动画通过 FBX 或 Sequencer 烘焙成兼容目标骨架的 AnimSequence。BVH 不是 UAsset，不能只改后缀。
- 采用第二套人物设定：黑色卷发、晒痕与短胡茬、米色卷袖衫、旧橄榄背心、赤脚、褪色红巾。准备高精度蒙皮、眼部与皮肤材质、毛发、微表情、衣物及红巾缓存。灯在 18–36 帧间由供台切换到右手约束；手握点和灯芯标记必须分开。白翼、金鸟驮背接触和碎石碰撞需在关卡里以实际网格标定。
- 主片 111 帧机位离桥面 36 cm，241–270 帧由侧面向脸前推进，焦平面约从 353 cm 到 139 cm。断桥处凝时后再展开失重。保留镜头横移的前后景遮挡，南迪踏落时尘浪从身后追来。飞象支线首尾用同一帧，灯火、头发和尘雾也要固定随机种子和时间，不得只对齐根骨。

## 3. 本机 RTX 渲染

1. 在有足够空间的本机磁盘安装 [UE5.6 和角色制作数据](https://dev.epicgames.com/documentation/en-us/metahuman/getting-started-with-metahuman-creator-in-unreal-engine)，按需启用 MetaHuman Creator。设置 `UE_EDITOR` 指向 UnrealEditor.exe。工程预留至少 10 GiB 用于帧序列，另留引擎、资产和着色器空间。可把制作工程移至外接 SSD，不建议把缓存写满系统盘。
2. 将关卡和所有依赖迁入 `/Game/Cloud/SkyBridge`。使用本地、非外部引用资产。演员位置以关卡世界坐标为准，根节点可移动、单位缩放、无父物体。创建名为 Camera 的 CineCameraActor，36 × 20.25 mm，手动对焦，禁裁剪，手动曝光，关闭自动跟踪。固定镜头分辨率 1920×1080。
3. 角色 Actor 标签为 Hero（骨骼组件 Body、Face）、Wing、Bull、Bird（各有 Mesh 组件）；每套有 head 骨，Body 另有 LampFlame socket。断桥物体命名 Stone00 到 Stone08（200 cm 方石，原点在上表面中央）。灯、骑手、天空、神殿、人群、体积雾、布料、光照和特效由美术关卡提供。摄像机和坐骑行进通道留空。
4. 在 `/Game/Cloud/Motion/` 准备两套动画：每个片名分别接 `_Body`、`_Face`、`_Wing`、`_Bull`、`_Bird`。本工程不公开分发这些二进制资产。关闭其他 UE 会话，在全新空队列下运行 `python ue5/worker.py render`。程序校验后启动本机编辑器，以 [Sequencer](https://dev.epicgames.com/documentation/en-us/unreal-engine/python-scripting-in-sequencer-in-unreal-engine) 创建相机、焦距、焦点、角色及石块轨道，按骨骼投影计算热点，再通过 Movie Render Queue 出 PNG 和收据。未收到成功收据不会发布。

## 4. 候选片和网页验收

`ue5/Saved/Takes/<编号>/candidate` 对应网页 dist 的增量。编码前检查帧连续、烘焙轨迹哈希及支线前后两帧差异。通过后用主片第 270 帧作为支线封口，NVENC 编码并检查帧数、帧率、分辨率和编码。候选目录包含两条 MP4、anchors.mjs 和带新缓存标识的 sanctuary.mjs。

仅在一次性验收副本合入增量。运行 `node check-film.mjs`，打开 `node server.mjs`，将环境变量 CLOUD_FILM_VERSION 设为 ue-加编号后运行 `python -X utf8 test/browser.py --cloud`。真实文字接口用 `--live-text`。复核灯与头部位置、连续回溯、支线返回、继续到结局，并看片检查写实程度、接触、眼神、动作、光照和运镜。未通过不切换现网。
