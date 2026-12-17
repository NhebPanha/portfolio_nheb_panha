import { onBeforeUnmount, onMounted, readonly, ref, toValue, watch, type MaybeRefOrGetter, type Ref } from 'vue'
import { approach, coverRadius, isTap, SETTLE_PX, spotlightRadius, type Press } from '#shared/spotlight'

/**
 * `static`: the effect is off and the image shows clear. This is the fallback: before mount
 * (server render), with reduced motion, and in browsers without CSS masks.
 * `interactive`: the spotlight follows the pointer.
 */
export type SpotlightMode = 'static' | 'interactive'

export interface CursorSpotlightOptions {
  /** Fixed radius in px, kept within 100–150. Default: 36% of the element's width, in that range. */
  radius?: MaybeRefOrGetter<number | undefined>
  /** While false the spotlight ignores the pointer, e.g. until an entrance animation has run. Default true. */
  enabled?: MaybeRefOrGetter<boolean>
  /** A tap or click on the element clears the whole image, and the next one blurs it again. Default true. */
  tapToggles?: boolean
}

// Easing rates (per second, see `approach`): the position trails the pointer a little so it
// glides, and the radius grows and shrinks more slowly than the spot moves.
const POSITION_RATE = 16
const GROW_RATE = 10
const SHRINK_RATE = 8
const REVEAL_RATE = 4.5

/** Taps on these never toggle the reveal: they are the element's own controls. */
const CONTROLS = 'button, a, input, select, textarea, [data-spotlight-ignore]'

/**
 * Cursor spotlight for a CSS radial-gradient mask. Writes three custom properties on `target`,
 * in px within its padding box, and eases them on every animation frame:
 *
 *   --spot-x, --spot-y   centre of the spotlight
 *   --spot-r             radius: 0 while idle, 100–150 while following, past the corners when revealed
 *
 * Mouse and pen: the spotlight follows the cursor while it is over the element.
 * Touch: it follows the finger while it is down. Pair this with `touch-action: pan-y pinch-zoom`,
 * so a vertical swipe still scrolls the page; the browser then cancels the pointer and the
 * spotlight fades. A tap or click clears the whole image from that point (`tapToggles`).
 *
 * The values are written straight to the element's style, not through Vue state, so following
 * the cursor never re-renders the component. The loop runs only while something is moving or a
 * pointer is being followed. `target` must be in the DOM when the component mounts.
 */
export function useCursorSpotlight(target: Ref<HTMLElement | null>, options: CursorSpotlightOptions = {}) {
  const mode = ref<SpotlightMode>('static')
  /** The whole image was asked to show clear (the spotlight grows past the corners). */
  const revealed = ref(false)
  /** ...and that has finished: the mask can be dropped altogether. */
  const settled = ref(false)

  const isEnabled = () => toValue(options.enabled) ?? true
  const tapToggles = options.tapToggles ?? true

  // Current and target values, in px within the element's padding box.
  let x = 0
  let y = 0
  let r = 0
  let tx = 0
  let ty = 0
  let tr = 0
  let w = 0
  let h = 0
  let left = 0
  let top = 0
  // Latest pointer position on screen, and whether the spotlight should follow it.
  let clientX = 0
  let clientY = 0
  let following = false
  let jump = false // place the spot under the pointer instead of sliding it there
  let press: (Press & { id: number }) | null = null
  let raf = 0
  let last = 0
  const written = { x: NaN, y: NaN, r: NaN }

  /** Reads the element's box. Done at the start of a frame, before any style write, so it never forces a layout. */
  const measure = (el: HTMLElement) => {
    const rect = el.getBoundingClientRect()
    left = rect.left + el.clientLeft
    top = rect.top + el.clientTop
    w = el.clientWidth
    h = el.clientHeight
  }

  const write = (el: HTMLElement) => {
    // A tenth of a pixel is finer than anything visible and skips writes when nothing moved.
    const vx = Math.round(x * 10) / 10
    const vy = Math.round(y * 10) / 10
    const vr = Math.round(r * 10) / 10
    if (vx !== written.x) el.style.setProperty('--spot-x', `${(written.x = vx)}px`)
    if (vy !== written.y) el.style.setProperty('--spot-y', `${(written.y = vy)}px`)
    if (vr !== written.r) el.style.setProperty('--spot-r', `${(written.r = vr)}px`)
  }

  const tick = (now: number) => {
    raf = 0
    const el = target.value
    if (!el || mode.value !== 'interactive') return
    const dt = Math.min(0.064, Math.max(0, (now - last) / 1000))
    last = now
    measure(el)

    const tracking = following && isEnabled() && !revealed.value
    if (revealed.value) {
      tr = coverRadius(tx, ty, w, h)
    } else if (tracking) {
      // Recomputed every frame, so the spot stays under a still cursor while the element floats or the page scrolls.
      tx = clientX - left
      ty = clientY - top
      tr = spotlightRadius(w, toValue(options.radius))
    } else {
      tr = 0
    }
    if (jump && tracking) {
      x = tx
      y = ty
      jump = false
    }

    const rate = revealed.value ? REVEAL_RATE : tr > r ? GROW_RATE : SHRINK_RATE
    x = approach(x, tx, POSITION_RATE, dt)
    y = approach(y, ty, POSITION_RATE, dt)
    r = approach(r, tr, rate, dt)
    const done = Math.abs(x - tx) < SETTLE_PX && Math.abs(y - ty) < SETTLE_PX && Math.abs(r - tr) < SETTLE_PX
    if (done) {
      x = tx
      y = ty
      r = tr
    }
    write(el)

    if (done && revealed.value) settled.value = true
    if (!done || tracking) raf = requestAnimationFrame(tick)
  }

  const start = () => {
    if (raf || mode.value !== 'interactive' || !target.value) return
    last = performance.now()
    raf = requestAnimationFrame(tick)
  }

  const stop = () => {
    cancelAnimationFrame(raf)
    raf = 0
  }

  /** Clears the whole image, growing the spotlight from `at` (element px), or from where it is. */
  const reveal = (at?: { x: number; y: number }) => {
    const el = target.value
    if (!el || mode.value !== 'interactive' || revealed.value) return
    measure(el)
    if (at) {
      tx = at.x
      ty = at.y
    } else if (r < 1) {
      tx = w / 2
      ty = h / 2
    } else {
      tx = x
      ty = y
    }
    // Nothing visible yet: bloom from the point instead of sliding there.
    if (r < 1) {
      x = tx
      y = ty
    }
    revealed.value = true
    settled.value = false
    start()
  }

  /** Blurs the image again: the spotlight shrinks back from the edges. */
  const conceal = () => {
    const el = target.value
    if (!revealed.value) return
    revealed.value = false
    if (el) {
      // The element may have grown since the reveal finished: start from a radius that still covers it.
      measure(el)
      r = Math.max(r, coverRadius(x, y, w, h))
      write(el)
    }
    settled.value = false
    jump = false
    start()
  }

  const toggle = (at?: { x: number; y: number }) => (revealed.value ? conceal() : reveal(at))

  // ---- Pointer ----
  const follow = (e: PointerEvent) => {
    clientX = e.clientX
    clientY = e.clientY
    if (!following) {
      following = true
      jump = r < 1
    }
    start()
  }

  const unfollow = () => {
    following = false
    start()
  }

  const onEnter = (e: PointerEvent) => {
    if (e.pointerType !== 'touch') follow(e)
  }

  const onMove = (e: PointerEvent) => {
    // Touch follows only while the finger is down.
    if (e.pointerType === 'touch' && !press) return
    if (following) {
      clientX = e.clientX
      clientY = e.clientY
    } else {
      // The element appeared under a resting cursor, so no pointerenter came.
      follow(e)
    }
  }

  const onLeave = (e: PointerEvent) => {
    if (e.pointerType !== 'touch') unfollow()
  }

  const onDown = (e: PointerEvent) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    press = { x: e.clientX, y: e.clientY, t: e.timeStamp, id: e.pointerId }
    if (e.pointerType === 'touch') follow(e)
  }

  const onUp = (e: PointerEvent) => {
    const began = press
    press = null
    if (e.pointerType === 'touch') unfollow()
    if (!tapToggles || !began || began.id !== e.pointerId || !isEnabled()) return
    if (e.target instanceof Element && e.target.closest(CONTROLS)) return
    if (!isTap(began, { x: e.clientX, y: e.clientY, t: e.timeStamp })) return
    const el = target.value
    if (!el) return
    measure(el)
    toggle({ x: e.clientX - left, y: e.clientY - top })
  }

  const onCancel = (e: PointerEvent) => {
    press = null
    if (e.pointerType === 'touch') unfollow()
  }

  // ---- Fallback detection ----
  let reducedMotion: MediaQueryList | null = null

  const supportsMask = () =>
    typeof CSS !== 'undefined' &&
    (CSS.supports('mask-image', 'radial-gradient(#000, transparent)') ||
      CSS.supports('-webkit-mask-image', 'radial-gradient(#000, transparent)'))

  const syncMode = () => {
    const next: SpotlightMode = !reducedMotion?.matches && supportsMask() ? 'interactive' : 'static'
    if (next === mode.value) return
    mode.value = next
    stop()
    revealed.value = false
    settled.value = false
    following = false
    press = null
    const el = target.value
    if (!el) return
    measure(el)
    x = tx = w / 2
    y = ty = h / 2
    r = tr = 0
    write(el)
  }

  // Follow a pointer that is already resting on the element once the spotlight is switched on.
  watch(() => isEnabled(), (on) => {
    if (on && following) start()
  })

  let detach: (() => void) | null = null

  onMounted(() => {
    const el = target.value
    if (!el) return
    reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
    reducedMotion.addEventListener('change', syncMode)
    syncMode()

    el.addEventListener('pointerenter', onEnter)
    el.addEventListener('pointermove', onMove, { passive: true })
    el.addEventListener('pointerleave', onLeave)
    el.addEventListener('pointerdown', onDown, { passive: true })
    el.addEventListener('pointerup', onUp)
    el.addEventListener('pointercancel', onCancel)

    detach = () => {
      reducedMotion?.removeEventListener('change', syncMode)
      el.removeEventListener('pointerenter', onEnter)
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerleave', onLeave)
      el.removeEventListener('pointerdown', onDown)
      el.removeEventListener('pointerup', onUp)
      el.removeEventListener('pointercancel', onCancel)
    }
  })

  onBeforeUnmount(() => {
    stop()
    detach?.()
  })

  return {
    mode: readonly(mode),
    /** The whole image is (being) cleared. Drives the blur-to-clear transition. */
    isRevealed: readonly(revealed),
    /** The reveal has finished: no mask is needed until `conceal()`. */
    isSettled: readonly(settled),
    reveal,
    conceal,
    toggle,
  }
}
