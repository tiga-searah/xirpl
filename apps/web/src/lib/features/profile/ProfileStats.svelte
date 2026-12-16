<script lang="ts">
import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
import FlameIcon from '@lucide/svelte/icons/flame';
import TrendingUpIcon from '@lucide/svelte/icons/trending-up';
import TrophyIcon from '@lucide/svelte/icons/trophy';
import { Skeleton } from '#lib/components/ui/skeleton/index.ts';
import type { JournalRecap, StreakData } from '#lib/constants/habit-data.ts';

let {
  loading,
  streak,
  journalRecap = null,
  rank,
  totalStudents,
  pointsOverride = null,
  streakOverride = null,
}: {
  loading: boolean;
  streak: StreakData | null;
  journalRecap?: JournalRecap | null;
  rank: number | null;
  totalStudents: number;
  pointsOverride?: number | null;
  streakOverride?: number | null;
} = $props();

const perfectDays = $derived(
  (journalRecap?.scores ?? []).filter((s) => s.score === 100).length,
);
const totalPoints = $derived(
  pointsOverride ?? journalRecap?.total_score ?? 0,
);
const streakCount = $derived(streakOverride ?? streak?.streak ?? 0);
</script>

<section class="space-y-2.5">
  <div class="flex items-center justify-between gap-2">
    <h2 class="text-xs font-extrabold tracking-wider text-muted-foreground uppercase">
      Stats Habit
    </h2>
    <a
      href="/leaderboard"
      class="inline-flex items-center gap-0.5 text-xs font-bold text-(--brand-ink) hover:underline"
    >
      Lihat Leaderboard
      <ChevronRightIcon class="size-3.5" aria-hidden="true" />
    </a>
  </div>

  {#if loading}
    <Skeleton class="h-24 w-full rounded-2xl" />
  {:else}
    <div
      class="grid grid-cols-1 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card sm:grid-cols-3 sm:divide-x sm:divide-y-0"
    >
      <div class="p-4">
        <p class="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
          <TrophyIcon class="size-3.5 text-(--brand-ink)" aria-hidden="true" />
          Posisi Leaderboard
        </p>
        <p class="mt-1.5 font-display text-2xl font-extrabold tabular-nums text-foreground">
          {rank ? `#${rank}` : '—'}
          {#if rank && totalStudents > 0}
            <span class="text-xs font-semibold text-muted-foreground">/ {totalStudents}</span>
          {/if}
        </p>
        <p class="mt-0.5 text-[11px] text-muted-foreground">
          {totalPoints} poin
        </p>
      </div>

      <div class="p-4">
        <p class="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
          <FlameIcon class="size-3.5 text-amber-500" aria-hidden="true" />
          Streak Aktif
        </p>
        <p class="mt-1.5 font-display text-2xl font-extrabold tabular-nums text-foreground">
          {streakCount}
          <span class="text-xs font-semibold text-muted-foreground">hari</span>
        </p>
      </div>

      <div class="p-4">
        {#if journalRecap}
          <p class="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
            <TrendingUpIcon class="size-3.5 text-emerald-500" aria-hidden="true" />
            Rata-rata Habit
          </p>
          <p class="mt-1.5 font-display text-2xl font-extrabold tabular-nums text-foreground">
            {Math.round(journalRecap.average_score)}%
          </p>
          <p class="mt-0.5 text-[11px] text-muted-foreground">
            {perfectDays} hari sempurna
          </p>
        {:else}
          <p class="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
            <TrendingUpIcon class="size-3.5 text-emerald-500" aria-hidden="true" />
            Total Poin
          </p>
          <p class="mt-1.5 font-display text-2xl font-extrabold tabular-nums text-foreground">
            {totalPoints}
            <span class="text-xs font-semibold text-muted-foreground">poin</span>
          </p>
        {/if}
      </div>
    </div>
  {/if}
</section>
