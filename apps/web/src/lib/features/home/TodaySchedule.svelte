<script lang="ts">
import CheckIcon from '@lucide/svelte/icons/check';
import ClockIcon from '@lucide/svelte/icons/clock';
import MapPinIcon from '@lucide/svelte/icons/map-pin';
import SectionHeader from '#lib/components/shared/SectionHeader.svelte';
import XiRplMascot from '#lib/components/shared/XiRplMascot.svelte';
import { Skeleton } from '#lib/components/ui/skeleton/index.ts';
import {
  calculateLessonProgress,
  formatIndonesianDate,
  resolveTodaySchedule,
} from '#lib/features/home/today-schedule.ts';
import { cn } from '#lib/utils.ts';

// The date is computed client-side only, so the server render never differs from the client.
let now = $state<Date | null>(null);

$effect(() => {
  now = new Date();
  const timer = setInterval(() => {
    now = new Date();
  }, 60_000);
  return () => clearInterval(timer);
});

const schedule = $derived(now ? resolveTodaySchedule(now) : null);
const isToday = $derived(schedule ? schedule.isToday : true);
const lessons = $derived(schedule?.daySchedule ?? null);
const clock = $derived(schedule?.clock ?? null);
</script>

<section id="today-schedule" class="scroll-mt-20">
  <SectionHeader
    title={isToday ? 'Jadwal Hari Ini' : 'Jadwal Besok'}
    desc={schedule ? formatIndonesianDate(schedule.shownDate) : 'Memuat hari ini...'}
  />

  {#if !now}
    <div class="flex flex-col gap-3">
      {#each [0, 1, 2] as i (i)}
        <Skeleton class="h-20 rounded-3xl" />
      {/each}
    </div>
  {:else if lessons?.lessons.length}
    <ol class="flex flex-col gap-3">
      {#each lessons.lessons as l, i (l.time)}
        {@const active =
          isToday && !!clock && clock >= l.startTime && clock <= l.endTime}
        {@const done = isToday && !!clock && clock > l.endTime}
        {@const pct =
          active && clock
            ? calculateLessonProgress(l.startTime, l.endTime, clock)
            : 0}
        <li
          class={cn(
            'schedule-item bg-card duo-card duo-press flex flex-col gap-3 rounded-2xl border-l-[10px] p-4 sm:p-5',
            l.color,
            active &&
              'bg-pastel-blue/50 [--duo-depth:6px] dark:bg-blue-500/15',
            done && 'opacity-55',
          )}
          style="--delay: {i * 50}ms"
        >
          <div
            class="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between"
          >
            <div class="flex min-w-0 flex-1 items-start gap-3.5 sm:items-center">
              <span
                class="text-brand-navy w-20 shrink-0 font-mono text-sm font-extrabold tabular-nums sm:w-24 sm:text-base dark:text-white"
              >
                {l.startTime}
                <span
                  class="text-muted-foreground block font-sans text-xs font-bold"
                >
                  {l.endTime}
                </span>
              </span>
              <div class="flex min-w-0 flex-1 flex-col">
                <span
                  class="text-base leading-tight font-extrabold sm:leading-normal md:text-lg"
                >
                  {l.subject}
                </span>
                <span
                  class="text-muted-foreground text-xs leading-tight font-medium sm:text-sm sm:leading-normal"
                >
                  {l.teacher}
                </span>
              </div>
            </div>

            <div
              class="flex shrink-0 flex-wrap items-center gap-2 sm:self-center"
            >
              {#if l.room}
                <span
                  class="bg-secondary text-secondary-foreground border-border flex shrink-0 items-center gap-1 rounded-full border-2 px-3 py-1 text-xs font-extrabold uppercase"
                >
                  <MapPinIcon class="size-3.5" /> {l.room}
                </span>
              {/if}
              {#if active}
                <span
                  class="bg-brand-blue duo-card flex shrink-0 items-center gap-1 rounded-full border-transparent px-3 py-1 text-xs font-extrabold tracking-wide text-[var(--brand-primary-fg)] uppercase [--duo-depth:3px] [--duo-shade:var(--brand-primary-shadow)]"
                >
                  <ClockIcon class="size-3.5" /> Sekarang
                </span>
              {/if}
              {#if done}
                <span
                  title="Sudah selesai"
                  class="bg-pastel-green flex size-7 shrink-0 items-center justify-center rounded-full border-2 border-emerald-500 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
                >
                  <CheckIcon class="size-4" strokeWidth={3} />
                  <span class="sr-only">Sudah selesai</span>
                </span>
              {/if}
            </div>
          </div>

          {#if active}
            <span
              class="bg-secondary border-border mt-0.5 h-2.5 w-full overflow-hidden rounded-full border-2 sm:h-3"
            >
              <span
                class="bg-brand-yellow block h-full rounded-full transition-[width] duration-500"
                style="width: {pct}%"
              ></span>
            </span>
          {/if}
        </li>
      {/each}
    </ol>
  {:else}
    <div
      class="border-border bg-card duo-card flex flex-col items-center gap-2 rounded-3xl px-6 py-10 text-center"
    >
      <XiRplMascot
        pose="sleep"
        size={180}
        class="h-auto w-full max-w-[180px]"
      />
      <p class="text-lg font-extrabold uppercase">
        Tidak ada jadwal hari ini.
      </p>
      <p class="text-muted-foreground text-sm font-medium">
        RPL tidur udah weekend, besok ngoding lagi.
      </p>
    </div>
  {/if}

  <a
    href="/schedules/subject"
    class="border-brand-blue/40 bg-card duo-card duo-press mt-5 inline-flex h-11 items-center rounded-2xl px-5 text-sm font-extrabold tracking-wide text-[var(--brand-ink)] uppercase"
  >
    Lihat jadwal lengkap →
  </a>
</section>

<style>
@keyframes schedule-enter {
  from {
    opacity: 0;
    translate: 0 12px;
  }
  to {
    opacity: 1;
    translate: 0 0;
  }
}

.schedule-item {
  animation: schedule-enter 0.35s cubic-bezier(0.16, 1, 0.3, 1) both;
  animation-delay: var(--delay, 0ms);
}
</style>
