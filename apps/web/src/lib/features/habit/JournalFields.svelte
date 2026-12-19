<script lang="ts">
import IconCheck from '@tabler/icons-svelte-runes/icons/check';
import IconClock from '@tabler/icons-svelte-runes/icons/clock';
import IconBarbell from '@tabler/icons-svelte-runes/icons/barbell';
import IconLoader2 from '@tabler/icons-svelte-runes/icons/loader-2';
import IconLock from '@tabler/icons-svelte-runes/icons/lock';
import IconMoonStars from '@tabler/icons-svelte-runes/icons/moon-stars';
import IconNotebook from '@tabler/icons-svelte-runes/icons/notebook';
import IconUpload from '@tabler/icons-svelte-runes/icons/upload';
import IconX from '@tabler/icons-svelte-runes/icons/x';
import type { Snippet } from 'svelte';
import { scale, slide } from 'svelte/transition';
import { fileUrl } from '#lib/client/api.ts';
import InfoHint from '#lib/components/shared/InfoHint.svelte';
import { Button } from '#lib/components/ui/button/index.ts';
import { Checkbox } from '#lib/components/ui/checkbox/index.ts';
import { Input } from '#lib/components/ui/input/index.ts';
import {
  attendanceCopy,
  attendanceWindow,
  checkinAt,
  fmtDate,
  fmtTime,
  IBADAH,
  isLateCheck,
  isWakeDay,
  lateLabel,
  SPORT_TYPES,
} from '#lib/constants/habit-data.ts';
import type { Check, Journal, ModuleKey } from '#lib/types/habit.ts';
import { cn } from '#lib/utils.ts';
import type { UploadProgress } from './types.ts';

let {
  data,
  editable,
  busy,
  uploading,
  reduce,
  selected,
  now,
  check,
  status,
  update,
  pickPhoto,
  checkIn,
}: {
  data: Journal;
  editable: boolean;
  busy: boolean;
  uploading: UploadProgress | null;
  reduce: boolean;
  selected: Date;
  now: Date;
  check: Check | null;
  status: {
    ibadah: boolean;
    hadir: boolean;
    olahraga: boolean;
    belajar: boolean;
  };
  update: (fn: (prev: Journal) => Journal) => void;
  pickPhoto: (
    file: File | undefined,
    field: string,
    apply: (prev: Journal, filename: string) => Journal,
  ) => Promise<void>;
  checkIn: () => void;
} = $props();

const TONES: Record<ModuleKey, string> = {
  ibadah: 'text-violet-500',
  hadir: 'text-sky-500',
  olahraga: 'text-emerald-500',
  belajar: 'text-amber-500',
};

const formatBytes = (n: number) =>
  n >= 1024 ** 2
    ? `${(n / 1024 ** 2).toFixed(1)} MB`
    : n >= 1024
      ? `${Math.round(n / 1024)} KB`
      : `${n} B`;

const copy = $derived(attendanceCopy(selected));
const checkedAt = $derived(checkinAt(check));
// Attendance is measured for the current day only, so it always follows the clock.
const isToday = $derived(fmtDate(selected) === fmtDate(now));
const gate = $derived(editable && isToday ? attendanceWindow(now) : 'closed');
</script>

{#snippet Tick(show: boolean)}
  {#if show}
    <span
      transition:scale={{ duration: reduce ? 0 : 180, start: 0.4 }}
      class="inline-flex size-5 items-center justify-center rounded-full bg-emerald-500 text-white"
    >
      <IconCheck class="size-3.5" stroke={3} />
    </span>
  {/if}
{/snippet}

{#snippet Reveal(show: boolean, children: Snippet)}
  {#if show}
    <div
      transition:slide={{ duration: reduce ? 0 : 280 }}
      class="overflow-hidden"
    >
      {@render children()}
    </div>
  {/if}
{/snippet}

{#snippet PhotoBox({
  label,
  photo,
  disabled,
  photoUploading,
  lockedHint,
  onPick,
  onClear,
}: {
  label: string;
  photo: string | null;
  disabled: boolean;
  photoUploading?: UploadProgress | null;
  lockedHint?: string;
  onPick: (file: File | undefined) => void;
  onClear: () => void;
})}
  {@const pct = photoUploading
    ? Math.min(99, Math.round((photoUploading.sent / photoUploading.total) * 100))
    : 0}
  <div class="flex flex-col gap-2">
    <span class="flex items-center gap-2 text-sm font-medium text-foreground dark:text-foreground">
      {label}
      {@render Tick(!!photo)}
    </span>
    <div class="relative">
      {#if photo && !disabled}
        <button
          type="button"
          onclick={onClear}
          aria-label={`Hapus ${label.toLowerCase()}`}
          class="absolute top-2 right-2 z-10 grid size-8 cursor-pointer place-items-center rounded-full bg-brand-navy/70 text-white transition-colors hover:bg-brand-navy/90 focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:outline-none"
        >
          <IconX class="size-5" />
        </button>
      {/if}
      <label
        class={cn(
          'relative flex flex-col items-center justify-center overflow-hidden rounded-xl border border-dashed border-border bg-secondary/60 transition-colors dark:border-border dark:bg-secondary/40',
          !photo && 'min-h-36',
          photo && 'h-64',
          disabled
            ? 'cursor-not-allowed opacity-70'
            : 'cursor-pointer hover:border-border hover:bg-secondary/60 dark:hover:border-border',
        )}
      >
        <input
          type="file"
          accept="image/*"
          class="hidden"
          {disabled}
          onchange={(e) => {
            const file = e.currentTarget.files?.[0];
            e.currentTarget.value = '';
            onPick(file);
          }}
        />
        {#if photo}
          <img
            src={fileUrl(photo)}
            alt={label}
            class="absolute inset-0 size-full object-contain"
          />
        {:else if photoUploading}
          <IconLoader2 class="mb-2 size-7 animate-spin text-muted-foreground" />
          <p class="mb-1.5 text-sm font-semibold tabular-nums text-muted-foreground">
            {pct}%
          </p>
          <div class="h-1.5 w-2/3 overflow-hidden rounded-full bg-muted">
            <div
              class="h-full w-full origin-left rounded-full bg-foreground transition-transform duration-200"
              style:transform={`scaleX(${pct / 100})`}
            ></div>
          </div>
          <p class="mt-1.5 text-xs tabular-nums text-muted-foreground">
            {formatBytes(photoUploading.sent)} / {formatBytes(photoUploading.total)}
          </p>
          {#if photoUploading.sent >= photoUploading.total}
            <p class="mt-1 text-xs font-medium text-muted-foreground">
              Sedang dikompres
            </p>
          {/if}
        {:else}
          {#if lockedHint}
            <IconLock class="mb-2 size-7 text-muted-foreground" />
          {:else}
            <IconUpload class="mb-2 size-7 text-muted-foreground" />
          {/if}
          <p class="text-sm text-muted-foreground">
            {lockedHint ?? 'Klik untuk upload'}
          </p>
          {#if !lockedHint}
            <p class="text-xs text-muted-foreground">
              Otomatis dikompres
            </p>
          {/if}
        {/if}
      </label>
    </div>
  </div>
{/snippet}

{#snippet TriState({
  value,
  disabled,
  label,
  onChange,
}: {
  value: boolean | null;
  disabled: boolean;
  label: string;
  onChange: (v: boolean | null) => void;
})}
  <div
    role="group"
    aria-label={label}
    class="flex shrink-0 overflow-hidden rounded-lg border border-border dark:border-border"
  >
    {#each [true, false] as choice (choice)}
      {@const active = value === choice}
      <button
        type="button"
        {disabled}
        aria-pressed={active}
        onclick={() => onChange(active ? null : choice)}
        class={cn(
          'px-3 py-1.5 text-xs font-semibold transition-colors',
          !disabled && 'cursor-pointer',
          disabled && 'cursor-not-allowed opacity-60',
          choice ? 'border-r border-border dark:border-border' : undefined,
          active && choice && 'bg-emerald-500 text-white',
          active && !choice && 'bg-muted-foreground text-white',
          !active &&
            'bg-transparent text-muted-foreground hover:bg-secondary',
        )}
      >
        {choice ? 'Ya' : 'Tidak'}
      </button>
    {/each}
  </div>
{/snippet}

{#snippet Question({
  text,
  value,
  disabled,
  onChange,
}: {
  text: string;
  value: boolean | null;
  disabled: boolean;
  onChange: (v: boolean | null) => void;
})}
  <div class="flex flex-wrap items-center justify-between gap-3">
    <p class="text-sm font-medium text-foreground dark:text-foreground">
      {text}
    </p>
    {@render TriState({ value, disabled, label: text, onChange })}
  </div>
{/snippet}

{#snippet Field({
  label,
  hint,
  done,
  children,
}: {
  label: string;
  hint?: string;
  done?: boolean;
  children: Snippet;
})}
  <div class="space-y-2">
    <span class="flex items-center gap-2 text-sm font-medium text-foreground dark:text-foreground">
      {label}
      {@render Tick(!!done)}
    </span>
    {@render children()}
    {#if hint}
      <span class="text-xs text-muted-foreground">{hint}</span>
    {/if}
  </div>
{/snippet}

<!-- Section 0: Ibadah -->
<section
  class="section-enter border-border/70 pt-0 py-8 dark:border-border"
  style="--sec-delay: 0ms"
>
  <h2 class="mb-5 flex items-center gap-2.5">
    <IconMoonStars class={cn('size-6', TONES.ibadah)} />
    <span class="text-xl font-semibold text-foreground dark:text-foreground">
      Ibadah
    </span>
    <InfoHint
      label="Ibadah"
      text="Centang tiap salat sunah yang kamu kerjakan hari ini: Salat Duha (5 poin), Salat Tahajud (7 poin), Salat Qobliyah Subuh (4 poin), dan Salat Ba'diah Isya (4 poin). Total maksimal 20 poin."
    />
    {@render Tick(status.ibadah)}
  </h2>
  <ul class="divide-y divide-border/70 dark:divide-border">
    {#each IBADAH as { label, field } (field)}
      <li>
        <div
          class={cn(
            'flex items-center gap-3 py-3',
            editable ? 'cursor-pointer' : 'cursor-not-allowed opacity-70',
          )}
        >
          <Checkbox
            id={field}
            bind:checked={
              () => data[field] === true,
              (checked) =>
                update((d) => ({
                  ...d,
                  [field]: typeof checked === 'boolean' ? checked : null,
                }))
            }
            disabled={!editable}
          />
          <label
            for={field}
            class={cn(
              'text-sm font-medium text-foreground dark:text-foreground',
              editable && 'cursor-pointer',
            )}
          >
            {label}
          </label>
          <span class="ml-auto">
            {@render Tick(data[field] === true)}
          </span>
        </div>
      </li>
    {/each}
  </ul>
</section>

<!-- Section 1: Kehadiran / Bangun Pagi -->
<section
  class="section-enter border-t border-border/70 py-8 dark:border-border"
  style="--sec-delay: 70ms"
>
  <h2 class="mb-5 flex items-center gap-2.5">
    <IconClock class={cn('size-6', TONES.hadir)} />
    <span class="text-xl font-semibold text-foreground dark:text-foreground">
      {copy.title}
    </span>
    <InfoHint
      label={copy.title}
      text={isWakeDay(selected)
        ? 'Bangun Pagi bernilai maksimal 30 poin (00:00-06:00). Berkurang 1 poin tiap jam keterlambatan (06:01-07:00 bernilai 29 poin, 07:01-08:00 bernilai 28 poin, dan seterusnya).'
        : 'Kehadiran bernilai maksimal 30 poin (00:00-07:00). Berkurang 1 poin tiap jam keterlambatan (07:01-08:00 bernilai 29 poin, 08:01-09:00 bernilai 28 poin, dan seterusnya).'}
    />
    {@render Tick(status.hadir)}
  </h2>

  {#if checkedAt}
    <p class="mb-4 text-sm">
      <span
        class={cn(
          'font-semibold',
          isLateCheck(check)
            ? 'text-amber-600 dark:text-amber-400'
            : 'text-emerald-600 dark:text-emerald-400',
        )}
      >
        {isLateCheck(check) ? lateLabel(checkedAt) : copy.ok}
      </span>
      <span class="text-muted-foreground">
        {' '}pada {fmtTime(checkedAt)}
      </span>
    </p>
  {/if}

  <Button
    variant="special"
    size="lg"
    pointer
    disabled={!editable || !isToday || !!checkedAt || gate === 'closed' || busy}
    class="w-full border-(--brand-primary-deep) sm:w-auto sm:min-w-48"
    onclick={checkIn}
  >
    {#if checkedAt}
      <IconCheck /> {copy.doneAction}
    {:else if !editable}
      Tidak tercatat
    {:else if !isToday}
      Hanya untuk hari ini
    {:else if gate === 'closed'}
      Absensi belum dibuka
    {:else}
      {copy.action}
    {/if}
  </Button>

  {#if !checkedAt && !isToday}
    <p class="mt-2 text-xs text-muted-foreground">
      {copy.title} hanya bisa dicatat pada hari itu sendiri.
    </p>
  {/if}
  {#if !checkedAt && isToday && editable}
    <p class="mt-2 text-xs text-muted-foreground">
      {#if gate === 'closed'}
        Absensi dibuka pukul 06:00
      {:else if gate === 'open'}
        {copy.verb} sebelum {copy.deadline} supaya tidak tercatat {copy.late.toLowerCase()}
      {:else}
        Lewat {copy.deadline}, {copy.noun} akan tercatat {lateLabel(now).toLowerCase()}
      {/if}
    </p>
  {/if}
  {#if !checkedAt && !editable}
    <p class="mt-2 text-xs text-muted-foreground">
      Tidak ada catatan {copy.noun} pada tanggal ini
    </p>
  {/if}
</section>

<!-- Section 2: Olahraga -->
<section
  class="section-enter border-t border-border/70 py-8 dark:border-border"
  style="--sec-delay: 140ms"
>
  <h2 class="mb-5 flex items-center gap-2.5">
    <IconBarbell class={cn('size-6', TONES.olahraga)} />
    <span class="text-xl font-semibold text-foreground dark:text-foreground">
      Olahraga
    </span>
    <InfoHint
      label="Olahraga"
      text="Maksimal 25 poin: Olahraga (Ya=3 poin, Tidak=1 poin), Jenis olahraga (5 poin), Durasi (5 poin), Bukti foto (12 poin), atau Alasan jika tidak olahraga (2 poin). Tiap field menambah poin secara langsung."
    />
    {@render Tick(status.olahraga)}
  </h2>

  {@render Question({
    text: 'Apakah kamu berolahraga hari ini?',
    value: data.did_sport,
    disabled: !editable,
    onChange: (done) =>
      update((d) => ({
        ...d,
        did_sport: done,
        sport_skip_reason: null,
        ...(done === true
          ? {}
          : {
              sport_type: null,
              sport_duration: null,
              sport_proof_url: null,
            }),
      })),
  })}

  {#snippet sportYesFields()}
    <div class="grid gap-4 pt-4 sm:grid-cols-2">
      {#snippet sportTypeSelect()}
        <select
          value={data.sport_type ?? ''}
          disabled={!editable}
          onchange={(e) => {
            const val = e.currentTarget.value || null;
            update((d) => ({ ...d, sport_type: val }));
          }}
          class="h-9 w-full cursor-pointer rounded-lg border border-border bg-card px-2.5 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-60 dark:border-border dark:bg-secondary dark:text-foreground"
        >
          <option
            value=""
            class="bg-card text-foreground dark:bg-secondary dark:text-foreground"
          >
            Pilih jenis olahraga
          </option>
          {#each SPORT_TYPES as s (s)}
            <option
              value={s}
              class="bg-card text-foreground dark:bg-secondary dark:text-foreground"
            >
              {s}
            </option>
          {/each}
        </select>
      {/snippet}
      {@render Field({
        label: 'Olahraga apa yang kamu lakukan?',
        children: sportTypeSelect,
      })}

      {#snippet sportDurationInput()}
        <Input
          type="number"
          min={1}
          max={600}
          inputmode="numeric"
          placeholder="30"
          disabled={!editable}
          bind:value={
            () => data.sport_duration ?? '',
            (v) =>
              update((d) => ({
                ...d,
                sport_duration:
                  v === '' || v === null || v === undefined ? null : Number(v),
              }))
          }
          class="h-9"
        />
      {/snippet}
      {@render Field({
        label: 'Berapa menit kamu berolahraga?',
        children: sportDurationInput,
      })}

      <div class="sm:col-span-2">
        {@render PhotoBox({
          label: 'Mana bukti olahragamu?',
          photo: data.sport_proof_url,
          disabled: !editable || busy,
          photoUploading:
            uploading?.field === 'sport_proof_url' ? uploading : null,
          onPick: (file) =>
            pickPhoto(file, 'sport_proof_url', (d, sport_proof_url) => ({
              ...d,
              sport_proof_url,
            })),
          onClear: () => update((d) => ({ ...d, sport_proof_url: null })),
        })}
      </div>
    </div>
  {/snippet}
  {@render Reveal(data.did_sport === true, sportYesFields)}

  {#snippet sportNoFields()}
    <div class="pt-4">
      {#snippet sportSkipInput()}
        <Input
          placeholder="Contoh: saya capek"
          disabled={!editable}
          bind:value={
            () => data.sport_skip_reason ?? '',
            (v) =>
              update((d) => ({
                ...d,
                sport_skip_reason: typeof v === 'string' ? v : '',
              }))
          }
          class="h-9"
        />
      {/snippet}
      {@render Field({
        label: 'Kenapa kamu tidak berolahraga?',
        done: !!data.sport_skip_reason?.trim(),
        children: sportSkipInput,
      })}
    </div>
  {/snippet}
  {@render Reveal(data.did_sport === false, sportNoFields)}
</section>

<!-- Section 3: Gemar Belajar -->
<section
  class="section-enter border-t border-border/70 py-8 pb-0 dark:border-border"
  style="--sec-delay: 210ms"
>
  <h2 class="mb-5 flex items-center gap-2.5">
    <IconNotebook class={cn('size-6', TONES.belajar)} />
    <span class="text-xl font-semibold text-foreground dark:text-foreground">
      Gemar Belajar
    </span>
    <InfoHint
      label="Gemar Belajar"
      text="Maksimal 25 poin: Belajar (Ya=3 poin, Tidak=1 poin), Topik (4 poin), Media (4 poin), Bukti mulai (7 poin), Bukti selesai (7 poin), atau Alasan jika tidak belajar (2 poin). Tiap field menambah poin secara langsung."
    />
    {@render Tick(status.belajar)}
  </h2>

  {@render Question({
    text: 'Apakah kamu belajar hari ini?',
    value: data.did_study,
    disabled: !editable,
    onChange: (done) =>
      update((d) => ({
        ...d,
        did_study: done,
        study_skip_reason: null,
        ...(done === true
          ? {}
          : {
              study_about: null,
              study_media: null,
              study_start_proof_url: null,
              study_end_proof_url: null,
            }),
      })),
  })}

  {#snippet studyYesFields()}
    <div class="grid gap-4 pt-4 sm:grid-cols-2">
      {#snippet studyAboutInput()}
        <Input
          placeholder="Contoh: struktur data - linked list"
          disabled={!editable}
          bind:value={
            () => data.study_about ?? '',
            (v) =>
              update((d) => ({
                ...d,
                study_about: typeof v === 'string' ? v : '',
              }))
          }
          class="h-9"
        />
      {/snippet}
      {@render Field({
        label: 'Kamu belajar tentang apa?',
        children: studyAboutInput,
      })}

      {#snippet studyMediaInput()}
        <Input
          placeholder="Contoh: buku paket, video YouTube"
          disabled={!editable}
          bind:value={
            () => data.study_media ?? '',
            (v) =>
              update((d) => ({
                ...d,
                study_media: typeof v === 'string' ? v : '',
              }))
          }
          class="h-9"
        />
      {/snippet}
      {@render Field({
        label: 'Kamu belajar pakai media apa?',
        children: studyMediaInput,
      })}

      {@render PhotoBox({
        label: 'Mana bukti kamu mulai belajar?',
        photo: data.study_start_proof_url,
        disabled: !editable || busy,
        photoUploading:
          uploading?.field === 'study_start_proof_url' ? uploading : null,
        onPick: (file) =>
          pickPhoto(
            file,
            'study_start_proof_url',
            (d, study_start_proof_url) => ({
              ...d,
              study_start_proof_url,
            }),
          ),
        onClear: () =>
          update((d) => ({
            ...d,
            study_start_proof_url: null,
            study_end_proof_url: null,
          })),
      })}

      {@render PhotoBox({
        label: 'Mana bukti kamu selesai belajar?',
        photo: data.study_end_proof_url,
        disabled: !editable || busy || !data.study_start_proof_url,
        lockedHint: data.study_start_proof_url
          ? undefined
          : 'Upload bukti mulai dulu',
        photoUploading:
          uploading?.field === 'study_end_proof_url' ? uploading : null,
        onPick: (file) =>
          pickPhoto(
            file,
            'study_end_proof_url',
            (d, study_end_proof_url) => ({
              ...d,
              study_end_proof_url,
            }),
          ),
        onClear: () => update((d) => ({ ...d, study_end_proof_url: null })),
      })}

      {#if !(data.study_start_proof_url && data.study_end_proof_url)}
        <p class="text-xs text-muted-foreground sm:col-span-2">
          Upload kedua bukti (mulai dan selesai) untuk mendapatkan
          masing-masing 7 poin (total 14 poin)
        </p>
      {/if}
    </div>
  {/snippet}
  {@render Reveal(data.did_study === true, studyYesFields)}

  {#snippet studyNoFields()}
    <div class="pt-4">
      {#snippet studySkipInput()}
        <Input
          placeholder="Contoh: saya tertidur"
          disabled={!editable}
          bind:value={
            () => data.study_skip_reason ?? '',
            (v) =>
              update((d) => ({
                ...d,
                study_skip_reason: typeof v === 'string' ? v : '',
              }))
          }
          class="h-9"
        />
      {/snippet}
      {@render Field({
        label: 'Kenapa kamu tidak belajar?',
        done: !!data.study_skip_reason?.trim(),
        children: studySkipInput,
      })}
    </div>
  {/snippet}
  {@render Reveal(data.did_study === false, studyNoFields)}
</section>

<style>
@keyframes section-in {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.section-enter {
  animation: section-in 0.35s cubic-bezier(0.22, 1, 0.36, 1) both;
  animation-delay: var(--sec-delay, 0ms);
}
</style>
