<script setup lang="ts">
import elephant from '../../design/src/elephant.svg'
import { inject, ref } from 'vue'
const src = inject('kit-logo', ref(elephant))
</script>
<template>
  <img :src="src" width="32" height="32" alt="" aria-hidden="true" />
</template>
