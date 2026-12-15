<script lang="ts">
import BookOpenIcon from '@lucide/svelte/icons/book-open';
import CheckIcon from '@lucide/svelte/icons/check';
import ClockIcon from '@lucide/svelte/icons/clock';
import DumbbellIcon from '@lucide/svelte/icons/dumbbell';
import MoonStarIcon from '@lucide/svelte/icons/moon-star';
import SparklesIcon from '@lucide/svelte/icons/sparkles';
import XIcon from '@lucide/svelte/icons/x';
import { fade, scale } from 'svelte/transition';
import { Button } from '#lib/components/ui/button/index.ts';
import { cn } from '#lib/utils.ts';
import XiRplMascot from './XiRplMascot.svelte';

let {
  open = false,
  tone = 'blue',
  onClose,
}: {
  open: boolean;
  tone?: 'blue' | 'green';
  onClose: () => void;
} = $props();

const isGreen = $derived(tone === 'green');

let reduceMotion = $state(false);

$effect(() => {
  if (typeof window === 'undefined') return;
  reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
});

$effect(() => {
  if (!open || typeof window === 'undefined') return;
  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape') onClose();
  };
  window.addEventListener('keydown', handleKeyDown);
  return () => window.removeEventListener('keydown', handleKeyDown);
});
</script>

{#if open}
  <div
    role="presentation"
    transition:fade={{ duration: reduceMotion ? 0 : 200 }}
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
    onmousedown={onClose}
  >
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="score-modal-title"
      tabindex="-1"
      transition:scale={{
        duration: reduceMotion ? 0 : 250,
        start: 0.95,
      }}
      class="duo-card relative max-h-[90vh] w-full max-w-2xl overflow-hidden rounded-3xl border-2 border-border/80 bg-card shadow-2xl [--duo-shade:rgba(0,0,0,0.25)] dark:[--duo-shade:rgba(0,0,0,0.5)]"
      onmousedown={(event) => event.stopPropagation()}
    >
      <!-- Header with playful mascot -->
      <div
        class={cn(
          'relative overflow-hidden border-b-2 p-6',
          isGreen
            ? 'border-emerald-500/30 bg-pastel-green/70 dark:border-emerald-500/20 dark:bg-emerald-950/40'
            : 'border-brand-blue/20 bg-pastel-blue/60 dark:border-blue-500/20 dark:bg-blue-950/40',
        )}
      >
        <div class="flex items-start justify-between gap-4">
          <div class="max-w-lg space-y-1.5">
            <div class="flex items-center gap-2">
              <span
                class={cn(
                  'duo-card inline-flex items-center rounded-full border-transparent px-3 py-1 text-xs font-black tracking-wide text-white uppercase [--duo-depth:3px]',
                  isGreen
                    ? 'bg-emerald-600 [--duo-shade:#047857]'
                    : 'bg-brand-blue [--duo-shade:#1565c0]',
                )}
              >
                BARU
              </span>
              <span
                class={cn(
                  'text-xs font-black tracking-wider uppercase',
                  isGreen
                    ? 'text-emerald-900 dark:text-emerald-200'
                    : 'text-brand-navy dark:text-blue-200',
                )}
              >
                Pembaruan Fitur
              </span>
            </div>
            <h3
              id="score-modal-title"
              class={cn(
                'font-display text-2xl font-black tracking-tight',
                isGreen
                  ? 'text-emerald-950 dark:text-white'
                  : 'text-brand-navy dark:text-white',
              )}
            >
              Sistem Poin Jurnal Kebiasaan
            </h3>
            <p
              class="text-sm leading-relaxed font-medium text-slate-700 dark:text-slate-300"
            >
              Setiap hari bernilai maksimal <strong>100 poin</strong> dengan
              pembagian bobot <strong>30-20-25-25</strong>. Tiap field kini
              menghasilkan poin langsung tanpa harus menunggu satu modul selesai
              penuh!
            </p>
          </div>

          <div class="-mt-2 -mr-2 hidden shrink-0 sm:block">
            <XiRplMascot pose="cheer" size={96} />
          </div>

          <button
            type="button"
            aria-label="Tutup modal"
            onclick={onClose}
            class="-mt-2 -mr-2 flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-xl text-slate-500 transition-colors hover:bg-black/5 hover:text-slate-800 sm:hidden dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
          >
            <XIcon class="size-5" />
          </button>
        </div>
      </div>

      <!-- Scrollable body with cards -->
      <div
        class="max-h-[calc(90vh-14rem)] space-y-4 overflow-y-auto p-5 sm:p-6"
      >
        <div class="grid gap-3.5 sm:grid-cols-2">
          <!-- Kehadiran -->
          <div
            class="duo-card flex flex-col justify-between rounded-2xl border-2 border-sky-300/80 bg-pastel-blue/40 p-4 [--duo-shade:rgba(14,165,233,0.3)] dark:border-sky-500/30 dark:bg-sky-950/20"
          >
            <div>
              <div class="mb-2.5 flex items-center justify-between gap-2">
                <div class="flex items-center gap-2">
                  <span
                    class="flex size-7 items-center justify-center rounded-lg bg-sky-500 text-white shadow-xs"
                  >
                    <ClockIcon class="size-4" />
                  </span>
                  <h4
                    class="text-sm font-extrabold text-foreground dark:text-foreground"
                  >
                    Kehadiran / Bangun Pagi
                  </h4>
                </div>
                <span
                  class="duo-card shrink-0 rounded-full border-transparent bg-sky-500 px-2.5 py-0.5 text-xs font-black text-white uppercase [--duo-depth:2px] [--duo-shade:#0284c7]"
                >
                  30 Poin
                </span>
              </div>
              <p class="mb-2 text-xs leading-relaxed text-muted-foreground">
                Berkurang 1 poin tiap jam keterlambatan:
              </p>
              <div class="space-y-1.5 text-xs">
                <div
                  class="flex items-baseline justify-between rounded-lg border border-border/50 bg-card/60 px-2.5 py-1.5"
                >
                  <span class="text-muted-foreground">
                    Hari Sekolah (&lt; 07:01)
                  </span>
                  <span class="font-extrabold text-sky-600 dark:text-sky-400">
                    30 poin
                  </span>
                </div>
                <div
                  class="flex items-baseline justify-between rounded-lg border border-border/50 bg-card/60 px-2.5 py-1.5"
                >
                  <span class="text-muted-foreground">07:01–08:00 WIB</span>
                  <span class="font-bold text-foreground">29 poin</span>
                </div>
                <div
                  class="flex items-baseline justify-between rounded-lg border border-border/50 bg-card/60 px-2.5 py-1.5"
                >
                  <span class="text-muted-foreground">
                    Libur/Weekend (&lt; 06:01)
                  </span>
                  <span class="font-extrabold text-sky-600 dark:text-sky-400">
                    30 poin
                  </span>
                </div>
              </div>
            </div>
          </div>

          <!-- Ibadah -->
          <div
            class="duo-card flex flex-col justify-between rounded-2xl border-2 border-violet-300/80 bg-pastel-purple/40 p-4 [--duo-shade:rgba(139,92,246,0.3)] dark:border-violet-500/30 dark:bg-violet-950/20"
          >
            <div>
              <div class="mb-2.5 flex items-center justify-between gap-2">
                <div class="flex items-center gap-2">
                  <span
                    class="flex size-7 items-center justify-center rounded-lg bg-violet-500 text-white shadow-xs"
                  >
                    <MoonStarIcon class="size-4" />
                  </span>
                  <h4
                    class="text-sm font-extrabold text-foreground dark:text-foreground"
                  >
                    Ibadah Sunah
                  </h4>
                </div>
                <span
                  class="duo-card shrink-0 rounded-full border-transparent bg-violet-500 px-2.5 py-0.5 text-xs font-black text-white uppercase [--duo-depth:2px] [--duo-shade:#6d28d9]"
                >
                  20 Poin
                </span>
              </div>
              <p class="mb-2 text-xs leading-relaxed text-muted-foreground">
                Poin langsung masuk saat dicentang:
              </p>
              <div class="grid grid-cols-2 gap-1.5 text-xs">
                <div
                  class="flex items-center justify-between rounded-lg border border-border/50 bg-card/60 px-2.5 py-1.5"
                >
                  <span class="text-muted-foreground">Tahajud</span>
                  <span
                    class="font-extrabold text-violet-600 dark:text-violet-400"
                  >
                    +7 poin
                  </span>
                </div>
                <div
                  class="flex items-center justify-between rounded-lg border border-border/50 bg-card/60 px-2.5 py-1.5"
                >
                  <span class="text-muted-foreground">Duha</span>
                  <span
                    class="font-extrabold text-violet-600 dark:text-violet-400"
                  >
                    +5 poin
                  </span>
                </div>
                <div
                  class="flex items-center justify-between rounded-lg border border-border/50 bg-card/60 px-2.5 py-1.5"
                >
                  <span class="text-muted-foreground">Qobliyah</span>
                  <span
                    class="font-extrabold text-violet-600 dark:text-violet-400"
                  >
                    +4 poin
                  </span>
                </div>
                <div
                  class="flex items-center justify-between rounded-lg border border-border/50 bg-card/60 px-2.5 py-1.5"
                >
                  <span class="text-muted-foreground">Ba'diyah</span>
                  <span
                    class="font-extrabold text-violet-600 dark:text-violet-400"
                  >
                    +4 poin
                  </span>
                </div>
              </div>
            </div>
          </div>

          <!-- Olahraga -->
          <div
            class="duo-card flex flex-col justify-between rounded-2xl border-2 border-emerald-300/80 bg-pastel-green/40 p-4 [--duo-shade:rgba(16,185,129,0.3)] dark:border-emerald-500/30 dark:bg-emerald-950/20"
          >
            <div>
              <div class="mb-2.5 flex items-center justify-between gap-2">
                <div class="flex items-center gap-2">
                  <span
                    class="flex size-7 items-center justify-center rounded-lg bg-emerald-500 text-white shadow-xs"
                  >
                    <DumbbellIcon class="size-4" />
                  </span>
                  <h4
                    class="text-sm font-extrabold text-foreground dark:text-foreground"
                  >
                    Olahraga
                  </h4>
                </div>
                <span
                  class="duo-card shrink-0 rounded-full border-transparent bg-emerald-500 px-2.5 py-0.5 text-xs font-black text-white uppercase [--duo-depth:2px] [--duo-shade:#059669]"
                >
                  25 Poin
                </span>
              </div>
              <div class="space-y-1.5 text-xs">
                <div
                  class="flex items-center justify-between rounded-lg border border-border/50 bg-card/60 px-2.5 py-1.5"
                >
                  <span class="text-muted-foreground">Jawaban "Ya"</span>
                  <span
                    class="font-extrabold text-emerald-600 dark:text-emerald-400"
                  >
                    +3 poin
                  </span>
                </div>
                <div
                  class="flex items-center justify-between rounded-lg border border-border/50 bg-card/60 px-2.5 py-1.5"
                >
                  <span class="text-muted-foreground">Jenis &amp; Durasi</span>
                  <span class="font-bold text-foreground">
                    masing-masing +5 poin
                  </span>
                </div>
                <div
                  class="flex items-center justify-between rounded-lg border border-border/50 bg-card/60 px-2.5 py-1.5"
                >
                  <span class="text-muted-foreground">Foto Bukti</span>
                  <span
                    class="font-extrabold text-emerald-600 dark:text-emerald-400"
                  >
                    +12 poin
                  </span>
                </div>
                <div
                  class="flex items-center justify-between rounded-lg bg-card/40 px-2.5 py-1 text-[11px] text-muted-foreground"
                >
                  <span>Jika Tidak (Tidak=1 + Alasan=2)</span>
                  <span class="font-semibold text-foreground">
                    total 3 poin
                  </span>
                </div>
              </div>
            </div>
          </div>

          <!-- Gemar Belajar -->
          <div
            class="duo-card flex flex-col justify-between rounded-2xl border-2 border-amber-300/80 bg-pastel-yellow/40 p-4 [--duo-shade:rgba(245,158,11,0.3)] dark:border-amber-500/30 dark:bg-amber-950/20"
          >
            <div>
              <div class="mb-2.5 flex items-center justify-between gap-2">
                <div class="flex items-center gap-2">
                  <span
                    class="flex size-7 items-center justify-center rounded-lg bg-amber-500 text-white shadow-xs"
                  >
                    <BookOpenIcon class="size-4" />
                  </span>
                  <h4
                    class="text-sm font-extrabold text-foreground dark:text-foreground"
                  >
                    Gemar Belajar
                  </h4>
                </div>
                <span
                  class="duo-card shrink-0 rounded-full border-transparent bg-amber-500 px-2.5 py-0.5 text-xs font-black text-white uppercase [--duo-depth:2px] [--duo-shade:#d97706]"
                >
                  25 Poin
                </span>
              </div>
              <div class="space-y-1.5 text-xs">
                <div
                  class="flex items-center justify-between rounded-lg border border-border/50 bg-card/60 px-2.5 py-1.5"
                >
                  <span class="text-muted-foreground">Jawaban "Ya"</span>
                  <span
                    class="font-extrabold text-amber-600 dark:text-amber-400"
                  >
                    +3 poin
                  </span>
                </div>
                <div
                  class="flex items-center justify-between rounded-lg border border-border/50 bg-card/60 px-2.5 py-1.5"
                >
                  <span class="text-muted-foreground">Topik &amp; Media</span>
                  <span class="font-bold text-foreground">
                    masing-masing +4 poin
                  </span>
                </div>
                <div
                  class="flex items-center justify-between rounded-lg border border-border/50 bg-card/60 px-2.5 py-1.5"
                >
                  <span class="text-muted-foreground">
                    Bukti Mulai &amp; Selesai
                  </span>
                  <span
                    class="font-extrabold text-amber-600 dark:text-amber-400"
                  >
                    masing-masing +7 poin
                  </span>
                </div>
                <div
                  class="flex items-center justify-between rounded-lg bg-card/40 px-2.5 py-1 text-[11px] text-muted-foreground"
                >
                  <span>Jika Tidak (Tidak=1 + Alasan=2)</span>
                  <span class="font-semibold text-foreground">
                    total 3 poin
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Highlight feature note -->
        <div
          class="duo-card rounded-2xl border-2 border-brand-yellow/60 bg-pastel-yellow/70 p-4 text-xs [--duo-shade:#e0a800] dark:border-amber-500/30 dark:bg-amber-950/30"
        >
          <div class="flex items-start gap-2.5">
            <span
              class="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-lg bg-brand-yellow text-brand-navy shadow-xs"
            >
              <SparklesIcon class="size-3.5" />
            </span>
            <div class="space-y-1 text-foreground dark:text-slate-200">
              <p
                class="font-extrabold text-brand-navy dark:text-amber-300"
              >
                Statistik &amp; Total Poin Bulan Ini
              </p>
              <p class="leading-relaxed opacity-90">
                Kamu bisa memantau akumulasi seluruh poin yang terkumpul melalui
                statistik <strong>Total Poin Bulan Ini</strong> di halaman
                jurnal, sedangkan performa harian kini ditampilkan sebagai
                persentase ketuntasan (100% = 100 poin/hari).
              </p>
            </div>
          </div>
        </div>
      </div>

      <!-- Footer with web style button -->
      <div
        class="flex items-center justify-between border-t-2 border-border/70 bg-secondary/30 px-6 py-4 dark:border-border dark:bg-secondary/15"
      >
        <p class="hidden text-xs text-muted-foreground sm:block">
          Semoga harimu semakin produktif dan konsisten! ✨
        </p>
        <div class="flex w-full items-center justify-end gap-2.5 sm:w-auto">
          <Button
            variant={isGreen ? 'default' : 'special'}
            size="lg"
            pointer
            onclick={onClose}
            class={cn(
              'h-11 w-full rounded-2xl px-8 text-sm font-extrabold tracking-wide uppercase sm:w-auto',
              isGreen &&
                'border-transparent bg-emerald-600 text-white [--duo-shade:#047857] hover:bg-emerald-700',
            )}
          >
            <CheckIcon class="size-4" />
            Mengerti
          </Button>
        </div>
      </div>
    </div>
  </div>
{/if}
