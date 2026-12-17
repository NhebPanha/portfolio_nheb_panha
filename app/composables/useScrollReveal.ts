import { onBeforeUnmount, onMounted, readonly, ref, toValue, type MaybeRefOrGetter } from 'vue'

export interface ScrollRevealOptions {
  /** Share of the element that must be on screen. Default 0.2. */
  threshold?: number
  /** Grows or shrinks the viewport edges, e.g. '0px 0px -10% 0px' to wait until it is further in. */
  rootMargin?: string
  /** Reveal once and stop watching (default), or hide again whenever it leaves the viewport. */
  once?: boolean
}

/** Callbacks at every tenth of the element, so the ratio check below always gets a chance to pass. */
const STEPS = Array.from({ length: 11 }, (_, i) => i / 10)

/**
 * Scroll-triggered entrance: `isVisible` turns true when `target` scrolls into view; style
 * the hidden and shown states from it. Unlike useScrollAnimate it takes any element ref,
 * cleans up its observer on unmount, and can watch continuously (`once: false`).
 *
 * It starts false on the server and on the client alike (no hydration mismatch), and turns
 * true straight away with reduced motion or without IntersectionObserver, so nothing waits
 * on an animation that will not run.
 */
export function useScrollReveal(target: MaybeRefOrGetter<Element | null | undefined>, options: ScrollRevealOptions = {}) {
  const { rootMargin = '0px', once = true } = options
  const threshold = Math.min(1, Math.max(0, options.threshold ?? 0.2))
  const isVisible = ref(false)
  let observer: IntersectionObserver | null = null

  // `isIntersecting` alone is not enough: the first callback reports true as soon as any of the
  // element is on screen, and it stays true below the threshold. So compare the ratio, capped at
  // the most an element taller or wider than the viewport can ever show.
  const reached = (entry: IntersectionObserverEntry) => {
    if (!entry.isIntersecting) return false
    const root = entry.rootBounds
    const box = entry.boundingClientRect
    const most = root && box.width > 0 && box.height > 0
      ? Math.min(1, root.width / box.width) * Math.min(1, root.height / box.height)
      : 1
    return entry.intersectionRatio >= Math.min(threshold, most) - 0.001
  }

  const stop = () => {
    observer?.disconnect()
    observer = null
  }

  onMounted(() => {
    const el = toValue(target)
    if (!el) return
    if (typeof IntersectionObserver === 'undefined' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      isVisible.value = true
      return
    }
    observer = new IntersectionObserver((entries) => {
      const inView = entries.some(reached)
      if (inView) {
        isVisible.value = true
        if (once) stop()
      } else if (!once) {
        isVisible.value = false
      }
    }, { threshold: STEPS.includes(threshold) ? STEPS : [...STEPS, threshold].sort((a, b) => a - b), rootMargin })
    observer.observe(el)
  })

  onBeforeUnmount(stop)

  return { isVisible: readonly(isVisible), stop }
}
