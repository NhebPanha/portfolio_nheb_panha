---
name: workflow-folder-animations
description: Build live, interactive animations for workflow and folder structure visualizations in Nuxt 4 and Vue 3 (animated directory trees, connected workflow nodes, step-by-step data flow playback, and reduced-motion accessibility). Use when the user asks to animate a folder structure, visualize a project workflow, or build an interactive architecture/directory diagram.
metadata:
  category: Motion & UI
  tags: nuxt, vue, animations, workflow, folder-structure, vue-flow, gsap
---

# Live Animations for Workflow & Folder Structure

Use this skill to design and implement interactive, live-animated visualizations of **project folder structures** and **data/execution workflows** in Nuxt 4 + Vue 3.

## 1. Core Principles

- **Clarity over spectacle:** Animate relationships (which folder feeds which step, how files map to routes) rather than decorative noise.
- **Respect `prefers-reduced-motion`:** Disable autoplay and animated SVG dashes when the user prefers reduced motion; always provide a static/textual step list alternative.
- **SSR-safe:** Wrap browser-only canvas libraries (`@vue-flow/core`, `gsap` scroll/DOM timelines) in `<ClientOnly>` with a meaningful fallback.
- **Theme-aware:** Use CSS variables (`bg-background`, `bg-surface`, `border-line`, `text-on-surface`, `text-primary`) so light and dark modes work seamlessly.

## 2. Recommended Folder Structure

```text
app/
  components/
    workflow/
      WorkflowCanvas.vue        # Interactive Vue Flow canvas + controls
      WorkflowFolderNode.vue    # Folder / file / module node card
      WorkflowTreeView.vue      # Accessible collapsible folder-tree fallback
shared/
  workflowSchema.ts             # Typed nodes, edges, folder tree & validation
tests/
  workflowSchema.test.ts        # Unit tests for node/edge/tree integrity
```

## 3. Data Contract (`shared/workflowSchema.ts`)

```ts
export type WorkflowNodeKind = 'folder' | 'file' | 'process' | 'output'

export interface WorkflowNode {
  id: string
  kind: WorkflowNodeKind
  title: string
  path: string
  description?: string
  position: { x: number; y: number }
}

export interface WorkflowEdge {
  id: string
  source: string
  target: string
  label?: string
  animated?: boolean
}
```

Always validate:
1. Unique node `id`s.
2. Every edge `source` and `target` references an existing node `id`.
3. Every journey step references an existing node `id`.

## 4. Live Animation Patterns

### A. Animated SVG Flow Edges (Vue Flow)
- Use `animated: !prefersReducedMotion` on edges connecting folders to build/runtime steps.
- Highlight the active node and its outgoing edge during step-by-step playback.

### B. GSAP Micro-Transitions
- Animate the detail panel or newly expanded folder contents with `gsap.fromTo(el, { opacity: 0.4, y: 6 }, { opacity: 1, y: 0, duration: 0.25, ease: 'power2.out' })`.
- Always clean up `setInterval` timers and GSAP timelines in `onBeforeUnmount`.

### C. Collapsible Folder Tree (`WorkflowTreeView.vue`)
- Provide a keyboard-accessible (`Enter` / `Space`) tree view alongside the canvas so users on mobile or screen readers can inspect the exact same folder hierarchy without trapping page scroll.

## 5. Verification Checklist

- [ ] `npm run typecheck` passes with zero errors.
- [ ] Unit tests validate node/edge integrity and reduced-motion behavior.
- [ ] Canvas renders cleanly in both light and dark themes.
- [ ] `prefers-reduced-motion: reduce` disables autoplay and animated strokes.
