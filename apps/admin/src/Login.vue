<script setup lang="ts">
import { t, english, switchLanguage } from './locale'
import { computed, onUnmounted, ref } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { ArrowRight, Eye, EyeOff, LockKeyhole, UserRound } from '@lucide/vue'
import Scene from './Scene.vue'
import type { MascotPose } from './mascotPose'
import { Button, Input, Logo } from '@kit/ui'
import { brand } from '@kit/design'
import { profiles, setIdentity, permitted, landing } from './access'
const account = ref('')
const route = useRoute()
const router = useRouter()
const password = ref('')
const error = ref('')
const focused = ref(false)
const revealed = ref(false)
const curious = ref(false)
const startled = ref(false)
const pose = computed<MascotPose>(() =>
  startled.value
    ? 'oops'
    : revealed.value
      ? 'peek'
      : focused.value
        ? curious.value
          ? 'peek'
          : 'hide'
        : 'idle',
)
let peekTimer: number | undefined, hideTimer: number | undefined, errorTimer: number | undefined
function clearPeek() {
  clearTimeout(peekTimer)
  clearTimeout(hideTimer)
  curious.value = false
}
function react() {
  clearPeek()
  startled.value = false
  error.value = ''
  if (!focused.value || revealed.value) return
  peekTimer = window.setTimeout(() => {
    curious.value = true
    hideTimer = window.setTimeout(() => (curious.value = false), 1050)
  }, 1800)
}
function typePassword(value: string) {
  password.value = value
  react()
}
function focusPassword() {
  focused.value = true
  react()
}
function togglePassword() {
  revealed.value = !revealed.value
  react()
}
function blur() {
  focused.value = false
  clearPeek()
}
function login() {
  const user = profiles.find((p) => p.id === account.value.trim())
  if (!user || password.value !== '123456') {
    clearPeek()
    error.value =
      !account.value.trim() || !password.value
        ? t('请输入账号和密码')
        : t('账号或密码错误，请重新输入')
    startled.value = true
    clearTimeout(errorTimer)
    errorTimer = window.setTimeout(() => (startled.value = false), 900)
    return
  }
  setIdentity(user)
  const target = route.query.redirect
  router.replace(
    typeof target === 'string' &&
      /^\/[\w-]+(?:[?#]|$)/.test(target) &&
      permitted(router.resolve(target).path)
      ? target
      : landing(),
  )
}
onUnmounted(() => {
  clearPeek()
  clearTimeout(errorTimer)
})
</script>
<template>
  <div class="login">
    <div class="login-art">
      <div class="sky" aria-hidden="true">
        <i v-for="n in 8" :key="n"></i>
      </div>
      <Scene :pose="pose" />
    </div>
    <main>
      <form @submit.prevent="login">
        <div class="context">
          <Logo />{{ brand.name === '应用模板' ? brand.adminTitle : brand.name }}
        </div>
        <button type="button" class="language" aria-label="中文 / English" @click="switchLanguage">
          {{ english ? '中文' : 'EN' }}
        </button>
        <h1>{{ t('登录工作空间') }}</h1>
        <label for="account">{{ t('账号') }}</label>
        <Input
          id="account"
          size="large"
          v-model:value="account"
          autocomplete="username"
          :placeholder="t('请输入账号')"
          @input="error = ''"
          ><template #prefix><UserRound :size="17" /></template
        ></Input>
        <label for="password">{{ t('密码') }}</label>
        <Input
          id="password"
          autocomplete="current-password"
          size="large"
          :type="revealed ? 'text' : 'password'"
          :value="password"
          :status="error ? 'error' : undefined"
          :aria-invalid="!!error"
          aria-describedby="password-tip"
          @update:value="typePassword"
          @focus="focusPassword"
          @blur="blur"
          :placeholder="t('请输入密码')"
        >
          <template #prefix><LockKeyhole :size="17" /></template>
          <template #suffix>
            <button
              class="show"
              type="button"
              :aria-label="revealed ? t('隐藏密码') : t('显示密码')"
              @mousedown.prevent
              @click="togglePassword"
            >
              <component :is="revealed ? EyeOff : Eye" :size="18" />
            </button>
          </template>
        </Input>
        <small id="password-tip" :class="{ error }" aria-live="polite">{{ error }}</small>
        <Button html-type="submit" type="primary" block
          >{{ t('登录') }}<ArrowRight :size="17"
        /></Button>
      </form>
    </main>
  </div>
</template>
<style scoped>
.language {
  position: absolute;
  top: 16px;
  right: 20px;
  color: var(--ink);
  padding: 8px;
  cursor: pointer;
  z-index: 2;
}
.login {
  display: grid;
  grid-template-columns: 52% minmax(0, 1fr);
  min-height: 100dvh;
  background: var(--surface);
}
.login-art {
  position: relative;
  overflow: hidden;
  isolation: isolate;
  display: grid;
  place-items: center;
  background:
    radial-gradient(ellipse at 52% 56%, #f6f5ffb8, transparent 59%),
    radial-gradient(ellipse at 0% 0%, #b4defe, transparent 66%),
    radial-gradient(ellipse at 95% 96%, #fddeee, transparent 60%),
    linear-gradient(160deg, #b2c1ff, #d2cbff 64%, #f3edf9);
}
:root[data-mode='dark'] .login-art {
  background:
    radial-gradient(ellipse at 50% 47%, #5262a4, transparent 67%),
    linear-gradient(165deg, #172647, #403b71);
}
:root[data-mode='dark'] .login-art::before,
:root[data-mode='dark'] .login-art::after {
  opacity: 0.08;
}
.login-art:before,
.login-art:after {
  content: '';
  position: absolute;
  pointer-events: none;
  z-index: -1;
  width: 120%;
  height: 50%;
  bottom: -24%;
  background:
    radial-gradient(ellipse 18% 47% at 28% 45%, #fff 80%, transparent 82%),
    radial-gradient(ellipse 24% 54% at 54% 64%, #fff 82%, transparent 84%),
    radial-gradient(ellipse 18% 52% at 80% 52%, #fff 86%, transparent 87%),
    radial-gradient(ellipse 16% 48% at 7% 31%, #fff 83%, transparent 85%),
    radial-gradient(ellipse 17% 44% at 99% 39%, #fff 92%, transparent 94%);
  opacity: 0.36;
  filter: blur(3px);
}
.login-art:after {
  bottom: -32%;
  transform: scaleX(-1);
  opacity: 0.64;
  filter: blur(1px);
}
.sky {
  position: absolute;
  inset: 0;
  z-index: -1;
}
.sky i {
  position: absolute;
  width: 20px;
  aspect-ratio: 1;
  background: #fff;
  clip-path: polygon(50% 0%, 64% 35%, 100% 50%, 64% 64%, 50% 100%, 36% 64%, 0% 50%, 36% 36%);
}
.sky i:nth-child(1) {
  top: 23%;
  left: 15%;
  width: 32px;
}
.sky i:nth-child(2) {
  top: 21%;
  left: 20%;
  width: 13px;
}
.sky i:nth-child(3) {
  top: 32%;
  right: 12%;
  width: 26px;
}
.sky i:nth-child(4) {
  bottom: 29%;
  right: 14%;
  width: 18px;
}
.sky i:nth-child(5) {
  top: 12%;
  right: 29%;
  width: 10px;
}
.sky i:nth-child(6) {
  bottom: 41%;
  left: 10%;
  width: 18px;
}
.sky i:nth-child(7) {
  top: 25%;
  right: 18%;
  width: 12px;
}
.sky i:nth-child(8) {
  bottom: 32%;
  left: 16%;
  width: 10px;
}
.login-art :deep(.visual) {
  position: absolute;
  width: min(98%, 76vh, 660px);
  height: auto;
  aspect-ratio: 1;
  top: 48%;
  left: 50%;
  transform: translate(-50%, -50%);
}
main {
  display: grid;
  place-items: center;
  padding: 44px 36px;
  min-width: 0;
}
form {
  width: min(396px, 100%);
  min-width: 0;
}
.context {
  display: flex;
  align-items: center;
}
.context {
  font-weight: 600;
  font-size: 15px;
  margin-bottom: 21px;
  gap: 9px;
  color: var(--primary);
}
h1 {
  font-size: 32px;
  font-weight: 690;
  letter-spacing: 0.01em;
  margin: 0 0 10px;
  line-height: 1.35;
}
label {
  font-weight: 550;
  display: block;
  margin-top: 24px;
}
form :deep(.ant-input-affix-wrapper) {
  margin-top: 8px;
  height: 46px;
  padding: 0 14px;
  font-size: 15px;
}
form :deep(.ant-input-prefix) {
  margin-right: 10px;
  color: var(--muted);
}
.show {
  display: grid;
  place-items: center;
  color: var(--muted);
  width: 32px;
  height: 36px;
  margin-right: -6px;
}
.show:hover {
  color: var(--primary);
}
small {
  display: block;
  font-size: 13px;
  margin-top: 9px;
}
.error {
  color: var(--bad);
}
form > .ant-btn {
  height: 46px;
  margin-top: 25px;
  font-size: 16px;
}
@media (max-width: 850px) {
  .login {
    grid-template-columns: 100%;
    grid-template-rows: auto 1fr;
  }
  .login-art {
    height: clamp(164px, 29svh, 275px);
  }
  .login-art :deep(.visual) {
    width: auto;
    height: 110%;
    top: 48%;
  }
  main {
    padding: 24px 22px;
    align-items: start;
  }
  .context {
    display: none;
  }
  h1 {
    font-size: 26px;
  }
  form > .ant-btn {
    margin-top: 18px;
  }
}
</style>
