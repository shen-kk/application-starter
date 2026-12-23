<script setup lang="ts">
import { computed, watchEffect } from 'vue'
import ConfigProvider from 'ant-design-vue/es/config-provider'
import theme from 'ant-design-vue/es/theme'
import locale from 'ant-design-vue/es/locale/zh_CN'
import './controls.css'
import { brand } from '@kit/design'
const props = withDefaults(
  defineProps<{ dark?: boolean; primary?: string; radius?: number; fontSize?: number }>(),
  { primary: brand.primary, radius: 12, fontSize: 14 },
)
const accent = computed(() =>
  props.dark && props.primary === brand.primary ? '#759cff' : props.primary,
)
watchEffect(() => {
  const root = document.documentElement
  root.dataset.mode = props.dark ? 'dark' : 'light'
  root.style.setProperty('--primary', accent.value)
  root.style.setProperty('--radius', props.radius + 'px')
  root.style.setProperty('--font-size', props.fontSize + 'px')
  document.body.style.fontSize = props.fontSize + 'px'
})
</script>
<template>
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
