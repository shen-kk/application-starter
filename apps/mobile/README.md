# uni-app x 移动端

在仓库根目录安装依赖，使用 HBuilderX 5.31+ 打开本目录。项目根目录包含 manifest.json、pages.json、main.ts 和 App.uvue。依赖 @wot-ui/x 2.5.1 通过 npm 包与 easycom 使用，保持 Vapor、样式隔离 2.0 和 TS 脚本设置。

在 manifest.json 配置你自己的 DCloud 应用标识与目标小程序 AppID。请使用本地签名配置，不要提交证书。分别运行到 Android、iOS 和微信开发者工具，检查外观切换、字号、紧凑布局、说明显示、重启回显和恢复默认。本地应用清单默认为空。原生 App 加载 hybrid/html/local 资源，微信小程序需单独注册原生组件。修改根目录 micro-apps 后执行 pnpm micro:sync。选项与默认值在 settings.ts，控件封装在 components/MobileSettings.uvue。

根目录 pnpm check 会检查组件引用与语法。原生编译和小程序运行需另行验证。参考 [DCloud Vapor 文档](https://doc.dcloud.net.cn/uni-app-x/app-vapor.html) 与 [Wot UI X 接入说明](https://wot-ui.cn/x/guide/quick-use.html)。

## 首屏加载

首页挂载时显示 components/LaunchScreen.uvue，读取本机深色偏好和 brand.ts 中的应用名与主题色。替换 static/launch.png 可更换启动图标。首屏 onReady 后用 240ms 淡出，切回前台不会重新播放。此层覆盖页面内容，系统原生启动画面和微信启动界面由各平台控制。
