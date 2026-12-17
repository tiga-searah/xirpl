<script lang="ts">
import BookOpen from '@lucide/svelte/icons/book-open';
import Calendar from '@lucide/svelte/icons/calendar';
import Clock from '@lucide/svelte/icons/clock';
import GraduationCap from '@lucide/svelte/icons/graduation-cap';
import Grid3x3 from '@lucide/svelte/icons/grid-3x3';
import LayoutList from '@lucide/svelte/icons/layout-list';
import Users from '@lucide/svelte/icons/users';
import { SITE_NAME } from '@xirpl/shared';
import PageHero from '#lib/components/shared/PageHero.svelte';
import { canManageSchedules } from '#lib/constants/habit-admin.ts';
import {
  type Lesson,
  scheduleData,
  type TimeSlot,
  WEEKDAY_NAMES,
} from '#lib/constants/subject-schedule.ts';
import AdminSchedules from '#lib/features/admin/AdminSchedules.svelte';
import ScheduleHeaderBar from '#lib/features/schedules/ScheduleHeaderBar.svelte';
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
  { label: 'Timeline', icon: LayoutList, grid: false },
  { label: 'Semua Hari', icon: Grid3x3, grid: true },
] as const;

const timelineTabs = [
  { label: 'Hari Ini', icon: LayoutList, grid: false },
  { label: 'Grid', icon: Grid3x3, grid: true },
] as const;
</script>

<svelte:head>
  <title>Jadwal Pelajaran | {SITE_NAME}</title>
  <meta
    name="description"
    content={`Lesson schedule of ${SITE_NAME} of Skansaka`}
  />
</svelte:head>

<ScheduleHeaderBar user={data.user} active="subject" {isManage} />

{#if isManage}
  <AdminSchedules />
{:else if viewMode === 'grid'}
  <div
    class="bg-background text-foreground min-h-screen transition-colors duration-300"
  >
    <div
      class={cn(
        'mx-auto max-w-350 px-4 py-8 transition-all duration-500 sm:px-6 lg:px-8',
        isTransitioning ? 'scale-95 opacity-0' : 'scale-100 opacity-100',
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
                  'group relative flex items-center gap-2 rounded-xl px-4 py-2.5 transition-all duration-300 outline-none',
                  isGrid === item.grid
                    ? 'text-blue-600 dark:text-blue-400'
                    : 'text-muted-foreground hover:text-foreground',
                )}
                type="button"
              >
                {#if isGrid === item.grid}
                  <div
                    class="bg-card dark:bg-secondary absolute inset-0 rounded-xl shadow-[0_2px_0_0_var(--duo-shade)]"
                  ></div>
                {/if}
                <span class="relative z-10 flex items-center gap-2">
                  <Icon
                    class={cn(
                      'h-4 w-4 transition-transform group-hover:scale-110',
                      isGrid === item.grid
                        ? 'text-blue-600 dark:text-blue-400'
                        : 'text-muted-foreground',
                    )}
                  />
                  <span class="text-sm font-bold">{item.label}</span>
                </span>
              </button>
            {/each}
          </div>
        </PageHero>
      </div>

      <div class="mb-10 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          icon={Users}
          label="Wali Kelas"
          value="Satria Nur Karim A, S.Pd"
          color="blue"
        />
        <StatCard
          icon={Clock}
          label="Jam Pelajaran"
          value={stats.range}
          color="indigo"
        />
        <StatCard
          icon={BookOpen}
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
        'mx-auto max-w-4xl px-4 py-8 transition-all duration-500 sm:px-6 lg:px-8',
        isTransitioning ? 'scale-95 opacity-0' : 'scale-100 opacity-100',
      )}
    >
      <div class="hero-enter">
        <PageHero
          pill="Jadwal"
          title="Jadwal Hari Ini"
          desc="Alur kegiatan kelas hari ini, dari upacara sampai jam terakhir, lengkap dengan hitung mundur."
        >
          <div
            class="bg-secondary dark:bg-secondary flex items-center gap-1 rounded-2xl p-1.5"
          >
            {#each timelineTabs as item (item.label)}
              {@const Icon = item.icon}
              <button
                onclick={() => handleViewChange(item.grid)}
                class={cn(
                  'group relative flex items-center gap-2 rounded-xl px-4 py-2 transition-all duration-300 outline-none',
                  isGrid === item.grid
                    ? 'text-blue-600 dark:text-blue-400'
                    : 'text-muted-foreground hover:text-foreground',
                )}
                type="button"
              >
                {#if isGrid === item.grid}
                  <div
                    class="bg-card dark:bg-secondary absolute inset-0 rounded-xl shadow-[0_2px_0_0_var(--duo-shade)]"
                  ></div>
                {/if}
                <span class="relative z-10 flex items-center gap-2">
                  <Icon
                    class={cn(
                      'h-4 w-4 transition-transform group-hover:scale-110',
                      isGrid === item.grid
                        ? 'text-blue-600 dark:text-blue-400'
                        : 'text-muted-foreground',
                    )}
                  />
                  <span class="text-sm font-bold">{item.label}</span>
                </span>
              </button>
            {/each}
          </div>
        </PageHero>
      </div>

      <div class="mb-8 flex flex-wrap gap-4">
        <div
          class="pill-enter bg-pastel-blue text-brand-blue border-brand-blue/30 flex items-center gap-2 rounded-2xl border-2 px-4 py-2 dark:bg-blue-500/20 dark:text-blue-200"
          style="--delay: 100ms"
        >
          <Calendar class="h-4 w-4" />
          <span class="text-sm font-extrabold tracking-wider uppercase">
            {isWeekend ? dayWeekend : dayName}
          </span>
        </div>
        <div
          class="pill-enter bg-pastel-yellow text-brand-navy border-brand-navy/20 flex items-center gap-2 rounded-2xl border-2 px-4 py-2 dark:bg-amber-400/15 dark:text-amber-200"
          style="--delay: 200ms"
        >
          <Clock class="h-4 w-4" />
          <span class="text-sm font-extrabold whitespace-nowrap tabular-nums">
            {currentTimeString} WIB
          </span>
        </div>
        {#if !isWeekend}
          <div
            class="pill-enter bg-pastel-green flex items-center gap-2 rounded-2xl border-2 border-emerald-500/40 px-4 py-2 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
            style="--delay: 300ms"
          >
            <GraduationCap class="h-4 w-4" />
            <span class="text-sm font-extrabold tracking-wider uppercase">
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
            <h2 class="text-2xl font-bold tracking-tight uppercase">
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
@keyframes hero-enter {
  from {
    opacity: 0;
    transform: translateY(-20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes pill-enter {
  from {
    opacity: 0;
    transform: scale(0.9);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

@keyframes day-title-enter {
  from {
    opacity: 0;
    transform: translateX(-20px);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}

.hero-enter {
  animation: hero-enter 0.8s cubic-bezier(0.16, 1, 0.3, 1) both;
}

.pill-enter {
  animation: pill-enter 0.4s ease-out both;
  animation-delay: var(--delay, 0ms);
}

.day-title-enter {
  animation: day-title-enter 0.5s ease-out 0.4s both;
}
</style>
