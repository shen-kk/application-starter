<script setup lang="ts">
import { ref } from 'vue'
const active = ref(0)
function tilt(event: PointerEvent) {
  if (event.pointerType !== 'mouse') return
  const frame = event.currentTarget as HTMLElement
  const box = frame.getBoundingClientRect()
  const x = (event.clientX - box.left) / box.width
  const y = (event.clientY - box.top) / box.height
  frame.style.setProperty('--pitch', (0.5 - y) * 8 + 'deg')
  frame.style.setProperty('--turn', (x - 0.5) * 10 - 3 + 'deg')
}
function reset(event: PointerEvent) {
  const frame = event.currentTarget as HTMLElement
  frame.style.removeProperty('--pitch')
  frame.style.removeProperty('--turn')
}
const panels = [
  {
    title: '用户管理',
    label: '用户信息',
    names: ['陈思远', '林晓雨', '周子航', '许安然'],
    values: ['产品研发部', '设计中心', '市场运营部', '销售部'],
    states: ['正常', '正常', '未激活', '正常'],
  },
  {
    title: '订单管理',
    label: '订单编号',
    names: ['MO202600001', 'MO202600002', 'MO202600003', 'MO202600004'],
    values: ['¥1,299.00', '¥120.00', '¥69.00', '¥399.00'],
    states: ['已完成', '已完成', '处理中', '已完成'],
  },
]
</script>
<template>
  <div class="stage" @pointermove="tilt" @pointerleave="reset" @pointercancel="reset">
    <div class="demo">
      <div class="bar"><i></i><i></i><i></i><span>工作空间</span></div>
      <nav>
        <button
          v-for="(p, i) in panels"
          :key="p.title"
          :aria-pressed="active === i"
          :class="{ on: active === i }"
          @click="active = i"
        >
          {{ p.title }}
        </button>
      </nav>
      <div class="rows">
        <h2>{{ panels[active].title }}</h2>
        <div class="line labels">
          <span>{{ panels[active].label }}</span><span>{{ active ? '金额' : '部门' }}</span
          ><span>状态</span>
        </div>
        <div class="line" v-for="(n, i) in panels[active].names" :key="n">
          <b>{{ n }}</b><span>{{ panels[active].values[i] }}</span
          ><em :class="{ pending: i === 2 }">{{ panels[active].states[i] }}</em>
        </div>
      </div>
    </div>
  </div>
</template>
<style scoped>
.demo {
  overflow: hidden;
  background: white;
  border: 1px solid #ffffffdb;
  border-radius: 16px;
  box-shadow:
    0 22px 80px #17379128,
    0 0 0 9px #ffffff55;
  display: grid;
  grid-template-columns: 22% 1fr;

  font-size: 13px;
}
@media (min-width: 981px) and (hover: hover) and (prefers-reduced-motion: no-preference) {
  .demo {
    transform: perspective(1200px) rotateX(var(--pitch, 0deg)) rotateY(var(--turn, -7deg))
      rotateZ(2deg);
    transition: transform 0.38s ease-out;
  }
  .stage:hover .demo {
    transition-duration: 0.16s;
  }
  .demo:has(:focus-visible) {
    transform: none;
  }
}
.line:not(.labels):hover {
  background: color-mix(in srgb, var(--primary) 5%, white);
}
.bar,
nav {
  background: #f6f8fe;
}
.bar {
  grid-column: 1/-1;
  height: 43px;
  display: flex;
  align-items: center;
  gap: 6px;
  padding-left: 16px;
  color: #7d87a2;
  font-size: 12px;
  border-bottom: 1px solid #e9ecf6;
}
.bar span {
  margin-left: 12px;
}
.bar i {
  background: #cfdaec;
  width: 8px;
  height: 8px;
  border-radius: 50%;
}
nav {
  padding: 24px 8px;
}
button {
  padding: 10px 0;
  width: 100%;
  font-weight: 550;
  font-size: 13px;
  margin-bottom: 6px;
  border-radius: 7px;
  color: #58667e;
}
.on {
  color: var(--primary);
  background: color-mix(in srgb, var(--primary) 10%, white);
}
.rows {
  padding: 24px 20px 40px;
}
h2 {
  font-size: 21px;
  font-weight: 650;
  margin-bottom: 17px;
}
.line {
  display: grid;
  grid-template-columns: 40% 35% 25%;
  align-items: center;
  height: 53px;
  padding-left: 12px;
  border-bottom: 1px solid #eff2f9;
  color: #41506e;
}
.line b {
  font-weight: 500;
  color: #1e2e4e;
}
.labels {
  background: #f6f8fe;
  height: 34px;
  color: #8090a9;
}
em {
  font-size: 12px;
  font-style: normal;
  background: #e5f8f0;
  color: #168363;
  padding: 3px 7px;
  justify-self: start;
  border-radius: 5px;
}
.pending {
  background: #fff5de;
  color: #a46813;
}
@media (max-width: 620px) {
  .demo {
    transform: none;
    display: block;
  }
  nav {
    display: flex;
    padding: 4px 12px;
  }
  .bar {
    display: none;
  }
  .rows {
    padding: 15px 10px;
  }
  .line {
    font-size: 11px;
    padding-left: 4px;
  }
}
</style>
