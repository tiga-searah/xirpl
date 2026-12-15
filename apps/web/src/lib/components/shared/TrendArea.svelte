<script lang="ts">
import { clientToSvgPoint } from './svg-pointer.ts';
import {
  computeTrendLayout,
  findNearestPointIndex,
  type TrendPoint,
} from './trend-area.ts';

let {
  series,
  height = 220,
  color = '#10b981',
  name = 'Rata-rata kelas',
}: {
  series: TrendPoint[];
  height?: number;
  color?: string;
  name?: string;
} = $props();

const uid = $props.id();
const gradientId = `trend-area-grad-${uid}`;

let containerWidth = $state(0);
let hoveredIndex = $state<number | null>(null);

const layout = $derived(
  series.length >= 2
    ? computeTrendLayout(series, containerWidth || 320, height)
    : null,
);

const activePoint = $derived(
  layout && hoveredIndex !== null
    ? (layout.points[hoveredIndex] ?? null)
    : null,
);

const tooltipStyle = $derived.by(() => {
  if (!layout || !activePoint) return '';
  const alignRight = activePoint.x > layout.width * 0.65;
  const top = Math.max(4, Math.min(activePoint.y - 12, layout.height - 56));
  if (alignRight) {
    const right = Math.max(8, layout.width - activePoint.x + 12);
    return `top: ${top}px; right: ${right}px;`;
  }
  const left = Math.min(layout.width - 140, activePoint.x + 12);
  return `top: ${top}px; left: ${Math.max(8, left)}px;`;
});

function updateHoverFromClientX(clientX: number, target: SVGSVGElement) {
  if (!layout) return;
  const { x } = clientToSvgPoint(
    clientX,
    0,
    target.getBoundingClientRect(),
    layout.width,
    layout.height,
  );
  hoveredIndex = findNearestPointIndex(layout.points, x);
}

function handlePointerMove(e: PointerEvent & { currentTarget: SVGSVGElement }) {
  updateHoverFromClientX(e.clientX, e.currentTarget);
}

function handlePointerLeave() {
  hoveredIndex = null;
}
</script>

{#if series.length < 2}
  <p
    style:height={`${height}px`}
    class="flex items-center justify-center rounded-xl bg-secondary text-sm text-muted-foreground dark:bg-secondary/40"
  >
    Belum cukup data untuk bulan ini.
  </p>
{:else if layout}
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
      aria-label={`Grafik tren ${name}`}
      onpointermove={handlePointerMove}
      onpointerdown={handlePointerMove}
      onpointerleave={handlePointerLeave}
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color={color} stop-opacity="0.35" />
          <stop offset="100%" stop-color={color} stop-opacity="0" />
        </linearGradient>
      </defs>

      <!-- Horizontal gridlines + Y-axis labels -->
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

      <!-- X-axis day ticks -->
      {#each layout.xTicks as tick (tick.day)}
        <text
          x={tick.x}
          y={layout.plot.bottom + 15}
          text-anchor="middle"
          font-size="11"
          fill="currentColor"
          class="text-muted-foreground tabular-nums"
        >
          {tick.day}
        </text>
      {/each}

      <!-- Area & line -->
      <path d={layout.areaPath} fill={`url(#${gradientId})`} />
      <path
        d={layout.linePath}
        fill="none"
        stroke={color}
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
      />

      <!-- Hover crosshair + active point -->
      {#if activePoint}
        <line
          x1={activePoint.x}
          x2={activePoint.x}
          y1={layout.plot.top}
          y2={layout.plot.bottom}
          stroke={color}
          stroke-width="1"
          stroke-dasharray="4 4"
        />
        <circle
          cx={activePoint.x}
          cy={activePoint.y}
          r="4.5"
          fill={color}
          stroke="var(--card)"
          stroke-width="2"
        />
      {/if}

      <!-- Transparent hit target across plot area -->
      <rect
        x={layout.plot.left}
        y={layout.plot.top}
        width={layout.plot.width}
        height={layout.plot.height}
        fill="transparent"
        class="cursor-crosshair"
      />
    </svg>

    {#if activePoint}
      <div
        style={tooltipStyle}
        class="border-border bg-card duo-card pointer-events-none absolute z-10 rounded-xl px-3 py-2 text-xs whitespace-nowrap"
      >
        <p class="mb-1 font-semibold text-foreground dark:text-foreground">
          Tgl {activePoint.day}
        </p>
        <p class="flex items-center gap-1.5 text-muted-foreground dark:text-foreground">
          <span
            class="size-2 shrink-0 rounded-full"
            style:background={color}
          ></span>
          {name}:
          <span class="font-semibold tabular-nums text-foreground dark:text-foreground">
            {activePoint.value}%
          </span>
        </p>
      </div>
    {/if}
  </div>
{/if}
