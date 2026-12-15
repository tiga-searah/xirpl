<script lang="ts">
import XIcon from '@lucide/svelte/icons/x';
import { slide } from 'svelte/transition';
import { cn } from '#lib/utils.ts';
import HabitScoreModal from './HabitScoreModal.svelte';

const NOTICE_STORAGE_KEY = 'xirpl:habit-score-notice:v1';

let {
  class: className = '',
  tone = 'blue',
}: {
  class?: string;
  tone?: 'blue' | 'green';
} = $props();

const isGreen = $derived(tone === 'green');

let showNotice = $state(false);
let openModal = $state(false);
let reduceMotion = $state(false);

$effect(() => {
  if (typeof window === 'undefined') return;
  reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  try {
    const isDismissed = localStorage.getItem(NOTICE_STORAGE_KEY) === 'true';
    if (!isDismissed) {
      showNotice = true;
    }
  } catch {
    showNotice = true;
  }
});

function dismissNotice() {
  showNotice = false;
  try {
    localStorage.setItem(NOTICE_STORAGE_KEY, 'true');
  } catch {
    // Ignore localStorage write error
  }
}
</script>

{#if showNotice}
  <div
    transition:slide={{ duration: reduceMotion ? 0 : 250 }}
    class={cn('mt-3 overflow-hidden', className)}
  >
    <aside
      aria-label="Pemberitahuan Perubahan Sistem Poin"
      class={cn(
        'duo-card inline-flex w-full items-center justify-between gap-3 rounded-2xl border-2 px-4 py-2.5 text-sm shadow-xs sm:w-auto',
        isGreen
          ? 'border-emerald-500/40 bg-pastel-green/70 text-foreground [--duo-shade:rgba(16,185,129,0.3)] dark:border-emerald-500/40 dark:bg-emerald-950/40 dark:text-emerald-100'
          : 'border-brand-blue/40 bg-pastel-blue/60 text-foreground [--duo-shade:rgba(30,136,229,0.25)] dark:border-blue-500/40 dark:bg-blue-950/40 dark:text-blue-100',
      )}
    >
      <p class="flex flex-wrap items-center gap-2 leading-snug">
        <span
          class={cn(
            'duo-card inline-flex items-center rounded-full border-transparent px-2.5 py-0.5 text-[10px] font-black tracking-wide text-white uppercase [--duo-depth:2px]',
            isGreen
              ? 'bg-emerald-600 [--duo-shade:#047857]'
              : 'bg-brand-blue [--duo-shade:#1565c0]',
          )}
        >
          BARU
        </span>
        <span
          class={cn(
            'font-extrabold',
            isGreen
              ? 'text-emerald-950 dark:text-emerald-100'
              : 'text-brand-navy dark:text-blue-100',
          )}
        >
          Perubahan sistem poin di Jurnal Kebiasaan.
        </span>
        <button
          type="button"
          onclick={() => (openModal = true)}
          class={cn(
            'cursor-pointer font-extrabold underline underline-offset-4 transition-colors',
            isGreen
              ? 'text-emerald-700 hover:text-emerald-800 dark:text-emerald-300 dark:hover:text-emerald-200'
              : 'text-brand-blue hover:text-blue-700 dark:text-blue-300 dark:hover:text-blue-200',
          )}
        >
          Lihat Selengkapnya
        </button>
      </p>

      <button
        type="button"
        onclick={dismissNotice}
        aria-label="Tutup pemberitahuan"
        class="-mr-1 ml-1 flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-black/5 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
      >
        <XIcon class="size-4" />
      </button>
    </aside>
  </div>
{/if}

<HabitScoreModal
  open={openModal}
  {tone}
  onClose={() => (openModal = false)}
/>
