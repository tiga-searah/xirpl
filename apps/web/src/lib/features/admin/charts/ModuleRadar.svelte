<script lang="ts">
import { clientToSvgPoint } from '#lib/components/shared/svg-pointer.ts';
import type { ModuleKey } from '#lib/constants/habit-data.ts';
import {
  computeModuleProgress,
  computeRadarLayout,
  findNearestRadarAxis,
} from './chart-utils.ts';

let {
  stats,
  totals = undefined,
  days = 1,
  multiplier = 1,
  height = 220,
}: {
  stats: Record<ModuleKey, number>;
  totals?: Record<ModuleKey, number>;
  days?: number;
  multiplier?: number;
  height?: number;
} = $props();

let containerWidth = $state(0);
let hoveredIndex = $state<number | null>(null);

const items = $derived(computeModuleProgress(stats, totals, days, multiplier));

const layout = $derived(
  computeRadarLayout(items, containerWidth || 320, height),
);

const activeAxis = $derived(
  hoveredIndex !== null ? (layout.axes[hoveredIndex] ?? null) : null,
);

const tooltipStyle = $derived.by(() => {
  if (!activeAxis) return '';
  const alignRight = activeAxis.vx > layout.width * 0.6;
  const top = Math.max(4, Math.min(activeAxis.vy - 12, layout.height - 56));
  if (alignRight) {
    const right = Math.max(8, layout.width - activeAxis.vx + 12);
    return `top: ${top}px; right: ${right}px;`;
  }
  const left = Math.min(layout.width - 170, activeAxis.vx + 12);
  return `top: ${top}px; left: ${Math.max(8, left)}px;`;
});

function updateHover(clientX: number, clientY: number, target: SVGSVGElement) {
  const { x, y } = clientToSvgPoint(
    clientX,
    clientY,
    target.getBoundingClientRect(),
    layout.width,
    layout.height,
  );
  hoveredIndex = findNearestRadarAxis(layout, x, y);
}

function handlePointerMove(e: PointerEvent & { currentTarget: SVGSVGElement }) {
  updateHover(e.clientX, e.clientY, e.currentTarget);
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
    aria-label="Grafik radar ketuntasan modul"
    onpointermove={handlePointerMove}
    onpointerdown={handlePointerMove}
    onpointerleave={handlePointerLeave}
  >
    {#each layout.rings as ringPoints, i (i)}
      <polygon
        points={ringPoints}
        fill="none"
        class="stroke-border dark:stroke-border"
      />
    {/each}

    {#each layout.axes as axis (axis.item.key)}
      <line
        x1={layout.cx}
        y1={layout.cy}
        x2={axis.x2}
        y2={axis.y2}
        class="stroke-border dark:stroke-border"
      />
    {/each}

    <polygon
      points={layout.polygonPoints}
      stroke="#0ea5e9"
      stroke-width="2"
      fill="#0ea5e9"
      fill-opacity="0.28"
      stroke-linejoin="round"
    />

    {#each layout.axes as axis (axis.item.key)}
      <text
        x={axis.labelX}
        y={axis.labelY}
        text-anchor={axis.textAnchor}
        dominant-baseline={axis.dominantBaseline}
        font-size="11"
        fill="currentColor"
        class="text-muted-foreground"
      >
        {axis.item.label}
      </text>
    {/each}

    {#if activeAxis}
      <circle
        cx={activeAxis.vx}
        cy={activeAxis.vy}
        r="4.5"
        fill="#0ea5e9"
        stroke="var(--card)"
        stroke-width="2"
      />
    {/if}
  </svg>

  {#if activeAxis}
    <div
      style={tooltipStyle}
      class="border-border bg-card duo-card pointer-events-none absolute z-10 rounded-xl px-3 py-2 text-xs whitespace-nowrap"
    >
      <p class="mb-1 font-semibold text-foreground dark:text-foreground">
        {activeAxis.item.label}
      </p>
      <p class="flex items-center gap-1.5 text-muted-foreground dark:text-foreground">
        <span
          class="size-2 shrink-0 rounded-full"
          style:background="#0ea5e9"
        ></span>
        Ketuntasan:
        <span class="font-semibold tabular-nums text-foreground dark:text-foreground">
          {activeAxis.item.collected}/{activeAxis.item.target} poin ({activeAxis.item.value}%)
        </span>
      </p>
    </div>
  {/if}
</div>
