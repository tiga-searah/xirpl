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
let direction = $state<'up' | 'down' | null>(null);
let prevTop: number | null = null;
let rafId: number | null = null;

function measure(target: HTMLElement): PillRect | null {
  const activeEl = target.querySelector<HTMLElement>('[data-active]');
  if (!activeEl) return null;

  const containerRect = target.getBoundingClientRect();
  const activeRect = activeEl.getBoundingClientRect();
  if (activeRect.width === 0 || activeRect.height === 0) return null;

  return {
    top: activeRect.top - containerRect.top + target.scrollTop,
    left: activeRect.left - containerRect.left + target.scrollLeft,
    width: activeRect.width,
    height: activeRect.height,
  };
}

$effect(() => {
  const target = container;
  void activeKey;

  if (!target) {
    rect = null;
    animate = false;
    direction = null;
    prevTop = null;
    visible = false;
    return;
  }

  let cancelled = false;

  const sync = async () => {
    await tick();
    if (cancelled) return;

    const next = measure(target);
    if (!next) {
      rect = null;
      animate = false;
      direction = null;
      prevTop = null;
      visible = false;
      return;
    }

    if (prevTop !== null && next.top !== prevTop) {
      direction = next.top < prevTop ? 'up' : 'down';
    }
    prevTop = next.top;
    rect = next;
    visible = true;

    if (!animate) {
      if (rafId !== null) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        if (!cancelled) animate = true;
      });
    }
  };

  void sync();

  const observer = new ResizeObserver(() => {
    if (cancelled) return;
    const next = measure(target);
    if (!next) return;
    prevTop = next.top;
    rect = next;
    visible = true;
  });
  observer.observe(target);

  return () => {
    cancelled = true;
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
        'transition-[transform,width,height,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]',
      className,
    )}
    style="width: {rect.width}px; height: {rect.height}px; transform: translate3d({rect.left}px, {rect.top}px, 0);"
  ></span>
{/if}
