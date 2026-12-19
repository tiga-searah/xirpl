<script lang="ts">
import IconBook from '@tabler/icons-svelte-runes/icons/book';
import IconCalendar from '@tabler/icons-svelte-runes/icons/calendar';
import IconClock from '@tabler/icons-svelte-runes/icons/clock';
import IconSchool from '@tabler/icons-svelte-runes/icons/school';
import IconGridDots from '@tabler/icons-svelte-runes/icons/grid-dots';
import IconLayoutList from '@tabler/icons-svelte-runes/icons/layout-list';
import IconUsers from '@tabler/icons-svelte-runes/icons/users';
import { SITE_NAME } from '@xirpl/shared';
import PageHero from '#lib/components/shared/PageHero.svelte';
import { canManageSchedules } from '#lib/constants/habit-admin.ts';
import { scheduleData, WEEKDAY_NAMES } from '#lib/constants/subject-schedule.ts';
import type { Lesson, TimeSlot } from '#lib/types/schedule.ts';
import AdminSchedules from '#lib/features/admin/AdminSchedules.svelte';
import StatCard from '#lib/features/schedules/StatCard.svelte';
import SubjectGridView from '#lib/features/schedules/SubjectGridView.svelte';
import TimelineItems from '#lib/features/schedules/TimelineItems.svelte';
import {
  buildTimelineItems,
  formatCountdown,
  getBellScheduleForDay,
  getScheduleStats,
} from '#lib/features/schedules/timeline.ts';
import WeekendView from '#lib/features/schedules/WeekendView.svelte';
import { cn } from '#lib/utils.ts';
import { page } from '$app/state';

let { data } = $props();

const isManage = $derived(
  canManageSchedules(data.user?.role) &&
    page.url.searchParams.get('mode') === 'manage',
);

let currentTime = $state<Date | null>(null);
let currentDay = $state(0);
let viewMode = $state<'timeline' | 'grid'>('timeline');
let isTransitioning = $state(false);

$effect(() => {
  const now = new Date();
  currentTime = now;

  const todayDay = now.getDay();
  if (todayDay >= 1 && todayDay <= 5) {
    currentDay = todayDay - 1;
  }

  const timer = setInterval(() => {
    currentTime = new Date();
  }, 1000);

  return () => clearInterval(timer);
});

const currentTimeString = $derived(
  currentTime ? currentTime.toTimeString().slice(0, 5) : '--:--',
);

function isTimeInRange(start: string, end: string): boolean {
  if (!currentTime) return false;
  return currentTimeString >= start && currentTimeString <= end;
}

function isTimePassed(end: string): boolean {
  if (!currentTime) return false;
  return currentTimeString > end;
}

function getCountdown(endTime: string): string | null {
  if (!currentTime) return null;
  return formatCountdown(endTime, currentTime);
}

let transitionTimerA: ReturnType<typeof setTimeout> | undefined;
let transitionTimerB: ReturnType<typeof setTimeout> | undefined;

function handleViewChange(checked: boolean) {
  if (isGrid === checked) return;
  clearTimeout(transitionTimerA);
  clearTimeout(transitionTimerB);
  isTransitioning = true;
  transitionTimerA = setTimeout(() => {
    viewMode = checked ? 'grid' : 'timeline';
    transitionTimerB = setTimeout(() => {
      isTransitioning = false;
    }, 50);
  }, 300);
}

const today = $derived(currentTime?.getDay() ?? 1);
const isWeekend = $derived(
  currentTime !== null && (today === 0 || today === 6),
);
const todaySchedule = $derived(scheduleData[currentDay]);
const dayName = $derived(WEEKDAY_NAMES[currentDay]);
const dayWeekend = $derived(today === 6 ? 'Sabtu' : 'Minggu');
const isGrid = $derived(viewMode === 'grid');

// Stats are derived from the schedule data so they never go stale when it changes.
const stats = getScheduleStats(scheduleData);

const currentSchedule = $derived(getBellScheduleForDay(dayName));
const timelineItems = $derived(
  buildTimelineItems(todaySchedule, currentSchedule),
);

const gridTabs = [
  { label: 'Timeline', icon: IconLayoutList, grid: false },
  { label: 'Semua Hari', icon: IconGridDots, grid: true },
] as const;

const timelineTabs = [
  { label: 'Hari Ini', icon: IconLayoutList, grid: false },
  { label: 'Grid', icon: IconGridDots, grid: true },
] as const;
</script>

<svelte:head>
  <title>Jadwal Pelajaran | {SITE_NAME}</title>
  <meta
    name="description"
    content={`Lesson schedule of ${SITE_NAME} of Skansaka`}
  />
</svelte:head>

{#if isManage}
  <AdminSchedules />
{:else if viewMode === 'grid'}
  <div
    class="bg-background text-foreground min-h-screen transition-colors duration-300"
  >
    <div
      class={cn(
        'mx-auto max-w-350 px-4 py-8 transition-[transform,opacity] duration-300 sm:px-6 lg:px-8',
        isTransitioning ? 'translate-y-2 opacity-0' : 'translate-y-0 opacity-100',
      )}
    >
      <div class="hero-enter">
        <PageHero
          pill="Jadwal"
          title="Jadwal Pelajaran"
          desc="Jadwal pelajaran mingguan Kelas XI RPL SMKN 1 Kandeman"
        >
          <div
            class="bg-secondary dark:bg-secondary flex items-center gap-1 rounded-2xl p-1.5"
          >
            {#each gridTabs as item (item.label)}
              {@const Icon = item.icon}
              <button
                onclick={() => handleViewChange(item.grid)}
                class={cn(
                  'group relative flex items-center gap-2 rounded-xl px-4 py-2.5 transition-colors duration-200 outline-none',
                  isGrid === item.grid
                    ? 'text-blue-600 dark:text-blue-400'
                    : 'text-muted-foreground hover:text-foreground',
                )}
                type="button"
              >
                {#if isGrid === item.grid}
                  <div
                    class="bg-card dark:bg-secondary absolute inset-0 rounded-xl shadow-xs"
                  ></div>
                {/if}
                <span class="relative z-10 flex items-center gap-2">
                  <Icon
                    class={cn(
                      'h-4 w-4',
                      isGrid === item.grid
                        ? 'text-blue-600 dark:text-blue-400'
                        : 'text-muted-foreground',
                    )}
                  />
                  <span class="text-sm font-medium">{item.label}</span>
                </span>
              </button>
            {/each}
          </div>
        </PageHero>
      </div>

      <div class="mb-10 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          icon={IconUsers}
          label="Wali Kelas"
          value="Satria Nur Karim A, S.Pd"
          color="blue"
        />
        <StatCard
          icon={IconClock}
          label="Jam Pelajaran"
          value={stats.range}
          color="indigo"
        />
        <StatCard
          icon={IconBook}
          label="Total Pelajaran"
          value={`${stats.count} Mata Pelajaran`}
          color="purple"
        />
      </div>

      <SubjectGridView {scheduleData} />
    </div>
  </div>
{:else}
  <div
    class="bg-background text-foreground min-h-screen transition-colors duration-300"
  >
    <div
      class={cn(
        'mx-auto max-w-4xl px-4 py-8 transition-[transform,opacity] duration-300 sm:px-6 lg:px-8',
        isTransitioning ? 'translate-y-2 opacity-0' : 'translate-y-0 opacity-100',
      )}
    >
      <div class="hero-enter">
        <PageHero
          pill="Jadwal"
          title="Jadwal Hari Ini"
          desc="Alur kegiatan kelas hari ini, dari upacara sampai jam terakhir, lengkap dengan hitung mundur"
        >
          <div
            class="bg-secondary dark:bg-secondary flex items-center gap-1 rounded-2xl p-1.5"
          >
            {#each timelineTabs as item (item.label)}
              {@const Icon = item.icon}
              <button
                onclick={() => handleViewChange(item.grid)}
                class={cn(
                  'group relative flex items-center gap-2 rounded-xl px-4 py-2 transition-colors duration-200 outline-none',
                  isGrid === item.grid
                    ? 'text-blue-600 dark:text-blue-400'
                    : 'text-muted-foreground hover:text-foreground',
                )}
                type="button"
              >
                {#if isGrid === item.grid}
                  <div
                    class="bg-card dark:bg-secondary absolute inset-0 rounded-xl shadow-xs"
                  ></div>
                {/if}
                <span class="relative z-10 flex items-center gap-2">
                  <Icon
                    class={cn(
                      'h-4 w-4',
                      isGrid === item.grid
                        ? 'text-blue-600 dark:text-blue-400'
                        : 'text-muted-foreground',
                    )}
                  />
                  <span class="text-sm font-medium">{item.label}</span>
                </span>
              </button>
            {/each}
          </div>
        </PageHero>
      </div>

      <div class="mb-8 flex flex-wrap gap-3">
        <div
          class="pill-enter bg-card text-foreground border-border flex items-center gap-2 rounded-2xl border-2 px-4 py-2"
          style="--delay: 60ms"
        >
          <IconCalendar class="text-muted-foreground h-5 w-5" />
          <span class="text-sm font-medium">
            {isWeekend ? dayWeekend : dayName}
          </span>
        </div>
        <div
          class="pill-enter bg-card text-foreground border-border flex items-center gap-2 rounded-2xl border-2 px-4 py-2"
          style="--delay: 120ms"
        >
          <IconClock class="text-muted-foreground h-5 w-5" />
          <span class="text-sm font-medium whitespace-nowrap tabular-nums">
            {currentTimeString} WIB
          </span>
        </div>
        {#if !isWeekend}
          <div
            class="pill-enter bg-card text-foreground border-border flex items-center gap-2 rounded-2xl border-2 px-4 py-2"
            style="--delay: 180ms"
          >
            <IconSchool class="text-muted-foreground h-5 w-5" />
            <span class="text-sm font-medium tabular-nums">
              {todaySchedule?.lessons.length || 0} Mapel
            </span>
          </div>
        {/if}
      </div>

      {#if isWeekend}
        <WeekendView {dayWeekend} />
      {:else}
        <div class="relative space-y-4">
          <!-- Title -->
          <div class="day-title-enter mb-8 flex items-center gap-3">
            <h2 class="text-2xl font-semibold">
              {todaySchedule?.name}
            </h2>
          </div>

          <div class="relative">
            <!-- Connecting Line -->
            <div
              class="bg-secondary dark:bg-secondary absolute top-4 bottom-4 left-6 w-1 md:left-8"
            ></div>

            <div class="space-y-8">
              {#each timelineItems as item, index (`${item.type}-${item.startTime}-${index}`)}
                {#if item.type === 'break'}
                  {@const breakItem = item.data as TimeSlot}
                  <TimelineItems
                    {item}
                    {index}
                    isActive={isTimeInRange(breakItem.start, breakItem.end)}
                    isPassed={isTimePassed(breakItem.end)}
                  />
                {:else if item.type === 'event'}
                  {@const eventItem = item.data as TimeSlot}
                  <TimelineItems
                    {item}
                    {index}
                    isActive={isTimeInRange(eventItem.start, eventItem.end)}
                    isPassed={isTimePassed(eventItem.end)}
                  />
                {:else}
                  {@const lesson = item.data as Lesson}
                  {@const isActive = isTimeInRange(
                    lesson.startTime,
                    lesson.endTime,
                  )}
                  <TimelineItems
                    {item}
                    {index}
                    {isActive}
                    isPassed={isTimePassed(lesson.endTime)}
                    countdown={isActive ? getCountdown(lesson.endTime) : null}
                  />
                {/if}
              {/each}
            </div>
          </div>
        </div>
      {/if}
    </div>
  </div>
{/if}

<style>
@keyframes fade-rise {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.hero-enter {
  animation: fade-rise 0.35s cubic-bezier(0.22, 1, 0.36, 1) both;
}

.pill-enter {
  animation: fade-rise 0.35s cubic-bezier(0.22, 1, 0.36, 1) both;
  animation-delay: var(--delay, 0ms);
}

.day-title-enter {
  animation: fade-rise 0.35s cubic-bezier(0.22, 1, 0.36, 1) 0.15s both;
}
</style>
