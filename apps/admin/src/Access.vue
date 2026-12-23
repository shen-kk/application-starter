<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  ArrowDown,
  ArrowUp,
  ShieldCheck,
  ListTree,
  Users,
  ShoppingBag,
  Table2,
  RotateCcw,
  Check,
  Info,
} from '@lucide/vue'
import { Button, Input, Checkbox, Switch, Modal } from '@kit/ui'
import { menus, defaultMenus, saveMenus, profiles, operations, type MenuEntry } from './access'
function copy() {
  return JSON.parse(JSON.stringify(menus.value)) as MenuEntry[]
}
const entries = ref(copy())
const dirty = computed(() => JSON.stringify(entries.value) !== JSON.stringify(menus.value))
const enabled = computed(() => entries.value.filter((entry) => entry.visible))
const invalid = computed(() => {
  const titles = entries.value.map((entry) => entry.title.trim())
  return titles.map((title, i) =>
    !title
      ? '请输入菜单名称'
      : titles.indexOf(title) !== i ||
          ['工作台', '菜单与权限', '偏好设置', '开发文档', '系统管理', '应用页面'].includes(title)
        ? '名称重复，请修改'
        : '',
  )
})
const role = ref('editor')
const saveError = ref(false)
const reset = ref(false)
function move(i: number, by: number) {
  const [item] = entries.value.splice(i, 1)
  entries.value.splice(i + by, 0, item)
}
function save() {
  if (invalid.value.some(Boolean)) return
  saveError.value = !saveMenus(entries.value)
  if (!saveError.value) entries.value = copy()
}
function defaults() {
  saveError.value = false
  entries.value = defaultMenus()
  reset.value = false
}
</script>
<template>
  <div class="access">
    <div class="access-heading">
      <div>
        <h1>菜单与权限</h1>
        <p role="status">{{ dirty ? '有未保存的更改' : '配置仅保存在当前浏览器' }}</p>
      </div>
      <div class="commands">
        <Button @click="reset = true"><RotateCcw :size="15" />恢复默认</Button
        ><Button type="primary" :disabled="!dirty || invalid.some(Boolean)" @click="save"
          ><Check :size="16" />保存更改</Button
        >
      </div>
    </div>
    <p v-if="saveError" class="problem" role="alert">
      保存失败，请检查浏览器存储权限后重试。草稿已保留。
    </p>
    <section>
      <h2>
        <ListTree />菜单设置
        <small>{{ enabled.length }} / {{ entries.length }} 已启用</small>
      </h2>
      <div class="menu-line labels">
        <span>菜单名称与路径</span><span>排序</span><span>启用</span>
      </div>
      <div v-for="(entry, i) in entries" :key="entry.key" class="menu-line">
        <div class="menu-info">
          <component
            class="menu-icon"
            :is="entry.key === 'users' ? Users : entry.key === 'orders' ? ShoppingBag : Table2"
          />
          <div>
            <Input
              v-model:value="entry.title"
              :maxlength="24"
              :aria-label="entry.key + ' 菜单名称'"
              :aria-invalid="!!invalid[i]"
              :aria-describedby="invalid[i] ? 'issue-' + i : undefined"
              :status="invalid[i] ? 'error' : undefined"
            />
            <code>/{{ entry.key }}</code>
            <p v-if="invalid[i]" class="problem" :id="'issue-' + i" role="alert">
              {{ invalid[i] }}
            </p>
          </div>
        </div>
        <div class="sort">
          <button :title="'上移' + entry.title" :disabled="!i" @click="move(i, -1)">
            <ArrowUp :size="16" />
          </button>
          <button
            :title="'下移' + entry.title"
            :disabled="i === entries.length - 1"
            @click="move(i, 1)"
          >
            <ArrowDown :size="16" />
          </button>
        </div>
        <Switch v-model:checked="entry.visible" :aria-label="'显示' + entry.title" />
      </div>
      <p v-if="!entries.length">暂无可配置页面。</p>
    </section>
    <section>
      <div class="section-title">
        <h2><ShieldCheck />角色权限</h2>
        <div v-if="enabled.length" class="roles">
          <button
            v-for="r in profiles.slice(1)"
            :key="r.id"
            :aria-pressed="role === r.id"
            @click="role = r.id"
          >
            {{ r.role }}
          </button>
        </div>
      </div>
      <p v-if="!enabled.length" class="empty-access">
        {{
          entries.length
            ? '暂无已启用的菜单。在上方打开菜单开关，即可分配角色权限。'
            : '添加页面后即可在这里分配权限。'
        }}
      </p>
      <p v-else class="hint">取消查看会同时清除该角色在此页面的其他权限。</p>
      <div v-for="entry in enabled" :key="entry.key" class="options">
        <b>{{ entry.title }}</b>
        <Checkbox
          v-for="op in operations"
          :key="op.key"
          :aria-label="entry.title + op.label"
          :disabled="!entry.visible || (op.key !== 'view' && !entry.grants[role].includes('view'))"
          :checked="
            entry.visible &&
            entry.grants[role].includes('view') &&
            entry.grants[role].includes(op.key)
          "
          @change="
            entry.grants[role] = entry.grants[role].includes(op.key)
              ? op.key === 'view'
                ? []
                : entry.grants[role].filter((k) => k !== op.key)
              : [...entry.grants[role], op.key]
          "
        >
          {{ op.label }}
        </Checkbox>
      </div>
      <p v-if="enabled.length" class="access-note">
        <Info :size="16" />管理员可访问所有已启用页面。正式环境需在服务端校验权限。
      </p>
    </section>
    <Modal v-model:open="reset" title="恢复默认菜单与权限" ok-text="恢复" @ok="defaults"
      >将替换当前草稿，点击保存更改后才会生效。</Modal
    >
  </div>
</template>
<style scoped>
.access {
  display: grid;
  gap: 16px;
  container-type: inline-size;
}
.access-heading,
.section-title,
h2,
.commands,
.sort,
.roles,
.access-note {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.access-heading,
.section-title {
  justify-content: space-between;
}
.commands :deep(button) {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
section {
  border: 1px solid var(--line);
  border-radius: var(--radius);
  background: var(--surface);
  box-shadow: var(--shadow);
  padding: 0 24px 8px;
  min-width: 0;
}
h1 {
  font-size: 1.45em;
  font-weight: 650;
}
h2 {
  font-size: 1.1em;
  font-weight: 600;
  min-height: 66px;
}
h2 svg {
  width: 19px;
  color: var(--primary);
}
small {
  color: var(--muted);
  background: var(--hover);
  padding: 3px 9px;
  border-radius: 6px;
  font-weight: 400;
  font-size: 12px;
  margin-left: 4px;
}
p,
code,
.labels {
  color: var(--muted);
  font-size: 13px;
}
.access-heading p {
  margin-top: 4px;
}
.menu-line,
.options {
  display: grid;
  align-items: center;
  gap: 12px;
  padding: 16px;
  border-bottom: 1px solid var(--line);
  grid-template-columns: minmax(0, 1fr) 124px 64px;
}
.menu-line:last-child,
.options:has(+ p) {
  border: 0;
}
.menu-line .ant-input {
  max-width: 320px;
}
.labels {
  padding-block: 10px;
  border: 0;
  background: var(--hover);
  border-radius: 7px;
  font-weight: 500;
}
.sort {
  gap: 4px;
}
.sort button {
  padding: 6px;
  border-radius: 6px;
  color: var(--muted);
}
.sort button:hover:enabled {
  color: var(--primary);
  background: var(--accent-bg);
}
.sort button:disabled {
  opacity: 0.3;
}
.menu-line :deep(.ant-switch) {
  justify-self: start;
}
.roles {
  padding: 4px;
  border-radius: 9px;
  background: var(--bg);
  gap: 2px;
}
.roles button {
  padding: 5px 16px;
  color: var(--muted);
  border-radius: 6px;
}
.roles button[aria-pressed='true'] {
  background: var(--surface);
  color: var(--primary);
  box-shadow: 0 1px 4px #14244618;
  font-weight: 600;
}
.hint {
  margin-bottom: 8px;
}
.options {
  grid-template-columns: minmax(120px, 1.6fr) repeat(5, minmax(70px, 1fr));
}
.options b,
code {
  overflow-wrap: anywhere;
  font-weight: 500;
}
.options:hover {
  background: var(--hover);
}
.access-note {
  background: var(--accent-bg);
  border-radius: 8px;
  padding: 12px 14px;
  margin: 8px 0 14px;
  flex-wrap: nowrap;
}
.access-note svg {
  color: var(--primary);
  flex-shrink: 0;
}
@container (max-width:640px) {
  section {
    padding-inline: 14px;
  }
  .menu-line,
  .options {
    padding-inline: 0;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 12px 4px;
  }
  .menu-line {
    grid-template-columns: minmax(0, 1fr) auto;
  }
  .menu-info,
  .options b {
    grid-column: 1/-1;
  }
  .labels {
    display: none;
  }
  .roles {
    margin-bottom: 12px;
  }
}

.menu-info {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 0;
}
.menu-info > div {
  width: min(100%, 300px);
  min-width: 0;
}
.menu-icon {
  width: 44px;
  height: 44px;
  padding: 11px;
  background: var(--accent-bg);
  border-radius: var(--radius);
  color: var(--primary);
}
.menu-info code {
  display: block;
  margin: 4px 0 0 10px;
  font-size: 12px;
}
.menu-info .ant-input {
  font-weight: 550;
  padding-inline: 9px;
}
.problem {
  color: var(--bad);
  margin-top: 4px;
}
.empty-access {
  padding: 20px;
  margin-bottom: 16px;
  background: var(--hover);
  border-radius: var(--radius);
}
.menu-line:not(.labels):hover {
  background: var(--hover);
}
.roles button:hover,
.sort button:enabled:hover {
  color: var(--primary);
}
@container (max-width:640px) {
  .menu-info > div {
    flex: 1;
  }
  .menu-info code {
    margin-left: 0;
  }
  .sort {
    margin-left: 52px;
  }
  .sort button {
    padding: 10px;
  }
  .menu-line :deep(.ant-switch) {
    margin-right: 8px;
  }
}
</style>
