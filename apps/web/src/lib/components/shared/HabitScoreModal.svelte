<script lang="ts">
import IconBook from '@tabler/icons-svelte-runes/icons/book';
import IconCheck from '@tabler/icons-svelte-runes/icons/check';
import IconClock from '@tabler/icons-svelte-runes/icons/clock';
import IconBarbell from '@tabler/icons-svelte-runes/icons/barbell';
import IconMoonStars from '@tabler/icons-svelte-runes/icons/moon-stars';
import IconX from '@tabler/icons-svelte-runes/icons/x';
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
            <span
              class={cn(
                'text-xs font-medium',
                isGreen
                  ? 'text-emerald-900 dark:text-emerald-200'
                  : 'text-brand-navy dark:text-blue-200',
              )}
            >
              Pembaruan Fitur
            </span>
            <h3
              id="score-modal-title"
              class={cn(
                'font-display text-2xl font-semibold',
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
              Setiap hari bernilai maksimal <strong class="tabular-nums">100 poin</strong> dengan
              pembagian bobot <strong class="tabular-nums">30-20-25-25</strong>. Tiap field kini
              menghasilkan poin langsung tanpa harus menunggu satu modul selesai
              penuh.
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
            <IconX class="size-6" />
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
            class="duo-card flex flex-col justify-between rounded-2xl border-2 border-border bg-secondary/40 p-4"
          >
            <div>
              <div class="mb-2.5 flex items-center justify-between gap-2">
                <div class="flex items-center gap-2">
                  <span
                    class="flex size-7 items-center justify-center rounded-lg border border-border bg-card text-foreground"
                  >
                    <IconClock class="size-5" />
                  </span>
                  <h4
                    class="text-sm font-semibold text-foreground dark:text-foreground"
                  >
                    Kehadiran / Bangun Pagi
                  </h4>
                </div>
                <span
                  class="shrink-0 rounded-full border border-border bg-card px-2.5 py-0.5 text-xs font-semibold tabular-nums text-foreground"
                >
                  30 poin
                </span>
              </div>
              <p class="mb-2 text-xs leading-relaxed text-muted-foreground">
                Berkurang <span class="tabular-nums">1</span> poin tiap jam keterlambatan:
              </p>
              <div class="space-y-1.5 text-xs">
                <div
                  class="flex items-baseline justify-between rounded-lg border border-border/50 bg-card/60 px-2.5 py-1.5"
                >
                  <span class="text-muted-foreground">
                    Hari Sekolah (&lt; <span class="tabular-nums">07:01</span>)
                  </span>
                  <span class="font-semibold tabular-nums text-foreground">
                    30 poin
                  </span>
                </div>
                <div
                  class="flex items-baseline justify-between rounded-lg border border-border/50 bg-card/60 px-2.5 py-1.5"
                >
                  <span class="text-muted-foreground tabular-nums">07:01–08:00 WIB</span>
                  <span class="font-semibold tabular-nums text-foreground">29 poin</span>
                </div>
                <div
                  class="flex items-baseline justify-between rounded-lg border border-border/50 bg-card/60 px-2.5 py-1.5"
                >
                  <span class="text-muted-foreground">
                    Libur/Weekend (&lt; <span class="tabular-nums">06:01</span>)
                  </span>
                  <span class="font-semibold tabular-nums text-foreground">
                    30 poin
                  </span>
                </div>
              </div>
            </div>
          </div>

          <!-- Ibadah -->
          <div
            class="duo-card flex flex-col justify-between rounded-2xl border-2 border-border bg-secondary/40 p-4"
          >
            <div>
              <div class="mb-2.5 flex items-center justify-between gap-2">
                <div class="flex items-center gap-2">
                  <span
                    class="flex size-7 items-center justify-center rounded-lg border border-border bg-card text-foreground"
                  >
                    <IconMoonStars class="size-5" />
                  </span>
                  <h4
                    class="text-sm font-semibold text-foreground dark:text-foreground"
                  >
                    Ibadah Sunah
                  </h4>
                </div>
                <span
                  class="shrink-0 rounded-full border border-border bg-card px-2.5 py-0.5 text-xs font-semibold tabular-nums text-foreground"
                >
                  20 poin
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
                  <span class="font-semibold tabular-nums text-foreground">
                    +7 poin
                  </span>
                </div>
                <div
                  class="flex items-center justify-between rounded-lg border border-border/50 bg-card/60 px-2.5 py-1.5"
                >
                  <span class="text-muted-foreground">Duha</span>
                  <span class="font-semibold tabular-nums text-foreground">
                    +5 poin
                  </span>
                </div>
                <div
                  class="flex items-center justify-between rounded-lg border border-border/50 bg-card/60 px-2.5 py-1.5"
                >
                  <span class="text-muted-foreground">Qobliyah</span>
                  <span class="font-semibold tabular-nums text-foreground">
                    +4 poin
                  </span>
                </div>
                <div
                  class="flex items-center justify-between rounded-lg border border-border/50 bg-card/60 px-2.5 py-1.5"
                >
                  <span class="text-muted-foreground">Ba'diyah</span>
                  <span class="font-semibold tabular-nums text-foreground">
                    +4 poin
                  </span>
                </div>
              </div>
            </div>
          </div>

          <!-- Olahraga -->
          <div
            class="duo-card flex flex-col justify-between rounded-2xl border-2 border-border bg-secondary/40 p-4"
          >
            <div>
              <div class="mb-2.5 flex items-center justify-between gap-2">
                <div class="flex items-center gap-2">
                  <span
                    class="flex size-7 items-center justify-center rounded-lg border border-border bg-card text-foreground"
                  >
                    <IconBarbell class="size-5" />
                  </span>
                  <h4
                    class="text-sm font-semibold text-foreground dark:text-foreground"
                  >
                    Olahraga
                  </h4>
                </div>
                <span
                  class="shrink-0 rounded-full border border-border bg-card px-2.5 py-0.5 text-xs font-semibold tabular-nums text-foreground"
                >
                  25 poin
                </span>
              </div>
              <div class="space-y-1.5 text-xs">
                <div
                  class="flex items-center justify-between rounded-lg border border-border/50 bg-card/60 px-2.5 py-1.5"
                >
                  <span class="text-muted-foreground">Jawaban "Ya"</span>
                  <span class="font-semibold tabular-nums text-foreground">
                    +3 poin
                  </span>
                </div>
                <div
                  class="flex items-center justify-between rounded-lg border border-border/50 bg-card/60 px-2.5 py-1.5"
                >
                  <span class="text-muted-foreground">Jenis &amp; Durasi</span>
                  <span class="font-semibold tabular-nums text-foreground">
                    masing-masing +5 poin
                  </span>
                </div>
                <div
                  class="flex items-center justify-between rounded-lg border border-border/50 bg-card/60 px-2.5 py-1.5"
                >
                  <span class="text-muted-foreground">Foto Bukti</span>
                  <span class="font-semibold tabular-nums text-foreground">
                    +12 poin
                  </span>
                </div>
                <div
                  class="flex items-center justify-between rounded-lg bg-card/40 px-2.5 py-1 text-xs text-muted-foreground"
                >
                  <span class="tabular-nums">Jika Tidak (Tidak=1 + Alasan=2)</span>
                  <span class="font-semibold tabular-nums text-foreground">
                    total 3 poin
                  </span>
                </div>
              </div>
            </div>
          </div>

          <!-- Gemar Belajar -->
          <div
            class="duo-card flex flex-col justify-between rounded-2xl border-2 border-border bg-secondary/40 p-4"
          >
            <div>
              <div class="mb-2.5 flex items-center justify-between gap-2">
                <div class="flex items-center gap-2">
                  <span
                    class="flex size-7 items-center justify-center rounded-lg border border-border bg-card text-foreground"
                  >
                    <IconBook class="size-5" />
                  </span>
                  <h4
                    class="text-sm font-semibold text-foreground dark:text-foreground"
                  >
                    Gemar Belajar
                  </h4>
                </div>
                <span
                  class="shrink-0 rounded-full border border-border bg-card px-2.5 py-0.5 text-xs font-semibold tabular-nums text-foreground"
                >
                  25 poin
                </span>
              </div>
              <div class="space-y-1.5 text-xs">
                <div
                  class="flex items-center justify-between rounded-lg border border-border/50 bg-card/60 px-2.5 py-1.5"
                >
                  <span class="text-muted-foreground">Jawaban "Ya"</span>
                  <span class="font-semibold tabular-nums text-foreground">
                    +3 poin
                  </span>
                </div>
                <div
                  class="flex items-center justify-between rounded-lg border border-border/50 bg-card/60 px-2.5 py-1.5"
                >
                  <span class="text-muted-foreground">Topik &amp; Media</span>
                  <span class="font-semibold tabular-nums text-foreground">
                    masing-masing +4 poin
                  </span>
                </div>
                <div
                  class="flex items-center justify-between rounded-lg border border-border/50 bg-card/60 px-2.5 py-1.5"
                >
                  <span class="text-muted-foreground">
                    Bukti Mulai &amp; Selesai
                  </span>
                  <span class="font-semibold tabular-nums text-foreground">
                    masing-masing +7 poin
                  </span>
                </div>
                <div
                  class="flex items-center justify-between rounded-lg bg-card/40 px-2.5 py-1 text-xs text-muted-foreground"
                >
                  <span class="tabular-nums">Jika Tidak (Tidak=1 + Alasan=2)</span>
                  <span class="font-semibold tabular-nums text-foreground">
                    total 3 poin
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Highlight feature note -->
        <div
          class="duo-card rounded-2xl border-2 border-brand-yellow/60 bg-pastel-yellow/70 p-4 text-xs dark:border-amber-500/30 dark:bg-amber-950/30"
        >
          <div class="space-y-1 text-foreground dark:text-slate-200">
            <p class="font-semibold text-brand-navy dark:text-amber-300">
              Statistik &amp; Total Poin Bulan Ini
            </p>
            <p class="leading-relaxed opacity-90">
              Kamu bisa memantau akumulasi seluruh poin yang terkumpul melalui
              statistik <strong>Total Poin Bulan Ini</strong> di halaman
              jurnal, sedangkan performa harian kini ditampilkan sebagai
              persentase ketuntasan (<span class="tabular-nums">100% = 100 poin/hari</span>).
            </p>
          </div>
        </div>
      </div>

      <!-- Footer with web style button -->
      <div
        class="flex items-center justify-between border-t-2 border-border/70 bg-secondary/30 px-6 py-4 dark:border-border dark:bg-secondary/15"
      >
        <p class="hidden text-xs text-muted-foreground sm:block">
          Semoga harimu semakin produktif dan konsisten
        </p>
        <div class="flex w-full items-center justify-end gap-2.5 sm:w-auto">
          <Button
            variant={isGreen ? 'default' : 'special'}
            size="lg"
            pointer
            onclick={onClose}
            class={cn(
              'h-11 w-full rounded-2xl px-8 text-sm font-medium sm:w-auto',
              isGreen &&
                'border-transparent bg-emerald-600 text-white hover:bg-emerald-700',
            )}
          >
            <IconCheck class="size-5" />
            Mengerti
          </Button>
        </div>
      </div>
    </div>
  </div>
{/if}
