import type { MascotPose } from './mascotPose'

// The sheet has eight columns. Keep the current pose when reversing a gesture.
export function createPlayer() {
  let index = 0,
    elapsed = 0,
    idle = 0,
    look = 0,
    previousX = 0.36
  return (dt: number, x: number, pose: MascotPose) => {
    elapsed += dt
    idle += dt
    look = x !== previousX ? 0.65 : Math.max(0, look - dt)
    previousX = x
    const covering = index >= 24 && index <= 39
    const waving = index >= 48 && index <= 59
    const step = waving ? 0.062 : 0.047
    if (elapsed < step) return index
    elapsed %= step
    if (pose === 'hide' || pose === 'peek') {
      const target = pose === 'hide' ? 31 : 39
      index = covering ? index + Math.sign(target - index) : 24
    } else if (covering) {
      index = index > 31 ? 40 : index === 24 ? 0 : index - 1
    } else if (index >= 40 && index < 47) index++
    else if (pose === 'happy') index = !waving ? 48 : index === 59 ? 52 : index + 1
    else if (waving) index = index === 48 ? 0 : Math.min(51, index - 1)
    else if (pose === 'oops') index = index < 60 ? 60 : Math.min(63, index + 1)
    else index = look ? 16 + Math.round((x + 1) * 3.5) : Math.floor(idle / 0.156) % 16
    return index
  }
}
