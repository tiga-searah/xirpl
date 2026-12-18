<script lang="ts">
import CheckIcon from '@lucide/svelte/icons/check';
import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
import ClockIcon from '@lucide/svelte/icons/clock';
import MapPinIcon from '@lucide/svelte/icons/map-pin';
import PencilIcon from '@lucide/svelte/icons/pencil';
import PlusIcon from '@lucide/svelte/icons/plus';
import RotateCcwIcon from '@lucide/svelte/icons/rotate-ccw';
import SaveIcon from '@lucide/svelte/icons/save';
import Trash2Icon from '@lucide/svelte/icons/trash-2';
import UserIcon from '@lucide/svelte/icons/user';
import { cubicOut } from 'svelte/easing';
import { fly, slide } from 'svelte/transition';
import { Button } from '#lib/components/ui/button/index.ts';
import { Input } from '#lib/components/ui/input/index.ts';
import {
  type Day,
  type Lesson,
  scheduleData,
} from '#lib/constants/subject-schedule.ts';
import { cn } from '#lib/utils.ts';
import ColorCirclePicker from './ColorCirclePicker.svelte';
import Time24Input from './Time24Input.svelte';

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

function cloneSchedule(source: readonly Day[]): Day[] {
  return source.map((d) => ({
    name: d.name,
    lessons: d.lessons.map((l) => ({ ...l })),
  }));
}

let days = $state<Day[]>(cloneSchedule(scheduleData));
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
let dirty = $state(false);
let savedNotice = $state(false);

// Form state: editingIndex === null means adding a new lesson when formOpen is true
let formOpen = $state(false);
let editingIndex = $state<number | null>(null);
let formSubject = $state('');
let formTeacher = $state('');
let formRoom = $state('R 1');
let formTime = $state('');
let formStart = $state('07:00');
let formEnd = $state('08:20');
let formHex = $state<string>(COLOR_PRESETS[0].hex);
let formError = $state<string | null>(null);

const currentDay = $derived(days[selectedDayIndex] ?? days[0]);
const totalLessons = $derived(
  days.reduce((sum, d) => sum + d.lessons.length, 0),
);

function hexForLesson(lesson: Lesson): string {
  if (HEX_PATTERN.test(lesson.color)) return lesson.color;
  return (
    COLOR_PRESETS.find((c) => c.key === lesson.color)?.hex ??
    COLOR_PRESETS[0].hex
  );
}

function selectDay(index: number) {
  if (index === selectedDayIndex) return;
  transitionDirection = index > selectedDayIndex ? 1 : -1;
  selectedDayIndex = index;
  closeForm();
}

function openCreateForm() {
  editingIndex = null;
  formSubject = '';
  formTeacher = '';
  formRoom = 'R 1';
  formTime = '';
  formStart = '07:00';
  formEnd = '08:20';
  formHex = COLOR_PRESETS[0].hex;
  formError = null;
  formOpen = true;
}

function openEditForm(index: number) {
  if (formOpen && editingIndex === index) {
    closeForm();
    return;
  }
  const lesson = currentDay.lessons[index];
  if (!lesson) return;
  editingIndex = index;
  formSubject = lesson.subject;
  formTeacher = lesson.teacher;
  formRoom = lesson.room ?? '';
  formTime = lesson.time;
  formStart = lesson.startTime;
  formEnd = lesson.endTime;
  formHex = hexForLesson(lesson);
  formError = null;
  formOpen = true;
}

function closeForm() {
  formOpen = false;
  editingIndex = null;
  formError = null;
}

function submitLesson(e: SubmitEvent) {
  e.preventDefault();
  const subject = formSubject.trim();
  const teacher = formTeacher.trim();
  const time = formTime.trim();

  if (!subject || !teacher || !time) {
    formError = 'Mata pelajaran, guru pengampu, dan jam ke wajib diisi.';
    return;
  }

  const normalizedHex = HEX_PATTERN.test(formHex.trim())
    ? formHex.trim()
    : COLOR_PRESETS[0].hex;
  const preset = COLOR_PRESETS.find(
    (c) => c.hex.toLowerCase() === normalizedHex.toLowerCase(),
  );
  const nextLesson: Lesson = {
    subject,
    teacher,
    room: formRoom.trim() || undefined,
    time,
    startTime: formStart.trim() || '07:00',
    endTime: formEnd.trim() || '08:20',
    color: preset ? preset.key : normalizedHex,
    bg: preset ? preset.bg : undefined,
  };

  days = days.map((d, i) => {
    if (i !== selectedDayIndex) return d;
    const lessons = [...d.lessons];
    if (editingIndex !== null && lessons[editingIndex]) {
      lessons[editingIndex] = nextLesson;
    } else {
      lessons.push(nextLesson);
    }
    return { ...d, lessons };
  });

  dirty = true;
  savedNotice = false;
  closeForm();
}

function removeLesson(index: number) {
  days = days.map((d, i) => {
    if (i !== selectedDayIndex) return d;
    return {
      ...d,
      lessons: d.lessons.filter((_, idx) => idx !== index),
    };
  });
  if (editingIndex === index) {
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
      <p class="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm font-medium text-destructive">
        {formError}
      </p>
    {/if}

    <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <label class="space-y-1.5 text-sm">
        <span class="font-semibold text-foreground">Mata Pelajaran</span>
        <Input
          bind:value={formSubject}
          placeholder="Contoh: RPL-PWeb"
          class="h-10 rounded-xl"
        />
      </label>

      <label class="space-y-1.5 text-sm">
        <span class="font-semibold text-foreground">Guru Pengampu</span>
        <Input
          bind:value={formTeacher}
          placeholder="Nama lengkap guru"
          class="h-10 rounded-xl"
        />
      </label>

      <label class="space-y-1.5 text-sm">
        <span class="font-semibold text-foreground">Ruangan</span>
        <Input
          bind:value={formRoom}
          placeholder="Contoh: Lab RPL"
          class="h-10 rounded-xl"
        />
      </label>

      <label class="space-y-1.5 text-sm">
        <span class="font-semibold text-foreground">Jam Ke</span>
        <Input
          bind:value={formTime}
          placeholder="Contoh: Jam 1-3"
          class="h-10 rounded-xl"
        />
      </label>

      <div class="grid grid-cols-1 gap-3 min-[380px]:grid-cols-2">
        <div class="space-y-1.5 text-sm">
          <span class="block font-semibold text-foreground">Mulai (WIB)</span>
          <Time24Input bind:value={formStart} label="Jam mulai" />
        </div>
        <div class="space-y-1.5 text-sm">
          <span class="block font-semibold text-foreground">Selesai (WIB)</span>
          <Time24Input bind:value={formEnd} label="Jam selesai" />
        </div>
      </div>

      <div class="space-y-1.5 text-sm sm:col-span-2 lg:col-span-1">
        <span class="block font-semibold text-foreground">Warna Label</span>
        <ColorCirclePicker bind:value={formHex} />
      </div>
    </div>

    <div class="flex flex-col-reverse gap-2 pt-2 pb-1.5 pr-0.5 sm:flex-row sm:justify-end">
      <Button
        type="button"
        variant="outline"
        pointer
        class="h-10 w-full rounded-xl sm:w-auto"
        onclick={closeForm}
      >
        Batal
      </Button>
      <Button type="submit" pointer class="h-10 w-full rounded-xl sm:w-auto">
        {editingIndex !== null ? 'Perbarui Sesi' : 'Tambahkan Sesi'}
      </Button>
    </div>
  </form>
{/snippet}

<div class="bg-background min-h-screen transition-colors duration-300">
  <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
    <header class="mb-6 space-y-4 border-b border-border/70 pb-6">
      <div class="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 class="font-display text-2xl font-semibold tracking-tight text-foreground sm:text-3xl dark:text-white">
            Jadwal Pelajaran
          </h1>
          <p class="mt-1 text-sm font-medium tabular-nums text-muted-foreground">
            {days.length} hari aktif · {totalLessons} sesi mata pelajaran
          </p>
        </div>

        <div class="flex w-full items-center gap-2.5 sm:w-auto">
          <Button
            variant="outline"
            pointer
            class="h-10 flex-1 rounded-xl sm:flex-initial"
            onclick={handleReset}
            disabled={!dirty}
          >
            <RotateCcwIcon class="size-4" />
            Reset
          </Button>
          <Button
            pointer
            class="h-10 flex-1 rounded-xl sm:flex-initial"
            onclick={handleSave}
            disabled={!dirty}
          >
            <SaveIcon class="size-4" />
            Simpan Perubahan
          </Button>
        </div>
      </div>

      {#if savedNotice}
        <div
          role="status"
          class="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-sm font-medium text-emerald-700 dark:text-emerald-300"
        >
          <CheckIcon class="size-4 shrink-0" />
          <span>Perubahan jadwal pelajaran berhasil disimpan.</span>
        </div>
      {/if}
    </header>

    <div class="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div
        role="tablist"
        aria-label="Pilih hari"
        class="relative flex w-full items-center gap-1 overflow-x-auto rounded-xl border-2 border-border bg-card p-1 sm:w-auto"
      >
        {#if indicator.ready}
          <span
            aria-hidden="true"
            class="pointer-events-none absolute top-1 bottom-1 left-0 z-0 w-px origin-left rounded-lg bg-primary shadow-xs transition-transform duration-250 ease-[cubic-bezier(0.22,1,0.36,1)]"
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
              'relative z-10 flex min-h-9 shrink-0 cursor-pointer items-center gap-2 rounded-lg px-3.5 py-1.5 text-sm font-semibold transition-colors duration-200',
              active
                ? 'text-primary-foreground'
                : 'text-muted-foreground hover:bg-secondary/70 hover:text-foreground',
            )}
          >
            <span>{d.name}</span>
            <span
              class={cn(
                'rounded-md px-1.5 py-0.5 text-xs tabular-nums',
                active
                  ? 'bg-primary-foreground/20 text-primary-foreground'
                  : 'bg-secondary text-muted-foreground',
              )}
            >
              {d.lessons.length}
            </span>
          </button>
        {/each}
      </div>

      <Button
        variant="outline"
        pointer
        class="h-10 w-full rounded-xl sm:w-auto"
        onclick={openCreateForm}
      >
        <PlusIcon class="size-4" />
        Tambah Mapel
      </Button>
    </div>

    {#if formOpen && editingIndex === null}
      <section
        transition:slide={{ duration: 220, easing: cubicOut }}
        class="mb-6 overflow-hidden border-b border-border/70 pb-6"
      >
        <div class="mb-4">
          <h2 class="font-display text-lg font-semibold text-foreground">
            Tambah Mata Pelajaran ({currentDay.name})
          </h2>
        </div>

        {@render lessonForm()}
      </section>
    {/if}

    <div class="grid overflow-hidden">
      {#key selectedDayIndex}
        <section
          class="[grid-area:1/1]"
          in:fly={{ x: transitionDirection * 40, duration: 240, easing: cubicOut }}
          out:fly={{ x: transitionDirection * -40, duration: 200, easing: cubicOut }}
        >
          <div class="flex items-center justify-between border-b border-border/70 pb-3">
        <div>
          <h2 class="font-display text-base font-semibold text-foreground">
            Hari {currentDay.name}
          </h2>
          <p class="text-xs tabular-nums text-muted-foreground">
            {currentDay.lessons.length} sesi · WIB
          </p>
        </div>
      </div>

      {#if !currentDay.lessons.length}
        <div class="flex flex-col items-center gap-3 px-4 py-12 text-center">
          <p class="text-sm text-muted-foreground">
            Belum ada jadwal pelajaran di hari {currentDay.name}
          </p>
          <Button
            variant="outline"
            pointer
            class="h-10 rounded-xl"
            onclick={openCreateForm}
          >
            <PlusIcon class="size-4" />
            Tambah Mapel
          </Button>
        </div>
      {:else}
        <ul class="divide-y divide-border/60">
          {#each currentDay.lessons as lesson, idx (`${lesson.time}-${lesson.subject}-${idx}`)}
            {@const isEditingRow = formOpen && editingIndex === idx}
            <li class="py-4 transition-colors hover:bg-muted/20">
              <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div class="flex min-w-0 items-start gap-3.5">
                  <span
                    class="mt-1.5 size-3 shrink-0 rounded-full"
                    style:background-color={hexForLesson(lesson)}
                    aria-hidden="true"
                  ></span>
                  <div class="min-w-0 space-y-1">
                    <div class="flex flex-wrap items-center gap-2">
                      <span class="font-display text-base font-semibold text-foreground">
                        {lesson.subject}
                      </span>
                      <span class="rounded-md bg-secondary px-2 py-0.5 text-xs font-semibold tabular-nums text-secondary-foreground">
                        {lesson.time}
                      </span>
                    </div>
                    <div class="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      <span class="inline-flex items-center gap-1.5">
                        <UserIcon class="size-3.5" />
                        {lesson.teacher}
                      </span>
                      <span class="inline-flex items-center gap-1.5 tabular-nums">
                        <ClockIcon class="size-3.5" />
                        {lesson.startTime} - {lesson.endTime} WIB
                      </span>
                      {#if lesson.room}
                        <span class="inline-flex items-center gap-1.5">
                          <MapPinIcon class="size-3.5" />
                          {lesson.room}
                        </span>
                      {/if}
                    </div>
                  </div>
                </div>

                <div class="flex shrink-0 items-center gap-1.5 self-end sm:self-center">
                  <Button
                    variant={isEditingRow ? 'secondary' : 'outline'}
                    size="icon"
                    pointer
                    aria-label={`Edit ${lesson.subject}`}
                    aria-expanded={isEditingRow}
                    class="size-9 rounded-xl"
                    onclick={() => openEditForm(idx)}
                  >
                    <PencilIcon class="size-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    pointer
                    aria-label={`Hapus ${lesson.subject}`}
                    class="size-9 rounded-xl text-destructive hover:bg-destructive/10 hover:text-destructive"
                    onclick={() => removeLesson(idx)}
                  >
                    <Trash2Icon class="size-4" />
                  </Button>
                </div>
              </div>

              {#if isEditingRow}
                <div
                  transition:slide={{ duration: 220, easing: cubicOut }}
                  class="mt-4 border-t border-border/60 pt-4 sm:pl-6"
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
  </div>
</div>
