import { defineListPage } from '@kit/pro'
import { userStatuses, teams, roles } from '@kit/data'
export default defineListPage({
  key: 'users',
  title: '用户管理',
  entity: '用户',
  statuses: userStatuses,
  fields: [
    { key: 'name', label: '用户信息', type: 'name', min: 220 },
    { key: 'email', label: '电子邮箱', type: 'email' },
    { key: 'role', searchable: true, label: '角色', options: roles, min: 108 },
    { key: 'department', searchable: true, label: '所属部门', options: teams, min: 118 },
    { key: 'status', label: '用户状态', type: 'status', min: 108 },
    { key: 'date', label: '最近登录', type: 'date', min: 155 },
  ],
})
