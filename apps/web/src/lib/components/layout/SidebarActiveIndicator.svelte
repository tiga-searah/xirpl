<script lang="ts">
import { tick } from 'svelte';
import { cn } from '#lib/utils.ts';

type PillRect = {
  top: number;
  left: number;
  width: number;
  height: number;
};

let {
  container,
  activeKey,
  visible = $bindable(false),
  class: className,
}: {
  container: HTMLElement | null;
  activeKey: string;
  visible?: boolean;
  class?: string;
} = $props();

let rect = $state<PillRect | null>(null);
let animate = $state(false);
let stepping = $state(false);
let direction = $state<'up' | 'down' | null>(null);
let prevTop: number | null = null;
let rafId: number | null = null;
let stepTimer: ReturnType<typeof setTimeout> | null = null;

function measureEl(target: HTMLElement, el: HTMLElement): PillRect | null {
  const containerRect = target.getBoundingClientRect();
  const elRect = el.getBoundingClientRect();
  if (elRect.width === 0 || elRect.height === 0) return null;

  return {
    top: elRect.top - containerRect.top + target.scrollTop,
    left: elRect.left - containerRect.left + target.scrollLeft,
    width: elRect.width,
    height: elRect.height,
  };
}

const ACTIVE_SELECTOR =
  '[data-sidebar="menu-button"][data-active], [data-sidebar="menu-sub-button"][data-active]';
const ITEM_SELECTOR =
  '[data-sidebar="menu-button"], [data-sidebar="menu-sub-button"]';

function measureAll(
  target: HTMLElement,
): { el: HTMLElement; rect: PillRect }[] {
  const nodes = target.querySelectorAll<HTMLElement>(ITEM_SELECTOR);
  const items: { el: HTMLElement; rect: PillRect }[] = [];
  for (const el of nodes) {
    const r = measureEl(target, el);
    if (r) items.push({ el, rect: r });
  }
  items.sort((a, b) => a.rect.top - b.rect.top);
  return items;
}

function clearStepTimer() {
  if (stepTimer !== null) {
    clearTimeout(stepTimer);
    stepTimer = null;
  }
}

$effect(() => {
  const target = container;
  void activeKey;

  if (!target) {
    clearStepTimer();
    rect = null;
    animate = false;
    stepping = false;
    direction = null;
    prevTop = null;
    visible = false;
    return;
  }

  let cancelled = false;
  let settleTimer: ReturnType<typeof setTimeout> | null = null;

  const snapToActive = () => {
    if (cancelled) return;
    const activeEl = target.querySelector<HTMLElement>(ACTIVE_SELECTOR);
    const next = activeEl ? measureEl(target, activeEl) : null;
    if (!next) {
      clearStepTimer();
      stepping = false;
      prevTop = null;
      rect = null;
      visible = false;
      return;
    }
    clearStepTimer();
    stepping = false;
    prevTop = next.top;
    rect = next;
    visible = true;
  };

  const sync = async () => {
    await tick();
    if (cancelled) return;

    clearStepTimer();
    if (settleTimer !== null) {
      clearTimeout(settleTimer);
      settleTimer = null;
    }

    const activeEl = target.querySelector<HTMLElement>(ACTIVE_SELECTOR);
    const next = activeEl ? measureEl(target, activeEl) : null;
    if (!activeEl || !next) {
      rect = null;
      animate = false;
      stepping = false;
      direction = null;
      prevTop = null;
      visible = false;
      return;
    }

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (
      reducedMotion ||
      !animate ||
      prevTop === null ||
      Math.abs(next.top - prevTop) < 1
    ) {
      stepping = false;
      direction = null;
      prevTop = next.top;
      rect = next;
      visible = true;

      if (!animate) {
        if (rafId !== null) cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(() => {
          if (!cancelled) animate = true;
        });
      }
      if (!reducedMotion) {
        settleTimer = setTimeout(snapToActive, 200);
      }
      return;
    }

    const startTop = rect?.top ?? prevTop;
    direction = next.top < startTop ? 'up' : 'down';

    const items = measureAll(target);
    let fromIndex = -1;
    let bestDist = Infinity;
    for (let i = 0; i < items.length; i++) {
      const dist = Math.abs(items[i].rect.top - startTop);
      if (dist < bestDist) {
        bestDist = dist;
        fromIndex = i;
      }
    }

    let toIndex = items.findIndex((item) => item.el === activeEl);
    if (toIndex === -1) {
      let bestToDist = Infinity;
      for (let i = 0; i < items.length; i++) {
        const dist = Math.abs(items[i].rect.top - next.top);
        if (dist < bestToDist) {
          bestToDist = dist;
          toIndex = i;
        }
      }
    }

    const distance = Math.abs(toIndex - fromIndex);
    if (fromIndex === -1 || toIndex === -1 || distance <= 1) {
      stepping = false;
      prevTop = next.top;
      rect = next;
      visible = true;
      settleTimer = setTimeout(snapToActive, 200);
      return;
    }

    const delta = toIndex > fromIndex ? 1 : -1;
    const queue: PillRect[] = [];
    for (let idx = fromIndex + delta; idx !== toIndex + delta; idx += delta) {
      queue.push(items[idx].rect);
    }

    const stepDelay = Math.min(
      85,
      Math.max(55, Math.round(280 / queue.length)),
    );
    let stepIndex = 0;
    stepping = true;
    visible = true;

    const advance = () => {
      if (cancelled || stepIndex >= queue.length) {
        stepping = false;
        return;
      }

      const isLast = stepIndex === queue.length - 1;
      if (isLast) {
        snapToActive();
        settleTimer = setTimeout(snapToActive, 200);
        return;
      }

      const current = queue[stepIndex];
      prevTop = current.top;
      rect = current;
      stepIndex += 1;

      stepTimer = setTimeout(advance, stepDelay);
    };

    advance();
  };

  void sync();

  const observer = new ResizeObserver(() => {
    if (cancelled) return;
    snapToActive();
  });
  observer.observe(target);
  for (const child of target.children) {
    if (child instanceof HTMLElement && child.dataset.slot !== 'sidebar-active-indicator') {
      observer.observe(child);
    }
  }

  return () => {
    cancelled = true;
    clearStepTimer();
    if (settleTimer !== null) {
      clearTimeout(settleTimer);
      settleTimer = null;
    }
    observer.disconnect();
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  };
});
</script>

{#if rect}
  <span
    aria-hidden="true"
    data-slot="sidebar-active-indicator"
    data-direction={direction ?? undefined}
    class={cn(
      'pointer-events-none absolute top-0 left-0 z-0 rounded-2xl border-2',
      animate &&
        (stepping
          ? 'transition-[transform,width,height,opacity] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)]'
          : 'transition-[transform,width,height,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]'),
      className,
    )}
    style="width: {rect.width}px; height: {rect.height}px; transform: translate3d({rect.left}px, {rect.top}px, 0);"
  ></span>
{/if}
