<script lang="ts">
import IconCheck from '@tabler/icons-svelte-runes/icons/check';
import IconClock from '@tabler/icons-svelte-runes/icons/clock';
import IconMapPin from '@tabler/icons-svelte-runes/icons/map-pin';
import IconPencil from '@tabler/icons-svelte-runes/icons/pencil';
import IconPlus from '@tabler/icons-svelte-runes/icons/plus';
import IconRotate2 from '@tabler/icons-svelte-runes/icons/rotate-2';
import IconDeviceFloppy from '@tabler/icons-svelte-runes/icons/device-floppy';
import IconTrash from '@tabler/icons-svelte-runes/icons/trash';
import IconUser from '@tabler/icons-svelte-runes/icons/user';
import { flip } from 'svelte/animate';
import { cubicOut } from 'svelte/easing';
import { fade, fly, slide } from 'svelte/transition';
import { Button } from '#lib/components/ui/button/index.ts';
import { Input } from '#lib/components/ui/input/index.ts';
import {
  fridaySchedule,
  mondaySchedule,
  periodSpan,
  scheduleData,
  timeSchedule,
} from '#lib/constants/subject-schedule.ts';
import type { Day, Lesson, TimeSlot } from '#lib/types/schedule.ts';
import { cn } from '#lib/utils.ts';
import ColorCirclePicker from './ColorCirclePicker.svelte';

const COLOR_PRESETS = [
  {
    key: 'border-orange-400',
    label: 'Oranye',
    hex: '#fb923c',
    bg: 'bg-[#ff9966]',
  },
  {
    key: 'border-amber-400',
    label: 'Amber',
    hex: '#fbbf24',
    bg: 'bg-[#f8bb99]',
  },
  {
    key: 'border-yellow-400',
    label: 'Kuning',
    hex: '#facc15',
    bg: 'bg-[#ffffbf]',
  },
  {
    key: 'border-lime-500',
    label: 'Limau',
    hex: '#84cc16',
    bg: 'bg-[#d9f99d]',
  },
  {
    key: 'border-green-500',
    label: 'Hijau',
    hex: '#22c55e',
    bg: 'bg-[#91ff60]',
  },
  {
    key: 'border-emerald-400',
    label: 'Emerald',
    hex: '#34d399',
    bg: 'bg-[#98ef8d]',
  },
  { key: 'border-teal-500', label: 'Teal', hex: '#14b8a6', bg: 'bg-[#99f6e4]' },
  {
    key: 'border-sky-400',
    label: 'Biru Muda',
    hex: '#38bdf8',
    bg: 'bg-[#58b2df]',
  },
  { key: 'border-blue-500', label: 'Biru', hex: '#3b82f6', bg: 'bg-[#0bb7e8]' },
  {
    key: 'border-indigo-500',
    label: 'Indigo',
    hex: '#6366f1',
    bg: 'bg-[#c7d2fe]',
  },
  {
    key: 'border-violet-500',
    label: 'Ungu',
    hex: '#8b5cf6',
    bg: 'bg-[#ad8bea]',
  },
  {
    key: 'border-pink-400',
    label: 'Merah Muda',
    hex: '#f472b6',
    bg: 'bg-[#f58bea]',
  },
  {
    key: 'border-rose-700',
    label: 'Merah',
    hex: '#be123c',
    bg: 'bg-[#a83539]',
  },
  {
    key: 'border-amber-700',
    label: 'Cokelat',
    hex: '#b45309',
    bg: 'bg-[#743700]',
  },
] as const;

const HEX_PATTERN = /^#[0-9a-fA-F]{6}$/;

interface ManagedLesson extends Lesson {
  uid: string;
}

interface ManagedDay {
  name: string;
  lessons: ManagedLesson[];
}

let uidCounter = 0;
function nextUid() {
  uidCounter += 1;
  return `lesson-${uidCounter}`;
}

function cloneSchedule(source: readonly Day[]): ManagedDay[] {
  return source.map((d) => ({
    name: d.name,
    lessons: d.lessons.map((l) => ({ ...l, uid: nextUid() })),
  }));
}

let days = $state<ManagedDay[]>(cloneSchedule(scheduleData));
let selectedDayIndex = $state(0);
let transitionDirection = $state(1);
let tabButtons = $state<(HTMLButtonElement | undefined)[]>([]);
let indicator = $state({ left: 0, width: 0, ready: false });

$effect(() => {
  const btn = tabButtons[selectedDayIndex];
  if (!btn) return;
  indicator = {
    left: btn.offsetLeft,
    width: btn.offsetWidth,
    ready: true,
  };
});

const DAY_PERIOD_BOUNDS: Record<string, { min: number; max: number }> = {
  Senin: { min: 0, max: 10 },
  Selasa: { min: 1, max: 11 },
  Rabu: { min: 1, max: 11 },
  Kamis: { min: 1, max: 11 },
  Jumat: { min: 0, max: 7 },
};

function getPeriodBounds(dayName: string): { min: number; max: number } {
  return DAY_PERIOD_BOUNDS[dayName] ?? { min: 1, max: 11 };
}

function getBellSlots(dayName: string): TimeSlot[] {
  if (dayName === 'Senin') return mondaySchedule;
  if (dayName === 'Jumat') return fridaySchedule;
  return timeSchedule;
}

function findPeriodSlot(dayName: string, period: number): TimeSlot | undefined {
  const prefix = `Jam ${period}`;
  return getBellSlots(dayName).find(
    (s) => s.period === prefix || s.period.startsWith(`${prefix}/`),
  );
}

function formatPeriodLabel(start: number, end: number): string {
  return start === end ? `Jam ${start}` : `Jam ${start}-${end}`;
}

function getPeriodTimeRange(
  dayName: string,
  start: number,
  end: number,
): { startTime: string; endTime: string } | null {
  const startSlot = findPeriodSlot(dayName, start);
  const endSlot = findPeriodSlot(dayName, end);
  if (!startSlot || !endSlot) return null;
  return { startTime: startSlot.start, endTime: endSlot.end };
}

function clampPeriod(value: number, bounds: { min: number; max: number }) {
  return Math.min(bounds.max, Math.max(bounds.min, Math.trunc(value)));
}

let dirty = $state(false);
let savedNotice = $state(false);

// Form state: editingUid === null means adding a new lesson when formOpen is true
let formOpen = $state(false);
let editingUid = $state<string | null>(null);
let formSubject = $state('');
let formTeacher = $state('');
let formRoom = $state('R 1');
let formPeriodStart = $state<number>(1);
let formPeriodEnd = $state<number>(1);
let formHex = $state<string>(COLOR_PRESETS[0].hex);
let formError = $state<string | null>(null);

const currentDay = $derived(days[selectedDayIndex] ?? days[0]);
const periodBounds = $derived(getPeriodBounds(currentDay.name));
const formTimePreview = $derived.by(() => {
  const s = Number(formPeriodStart);
  const e = Number(formPeriodEnd);
  if (
    !Number.isInteger(s) ||
    !Number.isInteger(e) ||
    s < periodBounds.min ||
    e > periodBounds.max ||
    e < s
  ) {
    return null;
  }
  const range = getPeriodTimeRange(currentDay.name, s, e);
  if (!range) return null;
  return {
    label: formatPeriodLabel(s, e),
    ...range,
  };
});
const totalLessons = $derived(
  days.reduce((sum, d) => sum + d.lessons.length, 0),
);
const maxLessonsPerDay = $derived(
  Math.max(1, ...days.map((d) => d.lessons.length)),
);

function hexForLesson(lesson: Lesson): string {
  if (HEX_PATTERN.test(lesson.color)) return lesson.color;
  return (
    COLOR_PRESETS.find((c) => c.key === lesson.color)?.hex ??
    COLOR_PRESETS[0].hex
  );
}

function dayTimeRange(day: ManagedDay): string {
  const first = day.lessons[0];
  const last = day.lessons[day.lessons.length - 1];
  if (!first || !last) return 'Kosong';
  return `${first.startTime}–${last.endTime}`;
}

function selectDay(index: number) {
  if (index === selectedDayIndex) return;
  transitionDirection = index > selectedDayIndex ? 1 : -1;
  selectedDayIndex = index;
  closeForm();
}

function openCreateForm() {
  if (formOpen && editingUid === null) {
    closeForm();
    return;
  }
  const bounds = getPeriodBounds(currentDay.name);
  editingUid = null;
  formSubject = '';
  formTeacher = '';
  formRoom = 'R 1';
  formPeriodStart = Math.max(bounds.min, 1);
  formPeriodEnd = Math.max(bounds.min, 1);
  formHex = COLOR_PRESETS[0].hex;
  formError = null;
  formOpen = true;
}

function openEditForm(lesson: ManagedLesson) {
  if (formOpen && editingUid === lesson.uid) {
    closeForm();
    return;
  }
  const bounds = getPeriodBounds(currentDay.name);
  const [rawStart, rawEnd] = periodSpan(lesson.time);
  editingUid = lesson.uid;
  formSubject = lesson.subject;
  formTeacher = lesson.teacher;
  formRoom = lesson.room ?? '';
  formPeriodStart = clampPeriod(rawStart, bounds);
  formPeriodEnd = clampPeriod(Math.max(rawStart, rawEnd), bounds);
  formHex = hexForLesson(lesson);
  formError = null;
  formOpen = true;
}

function closeForm() {
  formOpen = false;
  editingUid = null;
  formError = null;
}

function submitLesson(e: SubmitEvent) {
  e.preventDefault();
  const subject = formSubject.trim();
  const teacher = formTeacher.trim();
  const start = Number(formPeriodStart);
  const end = Number(formPeriodEnd);

  if (!subject || !teacher) {
    formError = 'Mata pelajaran dan guru pengampu wajib diisi.';
    return;
  }

  if (
    !Number.isInteger(start) ||
    !Number.isInteger(end) ||
    start < periodBounds.min ||
    end > periodBounds.max ||
    start > periodBounds.max ||
    end < periodBounds.min
  ) {
    formError = `Nomor jam untuk hari ${currentDay.name} harus di antara ${periodBounds.min} dan ${periodBounds.max}.`;
    return;
  }

  if (end < start) {
    formError = 'Jam selesai tidak boleh lebih kecil dari jam mulai.';
    return;
  }

  const timeRange = getPeriodTimeRange(currentDay.name, start, end);
  if (!timeRange) {
    formError = `Rentang jam ${start}–${end} tidak ditemukan pada jadwal bel hari ${currentDay.name}.`;
    return;
  }

  const normalizedHex = HEX_PATTERN.test(formHex.trim())
    ? formHex.trim()
    : COLOR_PRESETS[0].hex;
  const preset = COLOR_PRESETS.find(
    (c) => c.hex.toLowerCase() === normalizedHex.toLowerCase(),
  );
  const nextData: Lesson = {
    subject,
    teacher,
    room: formRoom.trim() || undefined,
    time: formatPeriodLabel(start, end),
    startTime: timeRange.startTime,
    endTime: timeRange.endTime,
    color: preset ? preset.key : normalizedHex,
    bg: preset ? preset.bg : undefined,
  };

  days = days.map((d, i) => {
    if (i !== selectedDayIndex) return d;
    if (editingUid !== null) {
      return {
        ...d,
        lessons: d.lessons.map((l) =>
          l.uid === editingUid ? { ...nextData, uid: l.uid } : l,
        ),
      };
    }
    return {
      ...d,
      lessons: [...d.lessons, { ...nextData, uid: nextUid() }],
    };
  });

  dirty = true;
  savedNotice = false;
  closeForm();
}

function removeLesson(uid: string) {
  days = days.map((d, i) => {
    if (i !== selectedDayIndex) return d;
    return {
      ...d,
      lessons: d.lessons.filter((l) => l.uid !== uid),
    };
  });
  if (editingUid === uid) {
    closeForm();
  }
  dirty = true;
  savedNotice = false;
}

function handleSave() {
  dirty = false;
  savedNotice = true;
}

function handleReset() {
  days = cloneSchedule(scheduleData);
  dirty = false;
  savedNotice = false;
  closeForm();
}
</script>

{#snippet lessonForm()}
  <form onsubmit={submitLesson} class="space-y-4">
    {#if formError}
      <p
        role="alert"
        class="rounded-lg border border-destructive/25 bg-destructive/8 px-3 py-2 text-sm text-destructive"
      >
        {formError}
      </p>
    {/if}

    <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      <label class="space-y-1.5 text-sm">
        <span class="text-xs font-medium text-muted-foreground">Mata pelajaran</span>
        <Input
          bind:value={formSubject}
          placeholder="RPL-PWeb"
          class="h-10 rounded-lg border border-input shadow-none"
        />
      </label>

      <label class="space-y-1.5 text-sm">
        <span class="text-xs font-medium text-muted-foreground">Guru pengampu</span>
        <Input
          bind:value={formTeacher}
          placeholder="Nama guru"
          class="h-10 rounded-lg border border-input shadow-none"
        />
      </label>

      <label class="space-y-1.5 text-sm">
        <span class="text-xs font-medium text-muted-foreground">Ruangan</span>
        <Input
          bind:value={formRoom}
          placeholder="Lab RPL"
          class="h-10 rounded-lg border border-input shadow-none"
        />
      </label>

      <div class="space-y-1.5 text-sm sm:col-span-2 xl:col-span-2">
        <div class="flex items-center justify-between gap-2">
          <span class="text-xs font-medium text-muted-foreground">
            Jam ke ({currentDay.name}: {periodBounds.min}–{periodBounds.max})
          </span>
          {#if formTimePreview}
            <span class="font-mono text-xs text-muted-foreground tabular-nums">
              {formTimePreview.label} · {formTimePreview.startTime}–{formTimePreview.endTime} WIB
            </span>
          {/if}
        </div>
        <div class="flex items-center gap-2">
          <label class="flex flex-1 items-center gap-2">
            <span class="sr-only">Jam mulai</span>
            <Input
              type="number"
              inputmode="numeric"
              min={periodBounds.min}
              max={periodBounds.max}
              step={1}
              bind:value={formPeriodStart}
              aria-label={`Jam mulai (${periodBounds.min}-${periodBounds.max})`}
              class="h-10 rounded-lg border border-input font-mono tabular-nums shadow-none"
            />
          </label>
          <span class="text-xs text-muted-foreground select-none">sampai</span>
          <label class="flex flex-1 items-center gap-2">
            <span class="sr-only">Jam selesai</span>
            <Input
              type="number"
              inputmode="numeric"
              min={periodBounds.min}
              max={periodBounds.max}
              step={1}
              bind:value={formPeriodEnd}
              aria-label={`Jam selesai (${periodBounds.min}-${periodBounds.max})`}
              class="h-10 rounded-lg border border-input font-mono tabular-nums shadow-none"
            />
          </label>
        </div>
      </div>

      <div class="space-y-1.5 text-sm sm:col-span-2 xl:col-span-1">
        <span class="block text-xs font-medium text-muted-foreground">Warna penanda</span>
        <ColorCirclePicker bind:value={formHex} />
      </div>
    </div>

    <div class="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
      <Button
        type="button"
        variant="ghost"
        pointer
        class="h-9 w-full rounded-lg px-4 font-medium normal-case tracking-normal sm:w-auto"
        onclick={closeForm}
      >
        Batal
      </Button>
      <Button
        type="submit"
        pointer
        class="h-9 w-full rounded-lg px-4 font-medium normal-case tracking-normal sm:w-auto"
      >
        {editingUid !== null ? 'Perbarui sesi' : 'Tambahkan sesi'}
      </Button>
    </div>
  </form>
{/snippet}

<div class="bg-background min-h-screen">
  <div class="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
    <!-- Quiet header -->
    <header class="stagger-item mb-8 flex flex-col gap-4 border-b border-border/70 pb-6 sm:flex-row sm:items-end sm:justify-between" style:--i={0}>
      <div class="space-y-1">
        <p class="text-xs font-medium text-muted-foreground">
          Pengelolaan kelas · XI RPL
        </p>
        <h1 class="font-display text-2xl font-medium tracking-tight text-foreground sm:text-3xl">
          Kelola jadwal pelajaran
        </h1>
        <p class="text-sm text-muted-foreground tabular-nums">
          {days.length} hari aktif · {totalLessons} sesi per minggu
        </p>
      </div>

      <div class="flex w-full items-center gap-2 sm:w-auto">
        <Button
          variant="ghost"
          pointer
          class="h-9 flex-1 rounded-lg px-3.5 font-medium normal-case tracking-normal text-muted-foreground hover:text-foreground sm:flex-initial"
          onclick={handleReset}
          disabled={!dirty}
        >
          <IconRotate2 class="size-5" />
          Reset
        </Button>
        <Button
          pointer
          class="h-9 flex-1 rounded-lg px-4 font-medium normal-case tracking-normal sm:flex-initial"
          onclick={handleSave}
          disabled={!dirty}
        >
          <IconDeviceFloppy class="size-5" />
          Simpan perubahan
        </Button>
      </div>
    </header>

    {#if savedNotice}
      <div
        role="status"
        transition:slide={{ duration: 200, easing: cubicOut }}
        class="mb-6 flex items-center gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/8 px-4 py-2.5 text-sm text-emerald-700 dark:text-emerald-300"
      >
        <IconCheck class="size-5 shrink-0" />
        <span>Perubahan jadwal pelajaran disimpan</span>
      </div>
    {/if}

    <!-- Asymmetric workbench: day rail (desktop) / tab strip (mobile) + schedule sheet -->
    <div class="grid grid-cols-1 gap-6 lg:grid-cols-[248px_minmax(0,1fr)] lg:gap-8">
      <!-- Mobile day tablist -->
      <div
        role="tablist"
        aria-label="Pilih hari"
        class="stagger-item relative flex w-full items-center gap-1 overflow-x-auto rounded-xl border border-border bg-card p-1 lg:hidden"
        style:--i={1}
      >
        {#if indicator.ready}
          <span
            aria-hidden="true"
            class="pointer-events-none absolute top-1 bottom-1 left-0 z-0 w-px origin-left rounded-lg bg-primary transition-transform duration-250 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style:transform={`translateX(${indicator.left}px) scaleX(${indicator.width})`}
          ></span>
        {/if}
        {#each days as d, i (d.name)}
          {@const active = i === selectedDayIndex}
          <button
            bind:this={tabButtons[i]}
            type="button"
            role="tab"
            aria-selected={active}
            onclick={() => selectDay(i)}
            class={cn(
              'relative z-10 flex h-9 shrink-0 cursor-pointer items-center gap-2 rounded-lg px-3 text-sm font-medium transition-colors duration-150',
              active
                ? 'text-primary-foreground'
                : 'text-muted-foreground hover:text-foreground',
            )}
          >
            <span>{d.name}</span>
            <span
              class={cn(
                'font-mono text-xs tabular-nums',
                active ? 'text-primary-foreground/80' : 'text-muted-foreground',
              )}
            >
              {d.lessons.length}
            </span>
          </button>
        {/each}
      </div>

      <!-- Desktop day navigation rail -->
      <aside class="stagger-item hidden lg:block" style:--i={1}>
        <p class="mb-2 px-3 text-xs font-medium text-muted-foreground">
          Hari aktif
        </p>
        <nav aria-label="Pilih hari" class="space-y-1">
          {#each days as d, i (d.name)}
            {@const active = i === selectedDayIndex}
            {@const loadPct = Math.round((d.lessons.length / maxLessonsPerDay) * 100)}
            <button
              type="button"
              onclick={() => selectDay(i)}
              aria-current={active ? 'page' : undefined}
              class={cn(
                'group flex w-full cursor-pointer flex-col gap-2 rounded-xl border px-3.5 py-3 text-left transition-colors duration-150',
                active
                  ? 'border-border bg-card text-foreground shadow-xs'
                  : 'border-transparent bg-transparent text-muted-foreground hover:bg-card/60 hover:text-foreground',
              )}
            >
              <div class="flex items-center justify-between gap-2">
                <span class="text-sm font-medium">{d.name}</span>
                <span
                  class={cn(
                    'font-mono text-xs tabular-nums',
                    active ? 'text-primary' : 'text-muted-foreground',
                  )}
                >
                  {d.lessons.length} sesi
                </span>
              </div>
              <div class="flex items-center gap-2.5">
                <div class="h-1 flex-1 overflow-hidden rounded-full bg-secondary">
                  <div
                    class={cn(
                      'h-full rounded-full transition-[transform,background-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] origin-left',
                      active ? 'bg-primary' : 'bg-muted-foreground/30 group-hover:bg-muted-foreground/50',
                    )}
                    style:transform={`scaleX(${Math.max(0.06, loadPct / 100)})`}
                  ></div>
                </div>
                <span class="font-mono text-[11px] tabular-nums text-muted-foreground">
                  {dayTimeRange(d)}
                </span>
              </div>
            </button>
          {/each}
        </nav>
      </aside>

      <!-- Main schedule sheet -->
      <main class="stagger-item min-w-0" style:--i={2}>
        <div class="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 class="font-display text-lg font-medium text-foreground">
              {currentDay.name}
            </h2>
            <p class="text-xs text-muted-foreground tabular-nums">
              {currentDay.lessons.length} sesi · Jam {periodBounds.min}–{periodBounds.max} · {dayTimeRange(currentDay)} WIB
            </p>
          </div>

          <Button
            variant={formOpen && editingUid === null ? 'secondary' : 'outline'}
            pointer
            class="h-9 rounded-lg border px-3.5 font-medium normal-case tracking-normal shadow-none"
            onclick={openCreateForm}
          >
            <IconPlus class="size-5" />
            Tambah mapel
          </Button>
        </div>

        {#if formOpen && editingUid === null}
          <section
            transition:slide={{ duration: 240, easing: cubicOut }}
            class="mb-4 overflow-hidden rounded-2xl border border-border bg-card p-5"
          >
            <div class="mb-4">
              <h3 class="text-sm font-medium text-foreground">
                Sesi baru · {currentDay.name}
              </h3>
            </div>
            {@render lessonForm()}
          </section>
        {/if}

        <div class="grid overflow-hidden rounded-2xl border border-border bg-card">
          {#key selectedDayIndex}
            <section
              class="[grid-area:1/1]"
              in:fly={{ x: transitionDirection * 24, duration: 260, easing: cubicOut }}
              out:fade={{ duration: 140 }}
            >
              {#if !currentDay.lessons.length}
                <div class="flex flex-col items-center gap-3 px-6 py-16 text-center">
                  <p class="text-sm text-muted-foreground">
                    Belum ada jadwal pelajaran pada hari {currentDay.name}
                  </p>
                  <Button
                    variant="outline"
                    pointer
                    class="h-9 rounded-lg border px-4 font-medium normal-case tracking-normal shadow-none"
                    onclick={openCreateForm}
                  >
                    <IconPlus class="size-5" />
                    Tambah mapel
                  </Button>
                </div>
              {:else}
                <ul class="divide-y divide-border/70">
                  {#each currentDay.lessons as lesson, idx (lesson.uid)}
                    {@const isEditingRow = formOpen && editingUid === lesson.uid}
                    <li
                      animate:flip={{ duration: 280, easing: cubicOut }}
                      class="row-enter transition-colors duration-150 hover:bg-muted/30"
                      style:--i={Math.min(idx, 6)}
                    >
                      <div class="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:gap-5 sm:px-5">
                        <!-- Fixed time column -->
                        <div class="flex shrink-0 items-center gap-3 sm:w-28 sm:flex-col sm:items-start sm:gap-0.5">
                          <span class="font-mono text-xs font-medium text-foreground tabular-nums">
                            {lesson.startTime}–{lesson.endTime}
                          </span>
                          <span class="font-mono text-[11px] text-muted-foreground tabular-nums">
                            {lesson.time}
                          </span>
                        </div>

                        <!-- Lesson accent bar + content -->
                        <div class="flex min-w-0 flex-1 items-start gap-3">
                          <span
                            class="mt-0.5 h-10 w-1 shrink-0 rounded-full"
                            style:background-color={hexForLesson(lesson)}
                            aria-hidden="true"
                          ></span>
                          <div class="min-w-0 flex-1 space-y-1">
                            <p class="truncate text-sm font-medium text-foreground sm:text-[15px]">
                              {lesson.subject}
                            </p>
                            <div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                              <span class="inline-flex items-center gap-1.5">
                                <IconUser class="size-4 shrink-0" />
                                {lesson.teacher}
                              </span>
                              {#if lesson.room}
                                <span class="inline-flex items-center gap-1.5">
                                  <IconMapPin class="size-4 shrink-0" />
                                  {lesson.room}
                                </span>
                              {/if}
                              <span class="inline-flex items-center gap-1.5 sm:hidden tabular-nums">
                                <IconClock class="size-4 shrink-0" />
                                {lesson.startTime}–{lesson.endTime} WIB
                              </span>
                            </div>
                          </div>
                        </div>

                        <!-- Quiet actions -->
                        <div class="flex shrink-0 items-center gap-1 self-end sm:self-center">
                          <Button
                            variant={isEditingRow ? 'secondary' : 'ghost'}
                            size="icon"
                            pointer
                            aria-label={`Edit ${lesson.subject}`}
                            aria-expanded={isEditingRow}
                            class="size-8 rounded-lg text-muted-foreground hover:text-foreground"
                            onclick={() => openEditForm(lesson)}
                          >
                            <IconPencil class="size-5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            pointer
                            aria-label={`Hapus ${lesson.subject}`}
                            class="size-8 rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                            onclick={() => removeLesson(lesson.uid)}
                          >
                            <IconTrash class="size-5" />
                          </Button>
                        </div>
                      </div>

                      {#if isEditingRow}
                        <div
                          transition:slide={{ duration: 220, easing: cubicOut }}
                          class="border-t border-border/70 bg-muted/20 px-4 py-4 sm:px-5"
                        >
                          {@render lessonForm()}
                        </div>
                      {/if}
                    </li>
                  {/each}
                </ul>
              {/if}
            </section>
          {/key}
        </div>
      </main>
    </div>
  </div>
</div>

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

.stagger-item {
  animation: fade-rise 360ms cubic-bezier(0.22, 1, 0.36, 1) both;
  animation-delay: calc(var(--i, 0) * 50ms);
}

.row-enter {
  animation: fade-rise 300ms cubic-bezier(0.22, 1, 0.36, 1) both;
  animation-delay: calc(var(--i, 0) * 45ms);
}
</style>
