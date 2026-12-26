<script setup lang="ts">
import logo from '../../design/src/elephant.svg?raw'
import { computed, watchEffect, provide } from 'vue'
import ConfigProvider from 'ant-design-vue/es/config-provider'
import theme from 'ant-design-vue/es/theme'
import locale from 'ant-design-vue/es/locale/zh_CN'
import './controls.css'
import { brand } from '@kit/design'
const props = withDefaults(
  defineProps<{
    local?: boolean
    dark?: boolean
    primary?: string
    radius?: number
    fontSize?: number
  }>(),
  { primary: brand.primary, radius: 12, fontSize: 14 },
)
const accent = computed(() =>
  props.dark && props.primary === brand.primary ? '#759cff' : props.primary,
)
const icon = computed(() => {
  const color = /^#[0-9a-f]{6}$/i.test(accent.value) ? accent.value : brand.primary
  const mix = (amount: number, end = 255) =>
    '#' +
    [1, 3, 5]
      .map((i) =>
        Math.round(parseInt(color.slice(i, i + 2), 16) * (1 - amount) + end * amount)
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  const svg = logo
    .replace('#629cff', mix(0.28))
    .replace('#3264ed', color)
    .replace('#2446bc', mix(0.24, 0))
    .replace('#bfefff', mix(0.77))
    .replace('#80baff', mix(0.44))
    .replace('#193a83', mix(0.52, 0))
  return 'data:image/svg+xml,' + encodeURIComponent(svg)
})
provide('kit-logo', icon)
provide('kit-accent', accent)
watchEffect(() => {
  if (!props.local) {
    const link = document.querySelector<HTMLLinkElement>('link[rel="icon"][type="image/svg+xml"]')
    if (link) link.href = icon.value
  }
})
watchEffect(() => {
  if (props.local) return
  const root = document.documentElement
  root.dataset.mode = props.dark ? 'dark' : 'light'
  root.style.setProperty('--primary', accent.value)
  root.style.setProperty(
    '--elephant-tint',
    accent.value.toLowerCase() === '#3264ed' ? 'brightness(1)' : 'url(#kit-elephant-tint)',
  )
  root.style.setProperty('--radius', props.radius + 'px')
  root.style.setProperty('--font-size', props.fontSize + 'px')
  document.body.style.fontSize = props.fontSize + 'px'
})
</script>
<template>
  <svg v-if="!local" width="0" height="0" aria-hidden="true" style="position: absolute">
    <defs>
      <!-- Only replace saturated blue accents in the baked frames. -->
      <filter id="kit-elephant-tint" color-interpolation-filters="sRGB">
        <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -6 0 6 0 -1" result="mask" />
        <feColorMatrix
          in="SourceGraphic"
          values="1 0 0 0 -.23  1 0 0 0 -.23  1 0 0 0 -.23  0 0 0 0 1"
          result="light"
        />
        <feFlood :flood-color="accent" />
        <feBlend mode="screen" in2="light" />
        <feComposite in2="mask" operator="in" />
        <feComposite in2="SourceGraphic" operator="atop" />
      </filter>
    </defs>
  </svg>
  <ConfigProvider
    :locale="locale"
    :auto-insert-space-in-button="false"
    :theme="{
      algorithm: dark ? theme.darkAlgorithm : theme.defaultAlgorithm,
      token: {
        colorPrimary: accent,
        colorBgContainer: dark ? '#191f2c' : '#ffffff',
        colorBgElevated: dark ? '#191f2c' : '#ffffff',
        colorText: dark ? '#edf2fc' : '#1b263b',
        colorTextPlaceholder: dark ? '#909db5' : '#94a0b3',
        colorError: dark ? '#ee6573' : '#dc3746',
        borderRadius: Math.round(radius * 0.6),
        colorBorder: dark ? '#394258' : '#dce2eb',
        controlHeight: 34,
        fontSize,
      },
    }"
    ><slot
  /></ConfigProvider>
</template>
