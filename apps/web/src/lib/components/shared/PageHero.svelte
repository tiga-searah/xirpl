<script lang="ts">
import type { Snippet } from 'svelte';
import { animatedImage } from '#lib/assets/images.ts';
import { getDayTheme } from '#lib/day-theme.ts';
import { page } from '$app/state';

const NAILONG_BY_PATH: Record<string, string> = {
  '/albums': '/images/nailong-3.webp',
  '/schedules/subject': '/images/nailong-4.webp',
  '/schedules/picket': '/images/nailong-5.webp',
  '/bazzar-orders': '/images/nailong-6.webp',
};

let {
  pill,
  title,
  desc,
  children,
}: {
  pill: string;
  title: string;
  desc: string;
  children?: Snippet;
} = $props();

let isYellow = $state(false);

$effect(() => {
  const update = () => {
    isYellow = getDayTheme() === 'yellow';
  };
  update();
  window.addEventListener('day-theme-change', update);
  window.addEventListener('storage', update);
  return () => {
    window.removeEventListener('day-theme-change', update);
    window.removeEventListener('storage', update);
  };
});

const nailongSrc = $derived(
  NAILONG_BY_PATH[page.url.pathname] ?? '/images/nailong-8.webp',
);
</script>

<header
  class="border-brand-blue/25 bg-pastel-blue/50 relative mb-8 overflow-hidden rounded-[2rem] border-2 p-6 sm:p-8 dark:bg-pastel-blue/40"
>
  <svg
    class="pointer-events-none absolute -top-24 -right-24 size-72 text-white/60 dark:text-white/10"
    viewBox="0 0 600 600"
    fill="none"
    aria-hidden="true"
  >
    <circle cx="300" cy="300" r="270" stroke="currentColor" stroke-width="36" />
    <circle cx="300" cy="300" r="170" stroke="currentColor" stroke-width="36" />
  </svg>

  {#if isYellow && !children}
    <div
      class="pointer-events-none absolute right-4 bottom-0 hidden w-24 sm:block sm:w-28"
    >
      <img
        src={animatedImage(nailongSrc)}
        alt="Nailong"
        width="112"
        height="112"
        loading="eager"
        class="h-auto w-full drop-shadow-[0_6px_12px_rgba(10,37,64,0.2)]"
      />
    </div>
  {/if}

  <div
    class="relative flex flex-wrap items-center justify-between gap-x-6 gap-y-4"
  >
    <div class="min-w-0 flex-1">
      <span
        class="border-brand-navy bg-brand-yellow text-brand-navy inline-flex items-center gap-2 rounded-full border-2 px-3.5 py-1 text-[11px] font-black tracking-[0.14em] uppercase shadow-[0_3px_0_0_#0a2540]"
      >
        <span class="font-mono" aria-hidden="true">&gt;_</span>
        {pill}
      </span>
      <h1
        class="font-display text-brand-navy mt-3 text-3xl font-black tracking-tight sm:text-5xl dark:text-white"
      >
        {title}
      </h1>
      <p
        class="text-muted-foreground mt-2 max-w-xl text-sm leading-relaxed font-medium sm:text-base"
      >
        {desc}
      </p>
    </div>

    {#if children}
      <div
        class="flex w-full shrink-0 items-end justify-center gap-3 sm:w-auto sm:justify-end"
      >
        {#if isYellow}
          <img
            src={animatedImage(nailongSrc)}
            alt="Nailong"
            width="96"
            height="96"
            loading="eager"
            class="pointer-events-none hidden h-auto w-20 shrink-0 drop-shadow-[0_6px_12px_rgba(10,37,64,0.2)] sm:block sm:w-24"
          />
        {/if}
        {@render children()}
      </div>
    {/if}
  </div>
</header>
