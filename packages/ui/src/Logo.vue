<script setup lang="ts">
import { Icon } from '@iconify/vue/offline'
import { mark } from '@kit/design'
const icon = { width: 32, height: 32, body: '<path fill-rule="evenodd" fill="currentColor" d="' + mark + '"/>' }
</script>
<template>
  <Icon :icon="icon" width="32" height="32" style="color: var(--primary)" aria-hidden="true" />
</template>
