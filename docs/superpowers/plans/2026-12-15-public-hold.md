# 云海圣城免码放映实现计划

> 面向执行者：在现有游戏工作树内按 executing-plans 顺序完成，下列步骤不依赖付费生成。

**目标：** 新访客不输入试玩码即可游戏和下载；不扩大其他作品、私有支线或旧凭证权限。

**架构：** server.mjs 按服务开关区分本片公开入口与其他受保护路由。复用原有计数和确认逻辑。

**技术栈：** Node.js、systemd、Chrome CDP。

- [x] 在 test/public-hold.test.mjs 覆盖入口、下载、互动和支线隔离。为 test/hold-browser.py 添加 --public，禁止自动填码。先运行 node --test test/public-hold.test.mjs 复现拦截。
- [x] 在 server.mjs 放行本片入口、资源和下载，只允许本片匿名请求。运行 node --test 验证兼容性。
- [x] 备份旧服务文件，给 lotus-film 单独开启开关。核对无活跃任务后发布，异常回退。
- [x] Chrome 用 --public --nodes 与 --public --download 验收，核对安装包散列和安装版余额。

验收结果：81 项 Node 测试通过。Chrome 全新配置免码播放并读取真实支线列表，下载文件与已发布的 1.1.4 版本 SHA-256 一致。安装版余量读取成功，无生成请求。
