# MobileSettings 系统设置

移动端只保留 `pages/index/index.uvue`。页面管理本机读写与恢复确认，`components/MobileSettings.uvue` 用 Wot UI X 渲染开关。运行方式见[平台接入](../platforms)。

## 接入

```vue
<MobileSettings v-model:settings="settings" :failed="failed" @reset="reset" />
```

| 名称 | 作用 |
| --- | --- |
| `settings` | 包含 dark、large、compact、hints 四个布尔值，分别控制深色、字号、紧凑间距和说明 |
| `update:settings` | 用户操作时返回一份完整的新设置，父级负责持久化 |
| `failed` | 存储写入失败时显示提示，当前界面的修改仍生效 |
| `reset` | 请求恢复默认，父级通过 uni.showModal 确认后赋值 |

## 扩展偏好

在 `apps/mobile/settings.ts` 的 `defaults` 增加布尔键，在 `options` 中配置同名 key、标题 label 与说明 hint。组件根据选项生成开关。将对应值绑定到需要改变的界面属性，保持平台逻辑集中在页面中。

例如增加「显示版本号」，可在 defaults 增加 `showVersion: true`，在 options 中加入 `{ key: 'showVersion', label: '显示版本号', hint: '在页底显示应用版本' }`，再用 `v-if="settings.showVersion"` 控制版本文字。旧存储缺少的新字段会采用默认值。

## 存储和检查

`decodeSettings` 忽略未知字段和类型错误的值。恢复只更新 `kit.mobile.preferences.v1`。请分别在 Android、iOS 和微信小程序检查启动回显、切换开关、重启保留、取消恢复和确认恢复。
