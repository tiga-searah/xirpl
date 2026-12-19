<script lang="ts">
import IconChevronLeft from '@tabler/icons-svelte-runes/icons/chevron-left';
import IconChevronRight from '@tabler/icons-svelte-runes/icons/chevron-right';
import InfoHint from '#lib/components/shared/InfoHint.svelte';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '#lib/components/ui/card/index.ts';
import {
  HEAT_BG,
  HEAT_TEXT,
  MONTHS,
  sameDay,
  WEEKDAYS,
} from '#lib/constants/habit-data.ts';
import { cn } from '#lib/utils.ts';

let {
  selected,
  month,
  levels,
  onSelect,
  onMonthChange,
}: {
  selected: Date;
  month: Date;
  levels: Map<number, number>;
  onSelect: (d: Date) => void;
  onMonthChange: (d: Date) => void;
} = $props();

let dir = $state(1);
const today = new Date();

const year = $derived(month.getFullYear());
const mo = $derived(month.getMonth());
const total = $derived(new Date(year, mo + 1, 0).getDate());
const lead = $derived((new Date(year, mo, 1).getDay() + 6) % 7);

function step(delta: number) {
  dir = delta;
  onMonthChange(new Date(year, mo + delta, 1));
}
</script>

<Card>
  <CardHeader class="flex flex-row items-center justify-between gap-2">
    <div class="flex items-center gap-1.5">
      {#key `${year}-${mo}`}
        <div class="cal-title-enter">
          <CardTitle
            class="text-lg font-semibold text-foreground dark:text-foreground"
          >
            {MONTHS[mo]}{' '}
            <span class="font-normal text-muted-foreground">{year}</span>
          </CardTitle>
        </div>
      {/key}
      <InfoHint
        label="Kalender"
        text="Tiap kotak adalah satu hari, makin hijau berarti makin tinggi perolehan poin dari total 100 poin. Klik satu tanggal untuk melihat catatannya. Tanggal selain hari ini hanya bisa dibaca."
      />
    </div>
    <div class="flex gap-1">
      <button
        type="button"
        aria-label="Bulan sebelumnya"
        onclick={() => step(-1)}
        class="flex size-8 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground dark:hover:bg-secondary dark:hover:text-foreground"
      >
        <IconChevronLeft class="size-5" />
      </button>
      <button
        type="button"
        aria-label="Bulan berikutnya"
        onclick={() => step(1)}
        class="flex size-8 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground dark:hover:bg-secondary dark:hover:text-foreground"
      >
        <IconChevronRight class="size-5" />
      </button>
    </div>
  </CardHeader>

  <CardContent>
    <div class="mb-2 grid grid-cols-7 gap-2.5">
      {#each WEEKDAYS as d (d)}
        <abbr
          title={d}
          class="text-center text-xs font-medium text-muted-foreground no-underline"
        >
          {d[0]}
        </abbr>
      {/each}
    </div>

    <div class="-m-1 overflow-hidden p-1">
      {#key `${year}-${mo}`}
        <div
          class="cal-grid-enter grid grid-cols-7 gap-2.5"
          style="--cal-dir: {dir}"
        >
          {#each Array.from({ length: lead }, (_, i) => i) as i (`lead-${i}`)}
            <span></span>
          {/each}
          {#each Array.from({ length: total }, (_, i) => i + 1) as day (day)}
            {@const cell = new Date(year, mo, day)}
            {@const future = cell > today && !sameDay(cell, today)}
            {@const lvl = levels.get(day) ?? 0}
            <button
              type="button"
              disabled={future}
              aria-label={`${day} ${MONTHS[mo]}, ${lvl} dari 4 modul selesai`}
              aria-current={sameDay(cell, today) ? 'date' : undefined}
              onclick={() => onSelect(cell)}
              class={cn(
                'flex aspect-square items-center justify-center rounded-lg text-sm font-medium tabular-nums transition-colors',
                future
                  ? 'cursor-not-allowed text-muted-foreground/40'
                  : cn('cursor-pointer', HEAT_BG[lvl], HEAT_TEXT[lvl]),
                sameDay(cell, today) &&
                  'ring-2 ring-orange-400 ring-offset-2 ring-offset-background',
                sameDay(cell, selected) &&
                  !sameDay(cell, today) &&
                  'ring-2 ring-ring ring-offset-2 ring-offset-background dark:ring-ring',
              )}
            >
              {day}
            </button>
          {/each}
        </div>
      {/key}
    </div>

    <div class="mt-4 flex items-center justify-end gap-1.5 text-xs text-muted-foreground">
      <span>Sedikit</span>
      {#each HEAT_BG as c, i (c)}
        <span
          title={`${i} modul selesai`}
          class={cn('size-3 rounded-sm', c)}
        ></span>
      {/each}
      <span>Banyak</span>
    </div>
  </CardContent>
</Card>

<style>
@keyframes cal-title-in {
  from {
    opacity: 0;
    transform: translateY(4px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes cal-grid-in {
  from {
    opacity: 0;
    transform: translateX(calc(var(--cal-dir, 1) * 24px));
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}

.cal-title-enter {
  animation: cal-title-in 0.25s cubic-bezier(0.22, 1, 0.36, 1) both;
}

.cal-grid-enter {
  animation: cal-grid-in 0.28s cubic-bezier(0.22, 1, 0.36, 1) both;
}
</style>
