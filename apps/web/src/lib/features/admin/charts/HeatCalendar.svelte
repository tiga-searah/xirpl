<script lang="ts">
import {
  HEAT_BG,
  HEAT_TEXT,
  MONTHS,
  sameDay,
  WEEKDAYS,
} from '#lib/constants/habit-data.ts';
import { cn } from '#lib/utils.ts';

let {
  month,
  levels,
  selected,
  onSelect,
}: {
  month: Date;
  levels: Map<number, number>;
  selected: number | null;
  onSelect: (day: number) => void;
} = $props();

const today = new Date();
const year = $derived(month.getFullYear());
const mo = $derived(month.getMonth());
const total = $derived(new Date(year, mo + 1, 0).getDate());
const lead = $derived((new Date(year, mo, 1).getDay() + 6) % 7);
</script>

<div>
  <div class="mb-2 grid grid-cols-7 gap-2">
    {#each WEEKDAYS as d (d)}
      <abbr
        title={d}
        class="text-center text-xs font-medium text-muted-foreground no-underline"
      >
        {d[0]}
      </abbr>
    {/each}
  </div>
  <div class="grid grid-cols-7 gap-2">
    {#each Array.from({ length: lead }, (_, i) => i) as i (`lead-${i}`)}
      <span></span>
    {/each}
    {#each Array.from({ length: total }, (_, i) => i + 1) as day (day)}
      {@const cell = new Date(year, mo, day)}
      {@const future = cell > today && !sameDay(cell, today)}
      {@const lvl = levels.get(day) ?? 0}
      {@const disabled = future || !levels.has(day)}
      <button
        type="button"
        {disabled}
        onclick={() => onSelect(day)}
        aria-label={`${day} ${MONTHS[mo]}, ${lvl} dari 4 modul selesai`}
        aria-pressed={selected === day}
        class={cn(
          'flex aspect-square items-center justify-center rounded-lg text-sm font-medium transition-colors',
          disabled
            ? 'cursor-not-allowed text-muted-foreground/40'
            : cn('cursor-pointer', HEAT_BG[lvl], HEAT_TEXT[lvl]),
          sameDay(cell, today) &&
            'ring-2 ring-orange-400 ring-offset-2 ring-offset-background',
          selected === day &&
            !sameDay(cell, today) &&
            'ring-2 ring-ring ring-offset-2 ring-offset-background dark:ring-ring',
        )}
      >
        {day}
      </button>
    {/each}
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
</div>
