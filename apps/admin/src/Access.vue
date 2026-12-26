<script setup lang="ts">
import { computed, ref } from 'vue'
import { ArrowDown, ArrowUp, Table2, RotateCcw, Check } from '@lucide/vue'
import { Button, Input, Checkbox, Switch, Modal } from '@kit/ui'
import { demoFor } from './catalog'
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
          [
            '工作台',
            '菜单与权限',
            '偏好设置',
            '开发文档',
            '系统管理',
            '应用页面',
            '组件演示',
          ].includes(title)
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
const emit = defineEmits(['saved'])
function save() {
  if (invalid.value.some(Boolean)) return
  saveError.value = !saveMenus(entries.value)
  if (!saveError.value) {
    entries.value = copy()
    emit('saved')
  }
}
function defaults() {
  saveError.value = false
  entries.value = defaultMenus()
  reset.value = false
}
</script>
<template>
  <div class="access">
    <div class="bar">
      <div class="role-group">
        <strong>角色权限</strong>
        <div class="roles">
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
      <span class="pending" v-if="dirty" role="status">有未保存的更改</span>
      <div class="commands">
        <Button @click="reset = true"><RotateCcw :size="15" />恢复默认</Button
        ><Button type="primary" :disabled="!dirty || invalid.some(Boolean)" @click="save"
          ><Check :size="16" />保存更改</Button
        >
      </div>
    </div>
    <p v-if="saveError" role="alert" class="problem">
      保存失败，请检查浏览器存储权限后重试。草稿已保留。
    </p>
    <div class="matrix">
      <div class="menu-line labels">
        <span>菜单名称</span><span>路径</span><span>排序</span
        ><span>启用 {{ enabled.length }} / {{ entries.length }}</span
        ><span>操作权限</span>
      </div>
      <div v-for="(entry, i) in entries" :key="entry.key" class="menu-line">
        <div class="menu-info">
          <component class="menu-icon" :is="demoFor(entry.key)?.icon ?? Table2" />
          <div>
            <Input
              v-model:value="entry.title"
              :maxlength="24"
              :aria-label="entry.key + ' 菜单名称'"
              :aria-invalid="!!invalid[i]"
              :aria-describedby="invalid[i] ? 'issue-' + i : undefined"
              :status="invalid[i] ? 'error' : undefined"
            />

            <p v-if="invalid[i]" class="problem" :id="'issue-' + i" role="alert">
              {{ invalid[i] }}
            </p>
          </div>
        </div>
        <code>/{{ entry.key }}</code>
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
        <div class="options">
          <b class="sr-only">{{ entry.title }}</b>
          <Checkbox
            v-for="op in demoFor(entry.key) ? operations.slice(0, 1) : operations"
            :key="op.key"
            :aria-label="entry.title + op.label"
            :disabled="
              !entry.visible || (op.key !== 'view' && !entry.grants[role].includes('view'))
            "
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
      </div>
      <p v-if="!entries.length">暂无可配置页面。</p>
    </div>
    <Modal v-model:open="reset" title="恢复默认菜单与权限" ok-text="恢复" @ok="defaults"
      >将替换当前草稿，点击保存更改后才会生效。</Modal
    >
  </div>
</template>
<style scoped>
.access {
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius);
  height: 100%;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  container-type: inline-size;
}
.bar,
.role-group,
.commands,
.roles,
.menu-info,
.sort,
.options {
  display: flex;
  align-items: center;
  gap: 8px;
}
.bar {
  padding: 10px 14px;
  flex-wrap: wrap;
  border-bottom: 1px solid var(--line);
}
.role-group {
  gap: 14px;
}
.roles {
  background: var(--bg);
  border-radius: 8px;
  padding: 3px;
  gap: 2px;
}
.roles button {
  padding: 4px 12px;
  font-size: 13px;
  color: var(--muted);
  border-radius: 6px;
}
.roles button:hover,
.sort button:not(:disabled):hover {
  color: var(--primary);
  background: var(--hover);
}
.roles button[aria-pressed='true'] {
  background: var(--surface);
  box-shadow: 0 1px 3px #25314914;
  color: var(--primary);
  font-weight: 600;
}
.commands {
  margin-left: auto;
}
.pending,
code {
  font-size: 13px;
  color: var(--muted);
}
code {
  overflow-wrap: anywhere;
}
.problem {
  color: var(--bad);
  font-size: 13px;
}
.matrix {
  overflow: auto;
  min-height: 0;
  flex: 1;
}
.menu-line {
  display: grid;
  grid-template-columns: minmax(192px, 1.25fr) minmax(112px, 1fr) 86px 92px minmax(150px, 2fr);
  gap: 14px;
  align-items: center;
  padding: 9px 16px;
  border-bottom: 1px solid var(--line);
}
.menu-line:not(.labels):hover {
  background: var(--hover);
}
.labels {
  position: sticky;
  top: 0;
  z-index: 2;
  background: var(--hover);
  color: var(--muted);
  font-size: 13px;
  font-weight: 550;
}
.menu-info > div {
  flex: 1;
  min-width: 0;
  max-width: 280px;
}
.menu-icon {
  color: var(--primary);
  width: 18px;
  flex: none;
}
.sort {
  gap: 2px;
}
.sort button {
  display: grid;
  place-items: center;
  width: 30px;
  height: 30px;
  border-radius: 6px;
  color: var(--muted);
}
.sort button:disabled {
  opacity: 0.32;
}
.options {
  flex-wrap: wrap;
  gap: 6px 12px;
}
.options :deep(.ant-checkbox-wrapper) {
  margin: 0;
}
.menu-line :deep(.ant-switch) {
  justify-self: start;
}
@container (max-width:750px) {
  .menu-line {
    grid-template-columns: minmax(0, 1fr) 66px 46px;
    gap: 6px;
    padding: 10px;
  }
  .labels {
    display: none;
  }
  code {
    grid-row: 2;
    grid-column: 1/-1;
    padding-left: 26px;
  }
  .options {
    grid-column: 1/-1;
    padding-left: 26px;
  }
  .bar {
    gap: 8px;
    padding: 8px 10px;
  }
  .commands {
    margin: 0;
  }
  .pending {
    display: none;
  }
}
</style>
