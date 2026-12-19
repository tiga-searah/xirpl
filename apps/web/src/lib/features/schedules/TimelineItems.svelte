<script lang="ts">
import IconCheck from '@tabler/icons-svelte-runes/icons/check';
import IconClock from '@tabler/icons-svelte-runes/icons/clock';
import IconMapPin from '@tabler/icons-svelte-runes/icons/map-pin';
import IconUsers from '@tabler/icons-svelte-runes/icons/users';
import type { Lesson, TimeSlot } from '#lib/types/schedule.ts';
import type { TimelineItem } from '#lib/features/schedules/timeline.ts';
import { cn } from '#lib/utils.ts';

let {
  item,
  index,
  isActive,
  isPassed,
  countdown = null,
}: {
  item: TimelineItem;
  index: number;
  isActive: boolean;
  isPassed: boolean;
  countdown?: string | null;
} = $props();

// The "slab" style is shared by all three timeline item types.
const NODE =
  'absolute top-2 left-3 z-10 flex h-8 w-8 items-center justify-center rounded-full border-4 transition-colors md:left-4 md:h-10 md:w-10';

const nodeState = $derived(
  isPassed
    ? 'border-pastel-green bg-emerald-500 text-white'
    : isActive
      ? 'border-pastel-yellow bg-brand-yellow text-brand-navy'
      : 'border-border bg-secondary text-muted-foreground',
);

const CARD = 'group border-border bg-card duo-card rounded-3xl p-5 md:p-6';

const cardState = $derived(
  cn(
    isActive && 'border-brand-blue bg-pastel-blue/40 dark:bg-blue-500/15',
    isPassed && 'opacity-50',
  ),
);
</script>

{#if item.type === 'break'}
  {@const breakItem = item.data as TimeSlot}
  <div
    class="timeline-item relative pl-14 md:pl-20"
    style="--delay: {150 + index * 50}ms"
  >
    <!-- Status Node -->
    <div class={cn(NODE, nodeState)}>
      {#if isPassed}
        <IconCheck class="h-6 w-6" stroke={3} />
      {:else}
        <div class="bg-muted-foreground h-2 w-2 rounded-full opacity-60"></div>
      {/if}
    </div>

    <div
      class={cn(
        CARD,
        'bg-secondary p-4',
        isActive &&
          'border-brand-yellow bg-pastel-yellow dark:bg-amber-400/15',
        isPassed && 'opacity-50',
      )}
    >
      <div
        class="flex flex-col justify-between gap-4 sm:flex-row sm:items-center"
      >
        <div class="flex items-center gap-4">
          <div
            class="bg-pastel-green border-border flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 text-xs font-medium text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              width="19"
              height="19"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              style="opacity: 0.9"
              class="h-5 w-5"
            >
              <path
                fill="none"
                d="M6 16h4l-4 4h4M4 4h7l-7 8h7m3-3h6l-6 6h6"
              />
            </svg>
          </div>
          <div>
            <div class="text-muted-foreground text-xs font-medium tabular-nums">
              {breakItem.start} - {breakItem.end}
            </div>
            <h3 class="text-foreground text-lg font-semibold">
              {breakItem.period}
            </h3>
          </div>
        </div>
        {#if isActive}
          <div
            class="bg-brand-yellow text-brand-navy duo-card flex h-10 items-center gap-2 rounded-full border-transparent px-4 text-xs font-medium [--duo-depth:3px] [--duo-shade:#e0a800]"
          >
            <span class="bg-brand-navy h-2 w-2 rounded-full"></span>
            Saatnya Istirahat
          </div>
        {/if}
      </div>
    </div>
  </div>
{:else if item.type === 'event'}
  {@const eventItem = item.data as TimeSlot}
  <div
    class="timeline-item relative pl-14 md:pl-20"
    style="--delay: {150 + index * 50}ms"
  >
    <!-- Status Node -->
    <div class={cn(NODE, nodeState)}>
      {#if isPassed}
        <IconCheck class="h-6 w-6" stroke={3} />
      {:else if isActive}
        <IconClock class="h-6 w-6" stroke={3} />
      {:else}
        <div class="bg-muted-foreground h-2 w-2 rounded-full opacity-60"></div>
      {/if}
    </div>

    <div class={cn(CARD, cardState)}>
      <div
        class="mb-4 flex flex-col justify-between gap-4 md:flex-row md:items-start"
      >
        <div class="flex-1">
          <div class="text-muted-foreground mb-1 text-xs font-medium tabular-nums">
            {eventItem.start} - {eventItem.end}
          </div>
          <h3 class="text-foreground mb-2 text-2xl font-semibold">
            {eventItem.period}
          </h3>
          <p class="text-muted-foreground flex items-center gap-2 font-medium">
            <IconUsers class="h-5 w-5" />
            Guru Pengampu Jam Ke-1
          </p>
        </div>
      </div>

      <div class="flex items-center gap-3">
        <div
          class="bg-secondary text-muted-foreground border-border rounded-full border-2 px-3 py-1.5 text-xs font-medium"
        >
          Jam 0
        </div>
      </div>
    </div>
  </div>
{:else}
  {@const lesson = item.data as Lesson}
  <div
    class="timeline-item relative pl-14 md:pl-20"
    style="--delay: {150 + index * 50}ms"
  >
    <!-- Status Node -->
    <div class={cn(NODE, nodeState)}>
      {#if isPassed}
        <IconCheck class="h-6 w-6" stroke={3} />
      {:else if isActive}
        <IconClock class="h-6 w-6" stroke={3} />
      {:else}
        <div class="bg-muted-foreground h-2 w-2 rounded-full opacity-60"></div>
      {/if}
    </div>

    <div class={cn(CARD, cardState)}>
      <div
        class="mb-4 flex flex-col justify-between gap-4 md:flex-row md:items-start"
      >
        <div class="flex-1">
          <div class="text-muted-foreground mb-1 text-xs font-medium tabular-nums">
            {lesson.startTime} - {lesson.endTime}
          </div>
          <h3 class="text-foreground mb-2 text-2xl font-semibold">
            {lesson.subject}
          </h3>
          <p class="text-muted-foreground flex items-center gap-2 font-medium">
            <IconUsers class="h-5 w-5" />
            {lesson.teacher}
          </p>
        </div>

        {#if countdown}
          <div
            class="bg-brand-yellow text-brand-navy duo-card shrink-0 rounded-2xl border-transparent p-4 [--duo-shade:#e0a800]"
          >
            <div class="text-xs font-medium opacity-80">
              Berakhir Dalam
            </div>
            <div class="text-xl font-semibold tabular-nums">{countdown}</div>
          </div>
        {/if}
      </div>

      <div class="flex items-center gap-3">
        <div
          class="bg-secondary text-muted-foreground border-border rounded-full border-2 px-3 py-1.5 text-xs font-medium tabular-nums"
        >
          {item.displayTime || lesson.time}
        </div>
        {#if lesson.room}
          <div
            class="bg-pastel-blue text-brand-blue border-brand-blue/30 flex items-center gap-2 rounded-full border-2 px-3 py-1.5 text-xs font-medium dark:bg-blue-500/20 dark:text-blue-200"
          >
            <IconMapPin class="h-4 w-4" />
            {lesson.room}
          </div>
        {/if}
      </div>
    </div>
  </div>
{/if}

<style>
@keyframes timeline-enter {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.timeline-item {
  animation: timeline-enter 0.35s cubic-bezier(0.22, 1, 0.36, 1) both;
  animation-delay: var(--delay, 150ms);
}
</style>
