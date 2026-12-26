# 平台与数据接入

## 桌面应用

桌面菜单提供系统设置、小象助手和关于应用。侧栏折叠状态独立保存，窄窗口首次使用图标导航，点击展开后可显示文字。改动 `apps/desktop/src/App.vue` 添加分组，在 `preferences.ts` 维护默认值和读取逻辑。明暗外观、主色、字号、布局与说明自动保存到本机。恢复默认前会要求确认。运行 `pnpm dev:desktop-web` 可先在浏览器单独预览。启动原生应用前停止该预览服务，避免占用 1420 端口。

安装 [Tauri 2 的平台构建依赖](https://v2.tauri.app/start/prerequisites/) 后执行 `pnpm dev:desktop`。在 macOS 和 Windows 上分别运行 `pnpm build:desktop`。分发前配置各平台的标识、签名和发布流程。

## 移动端

使用支持 Vapor 的 HBuilderX 5.31 或更高版本，打开 apps/mobile 目录。根目录 pnpm install 后，Wot UI X 经 easycom 引入。配置 DCloud 应用标识和微信小程序 AppID，再运行到 Android、iOS 和微信开发者工具。

移动端在[系统设置](./components/mobile) 验证开关、恢复默认和重启后的偏好回显。pnpm check 只检查入口、组件文件和语法，验收仍需本机编译及真机测试。参考 [Wot UI X 快速开始](https://wot-ui.cn/x/guide/quick-use.html)。

## Mock 数据

运行 `pnpm dev:mock`，将 `VITE_API_BASE=http://localhost:3001/api` 写入 apps/admin/.env.local 并重启后台。示例接口支持 users 与 orders，GET 列表，POST 保存，DELETE 删除。服务重启后重置数据。示例无身份认证，仅供本地开发使用。

## 发布配置

官网的 PUBLIC_ADMIN_URL、PUBLIC_DOCS_URL 和后台的 VITE_DOCS_URL 默认指向本地开发服务。发布前请指向实际站点地址，并重新构建。

## 本地微应用

默认清单为空。添加功能后桌面侧栏会自动显示应用入口，手机 App 在系统设置中显示入口。此模板仅接入经过审查、随包发布的自有代码。同源 iframe 与本地存储均不提供权限隔离，请勿接入不可信网页。

1. 在根目录 `micro-apps/manifest.json` 新增条目。例如 `{"id":"memo","name":"备忘录","version":"1.0.0","preload":true,"keepAlive":true}`。
2. 新建 `micro-apps/memo/index.html`，引用 `../sdk.js`，样式和脚本均用相对路径。目录仅放可公开发布的前端产物。
3. 内容初始化后调用 `localApp.ready()`。用 `localApp.read()` 和 `localApp.write(text)` 读写当前应用的本地字符串，处理存储不可用和空间不足。CSS 使用 `--accent`、`html[data-dark=true]` 和 rem。
4. 运行 `pnpm micro:sync`，再运行 `pnpm check` 检查清单和两端副本。桌面和 App 重新构建后生效。微信小程序需另写本地组件，在 MobileSettings 与 LocalContainer 中注册对应入口和内容。

桌面窗口保持一个已访问应用对应一个本地 iframe，收到 ready 后显示。关闭时根据 keepAlive 决定是否释放。首屏后预热首个 preload 应用。手机 App 仅保留一个 WebView，切换应用、字号或明暗模式会重新创建容器，重要状态应主动保存。预热不保证操作系统在内存紧张时始终保留实例。

本版不下载远程代码，无热更新或远程权限桥。新增功能后还需验证原生端的本地资源访问、软键盘、返回手势与离线重启。

## 桌面小象

原生桌面应用默认启用独立小象。打开「小象助手」可切换桌面、侧栏、隐藏，开关置顶和自动散步，预览气泡或将小象移回主屏幕。浏览器预览只提供侧栏模式。

- 桌面模式下关闭主窗口会保留托盘和小象。右键小象或使用托盘菜单可以恢复主窗口、切换置顶、暂停散步、隐藏小象或退出整个应用。
- 小象在小型透明窗口内渲染。按住拖动定位，松开后以新位置为起点散步。鼠标进入小象附近时它会转头，单击显示提示。小象与气泡的矩形交互区之外允许鼠标穿透。只在本机读取指针位置，不记录输入内容。
- 主题和行为偏好保存在本机。消息由主窗口传给小象窗口，内置网络离线和恢复提醒。系统启用减少动态效果时保留静态形象。
- macOS 原生透明 WebView 使用 Tauri 的 macOSPrivateApi。当前构建面向本地开发和独立分发，不适用于直接提交 Mac App Store。正式分发前需完成签名及公证。Windows 需在本机验证透明、缩放、托盘和跨屏拖动。
