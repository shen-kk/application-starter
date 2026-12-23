# 平台与数据接入

## 桌面应用

桌面端仅提供系统设置。改动 `apps/desktop/src/App.vue` 添加分组，在 `preferences.ts` 维护默认值和读取逻辑。明暗外观、主色、字号、布局与说明自动保存到本机。恢复默认前会要求确认。运行 `pnpm dev:desktop-web` 可先在浏览器单独预览。启动原生应用前停止该预览服务，避免占用 1420 端口。

安装 [Tauri 2 的平台构建依赖](https://v2.tauri.app/start/prerequisites/) 后执行 `pnpm dev:desktop`。在 macOS 和 Windows 上分别运行 `pnpm build:desktop`。分发前配置各平台的标识、签名和发布流程。

## 移动端

使用支持 Vapor 的 HBuilderX 5.31 或更高版本，打开 apps/mobile 目录。根目录 pnpm install 后，Wot UI X 经 easycom 引入。配置 DCloud 应用标识和微信小程序 AppID，再运行到 Android、iOS 和微信开发者工具。

移动端只保留[系统设置](./components/mobile)，验证开关、恢复默认和重启后的偏好回显。pnpm check 只检查入口、组件文件和语法，验收仍需本机编译及真机测试。参考 [Wot UI X 快速开始](https://wot-ui.cn/x/guide/quick-use.html)。

## Mock 数据

运行 `pnpm dev:mock`，将 `VITE_API_BASE=http://localhost:3001/api` 写入 apps/admin/.env.local 并重启后台。示例接口支持 users 与 orders，GET 列表，POST 保存，DELETE 删除。服务重启后重置数据。示例无身份认证，仅供本地开发使用。

## 发布配置

官网的 PUBLIC_ADMIN_URL、PUBLIC_DOCS_URL 和后台的 VITE_DOCS_URL 默认指向本地开发服务。发布前请指向实际站点地址，并重新构建。
