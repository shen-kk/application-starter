# 数据源与 Mock

后台默认使用当前浏览器的演示数据。可启动 `pnpm dev:mock` 并在 `apps/admin/.env.local` 设置 `VITE_API_BASE=http://localhost:3001/api`，重启后台后测试 HTTP 请求。[打开本地 OpenAPI](http://localhost:3001/openapi.json)。

## Source 接口

|方法|返回值|职责|
|---|---|---|
|list(query, signal)|Promise&lt;Result&gt;|按条件分页，传递 AbortSignal|
|save(item)|Promise&lt;void&gt;|新增或更新，失败时抛错|
|remove(id)|Promise&lt;void&gt;|删除成功后返回，失败时抛错|

记录的 `id`、`name` 和 `status` 都是字符串，其他字段值也使用字符串。`Result` 的 `items` 为当前页，`total` 为筛选后的总数，`counts` 依次为全量总数和按状态字典排序的各项数量。

## 请求示例

```http
GET /api/orders?page=1&size=10&q=MO&status=已完成&filter[customer]=陈思远
```

页码从 1 开始，单页 1 到 100 条。按状态精确匹配，关键词在记录所有字段内搜索。`filter[字段名]` 按列匹配，各条件取交集。`POST /api/orders` 根据 id 保存，`DELETE /api/orders/{id}` 删除。

## 自定义接口

在 `apps/admin/src/api/products.ts` 中实现适配器，再在 `views/products.ts` 中导入 `source` 并传给 `defineListPage`。标准列表配置里只保留引用。下例适用于与示例接口相同的服务，服务端需提供 products 资源。

```ts
import { makeSource } from '@kit/data'

export const source = makeSource('products', ['在售', '下架'], '/api')
```

当前 Mock 只提供 users 和 orders，重启清空变更。正式服务需自行处理鉴权和后端校验。
