import { defineListPage } from '@kit/pro'
import { orderStatuses } from '@kit/data'
export default defineListPage({
  key: 'orders',
  title: '订单管理',
  entity: '订单',
  statuses: orderStatuses,
  record: {
    titleKey: 'product',
    label: '商品信息',
    thumbnails: {
      团队版年付: '/plans/team.svg',
      云存储扩容包: '/plans/cloud.svg',
      专业版月付: '/plans/pro.svg',
      个人版年付: '/plans/solo.svg',
    },
  },
  fields: [
    { key: 'name', label: '订单编号', type: 'name', min: 224 },
    { key: 'customer', searchable: true, label: '客户', min: 100 },
    { key: 'product', searchable: true, label: '产品', min: 116 },
    { key: 'amount', label: '金额', type: 'money', min: 106 },
    { key: 'status', label: '订单状态', type: 'status', min: 108 },
    { key: 'date', label: '下单时间', type: 'date', min: 155 },
  ],
})
