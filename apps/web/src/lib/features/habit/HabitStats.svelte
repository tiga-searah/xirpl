<script lang="ts">
import InfoHint from '#lib/components/shared/InfoHint.svelte';
import StreakIcon from '#lib/components/shared/StreakIcon.svelte';
import TrendArea from '#lib/components/shared/TrendArea.svelte';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '#lib/components/ui/card/index.ts';
import {
  attendanceCopy,
  averageScore,
  dailySeries,
  EMPTY_MODULE_AVERAGES,
  MODULES,
  MONTHS,
  moduleStats,
  sameDay,
  toLocalDate,
  totalScore,
} from '#lib/constants/habit-data.ts';
import type { JournalRecap, StreakData } from '#lib/types/habit.ts';
import { cn } from '#lib/utils.ts';

let {
  month,
  recap,
  streak,
  onMonthChange,
}: {
  month: Date;
  recap: JournalRecap | null;
  streak: StreakData | null;
  onMonthChange: (d: Date) => void;
} = $props();

const scores = $derived(recap?.scores ?? []);
const series = $derived(dailySeries(scores));
const stats = $derived(
  moduleStats(recap?.average_score_each ?? EMPTY_MODULE_AVERAGES),
);
const perfect = $derived(scores.filter((s) => s.score === 100).length);
const copy = attendanceCopy(new Date());

const average = $derived(recap?.average_score ?? averageScore(scores));
const total = $derived(recap?.total_score ?? totalScore(scores));
const count = $derived(streak?.streak ?? 0);
const since = $derived(streak?.since ? toLocalDate(streak.since) : null);
const todayDone = $derived(!!since && sameDay(since, new Date()));
const atRisk = $derived(!todayDone && count > 0);
const streakState = $derived(
  todayDone && count > 0 ? 'active' : atRisk ? 'frozen' : 'dead',
);
</script>

<Card>
  <CardHeader class="flex flex-row items-start justify-between gap-3">
    <CardTitle
      class="text-lg font-semibold text-foreground dark:text-foreground"
    >
      Statistik
    </CardTitle>
    <select
      aria-label="Filter bulan"
      value={month.getMonth()}
      onchange={(e) =>
        onMonthChange(
          new Date(month.getFullYear(), Number(e.currentTarget.value), 1),
        )}
      class="cursor-pointer rounded-lg border border-border bg-card px-2 py-1 text-sm font-medium text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/50 dark:border-border dark:bg-secondary dark:text-foreground"
    >
      {#each MONTHS as n, i (n)}
        <option value={i}>
          {n}
        </option>
      {/each}
    </select>
  </CardHeader>

  <CardContent>
    <div class="mb-4 grid grid-cols-2 gap-3">
      <div class="rounded-xl border border-border/70 bg-card p-3 dark:border-border">
        <span class="text-2xl font-semibold tabular-nums text-foreground dark:text-foreground">
          {total}{' '}
          <span class="text-sm font-medium text-muted-foreground">
            poin
          </span>
        </span>
        <p class="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
          Total poin bulan ini
          <InfoHint
            label="Total poin bulan ini"
            text="Total akumulasi seluruh poin yang kamu kumpulkan di bulan ini. Maksimal 100 poin per hari. Di November semua poin dikali 1,5, jadi totalnya bisa melewati batas 30 hari x 100."
          />
        </p>
      </div>
      <div class="rounded-xl border border-border/70 bg-card p-3 dark:border-border">
        <span class="text-2xl font-semibold tabular-nums text-foreground dark:text-foreground">
          {average}%
        </span>
        <p class="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground">
          Rata-rata harian
          <InfoHint
            label="Rata-rata harian"
            text="Rata-rata ketuntasan per hari di bulan ini. Hari sempurna bernilai 100% (100 poin)."
          />
        </p>
      </div>
    </div>

    <TrendArea {series} height={150} name="Poin harian" />

    <div class="mt-7 border-t border-border/70 pt-5 dark:border-border">
      <div
        class={cn(
          'relative flex items-center justify-between gap-3 overflow-hidden rounded-xl p-3',
          streakState === 'active'
            ? 'bg-linear-to-r from-orange-50 to-amber-50 dark:from-orange-950/40 dark:to-amber-950/30'
            : streakState === 'frozen'
              ? 'bg-linear-to-r from-sky-50 to-cyan-50 dark:from-sky-950/40 dark:to-cyan-950/30'
              : 'bg-secondary dark:bg-secondary/40',
        )}
      >
        <div class="relative flex min-w-0 items-center gap-3">
          <div
            class={cn(
              'relative flex size-12 shrink-0 items-center justify-center rounded-xl',
              streakState === 'active'
                ? 'bg-amber-100/80 dark:bg-orange-500/20'
                : streakState === 'frozen'
                  ? 'bg-sky-100/80 dark:bg-sky-500/20'
                  : 'bg-secondary dark:bg-secondary',
            )}
          >
            <StreakIcon state={streakState} class="size-9" />
          </div>
          <div class="min-w-0">
            <p class="flex items-center gap-2 text-2xl leading-none font-semibold tabular-nums text-foreground dark:text-foreground">
              {count}{' '}
              <span class="text-sm font-medium text-muted-foreground">
                hari beruntun
              </span>
              <InfoHint
                label="Hari beruntun"
                text={`Jumlah hari berturut-turut kamu ${copy.verb.toLowerCase()}. Dihitung dari seluruh riwayat di server, bukan per bulan, jadi tidak ikut berubah saat kamu ganti bulan. Satu hari terlewat memutus hitungan.`}
              />
            </p>
            <p class="mt-1 text-xs leading-snug text-muted-foreground">
              {#if todayDone}
                Aman untuk hari ini
              {:else if atRisk}
                {copy.verb} sebelum {copy.deadline} agar streak tidak putus
              {:else}
                {copy.verb} sebelum {copy.deadline} untuk memulai streak
              {/if}
            </p>
          </div>
        </div>
      </div>

      <div class="mt-5 mb-3 flex items-baseline justify-between gap-2">
        <span class="flex items-center gap-2 text-sm font-semibold text-foreground dark:text-foreground">
          Konsistensi
          <InfoHint
            label="Konsistensi"
            text="Porsi hari di bulan ini yang keempat modulnya selesai semua. Hari yang cuma sebagian terisi tidak dihitung di sini."
          />
        </span>
        <span class="text-sm tabular-nums text-muted-foreground">
          {perfect} dari {scores.length} hari penuh
        </span>
      </div>

      <div class="flex items-center gap-3">
        <div class="h-2 flex-1 overflow-hidden rounded-full bg-secondary dark:bg-secondary">
          <div
            style:transform={`scaleX(${(recap?.rate ?? 0) / 100})`}
            class="h-full w-full origin-left rounded-full bg-linear-to-r from-emerald-400 to-emerald-600 transition-transform duration-500 ease-out"
          ></div>
        </div>
        <span class="text-sm font-semibold tabular-nums text-foreground dark:text-foreground">
          {recap?.rate ?? 0}%
        </span>
      </div>
    </div>

    <div class="mt-6 border-t border-border/70 pt-5 dark:border-border">
      <div class="mb-3 flex items-center gap-2">
        <span class="text-sm font-semibold text-foreground dark:text-foreground">
          Per modul
        </span>
        <InfoHint
          label="Per modul"
          text="Total perolehan poin tiap modul di bulan ini dibanding target maksimal. Kehadiran (30 poin/hari), Ibadah (20 poin/hari), Olahraga (25 poin/hari), dan Belajar (25 poin/hari)."
        />
      </div>
      <div class="grid grid-cols-2 gap-x-4 gap-y-2.5">
        {#each MODULES as mod (mod.key)}
          {@const days = Math.max(1, recap?.elapsed_days ?? scores.length)}
          {@const max = mod.max || 25}
          {@const target = days * max}
          {@const collected =
            recap?.total_score_each?.[mod.api] !== undefined
              ? recap.total_score_each[mod.api]
              : Math.round((stats[mod.key] ?? 0) * days)}
          {@const pct =
            target > 0
              ? Math.min(100, Math.round((collected / target) * 100))
              : 0}
          <div class="flex items-center gap-2">
            <span class={cn('size-2 shrink-0 rounded-full', mod.dot)}></span>
            <span class="text-sm text-muted-foreground dark:text-muted-foreground">
              {mod.label}
            </span>
            <span class="ml-auto text-sm font-semibold tabular-nums text-foreground dark:text-foreground">
              {collected}/{target} poin{' '}
              <span class="text-xs font-normal text-muted-foreground">
                ({pct}%)
              </span>
            </span>
          </div>
        {/each}
      </div>
    </div>
  </CardContent>
</Card>
