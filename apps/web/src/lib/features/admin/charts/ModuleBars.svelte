<script lang="ts">
import { clientToSvgPoint } from '#lib/components/shared/svg-pointer.ts';
import type { ModuleKey } from '#lib/constants/habit-data.ts';
import {
  computeBarChartLayout,
  computeModuleProgress,
  findBarIndexAtX,
} from './chart-utils.ts';

let {
  stats,
  totals = undefined,
  days = 1,
  studentCount = 1,
  height = 220,
}: {
  stats: Record<ModuleKey, number>;
  totals?: Record<ModuleKey, number>;
  days?: number;
  studentCount?: number;
  height?: number;
} = $props();

let containerWidth = $state(0);
let hoveredIndex = $state<number | null>(null);

const progress = $derived(
  computeModuleProgress(stats, totals, days, studentCount),
);

const layout = $derived(
  computeBarChartLayout(
    progress.map((p) => ({
      label: p.label,
      value: p.collected,
      color: p.fill,
    })),
    containerWidth || 320,
    height,
    { marginLeft: 42, allowDecimals: false },
  ),
);

const activeBar = $derived(
  hoveredIndex !== null ? (layout.bars[hoveredIndex] ?? null) : null,
);

const activeItem = $derived(
  hoveredIndex !== null ? (progress[hoveredIndex] ?? null) : null,
);

const tooltipStyle = $derived.by(() => {
  if (!activeBar) return '';
  const alignRight = activeBar.centerX > layout.width * 0.6;
  const top = Math.max(4, Math.min(activeBar.y - 12, layout.height - 56));
  if (alignRight) {
    const right = Math.max(8, layout.width - activeBar.centerX + 12);
    return `top: ${top}px; right: ${right}px;`;
  }
  const left = Math.min(layout.width - 170, activeBar.centerX + 12);
  return `top: ${top}px; left: ${Math.max(8, left)}px;`;
});

function updateHover(clientX: number, target: SVGSVGElement) {
  const { x } = clientToSvgPoint(
    clientX,
    0,
    target.getBoundingClientRect(),
    layout.width,
    layout.height,
  );
  hoveredIndex = findBarIndexAtX(layout.bars, x);
}

function handlePointerMove(e: PointerEvent & { currentTarget: SVGSVGElement }) {
  updateHover(e.clientX, e.currentTarget);
}

function handlePointerLeave() {
  hoveredIndex = null;
}
</script>

<div
  bind:clientWidth={containerWidth}
  style:height={`${height}px`}
  class="relative w-full select-none"
>
  <svg
    width="100%"
    {height}
    viewBox={`0 0 ${layout.width} ${layout.height}`}
    class="overflow-visible"
    role="img"
    aria-label="Grafik total poin per modul"
    onpointermove={handlePointerMove}
    onpointerdown={handlePointerMove}
    onpointerleave={handlePointerLeave}
  >
    {#each layout.yTicks as tick (tick.value)}
      <line
        x1={layout.plot.left}
        x2={layout.plot.right}
        y1={tick.y}
        y2={tick.y}
        stroke-dasharray="3 3"
        class="stroke-border dark:stroke-border"
      />
      <text
        x={layout.plot.left - 6}
        y={tick.y + 3.5}
        text-anchor="end"
        font-size="11"
        fill="currentColor"
        class="text-muted-foreground tabular-nums"
      >
        {tick.value}
      </text>
    {/each}

    {#each layout.bars as bar (bar.label)}
      {#if bar.path}
        <path
          d={bar.path}
          fill={bar.color}
          opacity={hoveredIndex === null || hoveredIndex === bar.index ? 1 : 0.72}
        />
      {/if}
      <text
        x={bar.centerX}
        y={layout.plot.bottom + 15}
        text-anchor="middle"
        font-size="11"
        fill="currentColor"
        class="text-muted-foreground"
      >
        {bar.label}
      </text>
    {/each}
  </svg>

  {#if activeBar && activeItem}
    <div
      style={tooltipStyle}
      class="border-border bg-card duo-card pointer-events-none absolute z-10 rounded-xl px-3 py-2 text-xs whitespace-nowrap"
    >
      <p class="mb-1 font-semibold text-foreground dark:text-foreground">
        {activeItem.label}
      </p>
      <p class="flex items-center gap-1.5 text-muted-foreground dark:text-foreground">
        <span
          class="size-2 shrink-0 rounded-full"
          style:background={activeItem.fill}
        ></span>
        Total poin:
        <span class="font-semibold tabular-nums text-foreground dark:text-foreground">
          {activeItem.collected}/{activeItem.target} poin ({activeItem.pct}%)
        </span>
      </p>
    </div>
  {/if}
</div>
