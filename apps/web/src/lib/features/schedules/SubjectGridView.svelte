<script lang="ts">
import MapPin from '@lucide/svelte/icons/map-pin';
import {
  type Day,
  TIMETABLE_PERIODS,
  timetableCells,
} from '#lib/constants/subject-schedule.ts';
import { cn } from '#lib/utils.ts';

let { scheduleData }: { scheduleData: Day[] } = $props();

const PERIODS = Array.from({ length: TIMETABLE_PERIODS }, (_, i) => i + 1);
</script>

<!-- Class-board-style timetable: rows = days, columns = periods. -->
<div
  class="border-border bg-card duo-card hidden overflow-hidden rounded-3xl md:block"
>
  <table class="w-full table-fixed border-collapse">
    <caption class="sr-only">
      Jadwal pelajaran satu minggu, baris hari dan kolom jam pelajaran
    </caption>
    <thead>
      <tr>
        <th
          class="border-border bg-secondary text-muted-foreground w-24 border-b-2 p-3 text-xs font-extrabold tracking-widest uppercase"
        >
          Hari
        </th>
        {#each PERIODS as p (p)}
          <th
            scope="col"
            class="border-border bg-secondary text-foreground border-b-2 border-l-2 p-3 text-base font-extrabold tabular-nums"
          >
            {p}
          </th>
        {/each}
      </tr>
    </thead>
    <tbody>
      {#each scheduleData as day, dayIndex (day.name)}
        <!-- The last row doesn't need a bottom border; the card edge covers it. -->
        {@const rowLine = dayIndex < scheduleData.length - 1 && 'border-b-2'}
        <tr class="grid-row" style="--delay: {dayIndex * 60}ms">
          <th
            scope="row"
            class={cn(
              'border-border bg-pastel-blue text-brand-navy p-3 text-left text-lg font-extrabold tracking-wide uppercase dark:bg-blue-500/20 dark:text-white',
              rowLine,
            )}
          >
            {day.name}
          </th>
          {#each timetableCells(day.lessons) as cell (cell.period)}
            {#if cell.lesson}
              <td
                colspan={cell.span}
                class={cn(
                  'border-border border-l-2 p-2 align-top',
                  cell.lesson.bg,
                  rowLine,
                )}
              >
                <p
                  class="text-center text-sm leading-tight font-extrabold text-balance text-black"
                >
                  {cell.lesson.subject}
                </p>
                <p
                  class="mt-1 text-center text-[11px] leading-tight font-bold text-balance text-black"
                >
                  {cell.lesson.teacher}
                </p>
                {#if cell.lesson.room}
                  <p
                    class="mt-2 flex items-center gap-1 text-[10px] font-extrabold text-black uppercase"
                  >
                    <MapPin class="size-2.5 shrink-0" />
                    {cell.lesson.room}
                  </p>
                {/if}
              </td>
            {:else}
              <td
                class={cn(
                  'border-border bg-secondary/40 border-l-2',
                  rowLine,
                )}
              ></td>
            {/if}
          {/each}
        </tr>
      {/each}
    </tbody>
  </table>
</div>

<!-- Mobile: an 11-column table is unreadable, so stack it per day. -->
<div class="flex flex-col gap-5 md:hidden">
  {#each scheduleData as day, dayIndex (day.name)}
    <section
      class="grid-card border-border bg-card duo-card flex flex-col gap-3 rounded-3xl p-3"
      style="--delay: {dayIndex * 60}ms"
    >
      <div
        class="bg-pastel-blue border-border flex items-baseline justify-between rounded-2xl border-2 px-4 py-3 dark:bg-blue-500/15"
      >
        <h3
          class="text-brand-navy text-lg font-extrabold tracking-widest uppercase dark:text-white"
        >
          {day.name}
        </h3>
      </div>

      {#each day.lessons as lesson (lesson.time)}
        <div
          class={cn(
            'bg-card duo-card flex flex-col gap-3 rounded-2xl border-l-[10px] p-4',
            lesson.color,
          )}
        >
          <div class="flex items-center gap-3.5">
            <span
              class="text-brand-navy w-20 shrink-0 font-mono text-sm font-extrabold tabular-nums dark:text-white"
            >
              {lesson.startTime}
              <span
                class="text-muted-foreground block font-sans text-xs font-bold"
              >
                {lesson.endTime}
              </span>
            </span>
            <div class="flex min-w-0 flex-1 flex-col">
              <span class="text-base leading-tight font-extrabold">
                {lesson.subject}
              </span>
              <span
                class="text-muted-foreground text-xs leading-tight font-medium sm:text-sm"
              >
                {lesson.teacher}
              </span>
            </div>
            {#if lesson.room}
              <span
                class="bg-secondary text-secondary-foreground border-border flex shrink-0 items-center gap-1 rounded-full border-2 px-3 py-1 text-xs font-extrabold uppercase"
              >
                <MapPin class="size-3.5" /> {lesson.room}
              </span>
            {/if}
          </div>
        </div>
      {/each}
    </section>
  {/each}
</div>

<style>
@keyframes grid-row-enter {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes grid-card-enter {
  from {
    opacity: 0;
    transform: translateY(12px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.grid-row {
  animation: grid-row-enter 0.35s ease-out both;
  animation-delay: var(--delay, 0ms);
}

.grid-card {
  animation: grid-card-enter 0.35s ease-out both;
  animation-delay: var(--delay, 0ms);
}
</style>
