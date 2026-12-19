<script lang="ts">
import IconClock from '@tabler/icons-svelte-runes/icons/clock';
import IconBarbell from '@tabler/icons-svelte-runes/icons/barbell';
import IconMoonStars from '@tabler/icons-svelte-runes/icons/moon-stars';
import IconNotebook from '@tabler/icons-svelte-runes/icons/notebook';
import { Skeleton } from '#lib/components/ui/skeleton/index.ts';
import type { MemberDay } from '#lib/types/habit.ts';
import {
  attendanceCopy,
  checkinAt,
  fmtTime,
  IBADAH,
  isLateCheck,
  lateLabel,
  level,
} from '#lib/constants/habit-data.ts';
import { cn } from '#lib/utils.ts';
import DetailBlock from './DetailBlock.svelte';
import Pill from './Pill.svelte';
import Row from './Row.svelte';

let {
  day,
  picked,
  loading,
  date,
  holidaysVersion = 0,
  onProofOpen,
}: {
  day: MemberDay | null;
  picked: boolean;
  loading: boolean;
  date: Date | null;
  holidaysVersion?: number;
  onProofOpen: (proof: { label: string; filename: string }) => void;
} = $props();

const SKELETON_BLOCKS = ['ibadah', 'hadir', 'olahraga', 'belajar'] as const;

const copy = $derived.by(() => {
  void holidaysVersion;
  return attendanceCopy(date ?? new Date());
});

const checkedAt = $derived(day ? checkinAt(day.check) : null);

const late = $derived.by(() => {
  void holidaysVersion;
  return day ? isLateCheck(day.check) : false;
});

const attendanceStatusText = $derived.by(() => {
  void holidaysVersion;
  if (!checkedAt) return '';
  return late ? lateLabel(checkedAt) : copy.ok;
});
</script>

{#snippet proofs(items: { label: string; url: string | null }[])}
  {#each items as it (it.label)}
    {#if !it.url}
      <Row label={it.label} value="Belum ada" />
    {:else}
      {@const filename = it.url}
      <div class="flex items-center justify-between gap-3">
        <dt class="text-muted-foreground">{it.label}</dt>
        <dd>
          <button
            type="button"
            onclick={() => onProofOpen({ label: it.label, filename })}
            class="cursor-pointer font-medium text-sky-600 underline-offset-2 hover:underline dark:text-sky-400"
          >
            Lihat bukti
          </button>
        </dd>
      </div>
    {/if}
  {/each}
{/snippet}

{#if !picked}
  <p class="flex h-40 items-center justify-center rounded-xl bg-secondary text-sm text-muted-foreground dark:bg-secondary/40">
    Pilih tanggal di kalender
  </p>
{:else if loading}
  <div class="grid gap-4 sm:grid-cols-2">
    {#each SKELETON_BLOCKS as block (block)}
      <div class="rounded-xl bg-secondary p-4 dark:bg-secondary/40">
        <div class="mb-4 flex items-center gap-2">
          <Skeleton class="size-4 rounded-full" />
          <Skeleton class="h-4 w-28" />
        </div>
        <div class="space-y-2.5">
          <Skeleton class="h-3.5 w-4/5" />
          <Skeleton class="h-3.5 w-3/5" />
          <Skeleton class="h-3.5 w-2/3" />
        </div>
      </div>
    {/each}
    <Skeleton class="h-3.5 w-56 sm:col-span-2" />
  </div>
{:else if !day}
  <p class="flex h-40 items-center justify-center rounded-xl bg-secondary text-sm text-muted-foreground dark:bg-secondary/40">
    Tidak ada catatan pada tanggal ini
  </p>
{:else}
  {@const journal = day.journal}
  {@const check = day.check}
  <div class="grid gap-4 sm:grid-cols-2">
    <DetailBlock icon={IconMoonStars} title="Ibadah" tone="text-violet-500">
      <ul class="space-y-1.5">
        {#each IBADAH as item (item.field)}
          <li class="flex items-center justify-between gap-2">
            <span class="text-sm text-muted-foreground dark:text-foreground">
              {item.label}
            </span>
            <Pill ok={journal?.[item.field] === true}>
              {journal?.[item.field] === true ? 'Selesai' : 'Belum'}
            </Pill>
          </li>
        {/each}
      </ul>
    </DetailBlock>

    <DetailBlock
      icon={IconClock}
      title={copy.title}
      tone="text-sky-500"
      info={copy.title === 'Bangun Pagi'
        ? 'Sabtu dan Minggu modul ini jadi Bangun Pagi dengan batas 06:01. Lewat jam itu tetap tercatat, tapi berstatus kesiangan, kesorean setelah 15:00, kemalaman setelah 18:00, dan semuanya memutus streak.'
        : 'Absensi dibuka 06:00. Lewat 07:01 tetap tercatat hadir tapi berstatus terlambat, dan streak anggota putus.'}
    >
      {#if checkedAt}
        <p class="text-sm tabular-nums text-muted-foreground dark:text-foreground">
          <span
            class={cn(
              'font-medium',
              late
                ? 'text-amber-600 dark:text-amber-400'
                : 'text-emerald-600 dark:text-emerald-400',
            )}
          >
            {attendanceStatusText}
          </span>{' '}
          pada {fmtTime(checkedAt)}
        </p>
      {:else}
        <p class="text-sm text-muted-foreground">Tidak absen</p>
      {/if}
    </DetailBlock>

    <DetailBlock icon={IconBarbell} title="Olahraga" tone="text-emerald-500">
      {#if journal?.did_sport === true}
        <dl class="space-y-1 text-sm tabular-nums text-muted-foreground dark:text-foreground">
          <Row label="Jenis" value={journal.sport_type || '-'} />
          <Row
            label="Durasi"
            value={journal.sport_duration
              ? `${journal.sport_duration} menit`
              : '-'}
          />
          {@render proofs([
            { label: 'Olahraga', url: journal.sport_proof_url },
          ])}
        </dl>
      {:else if journal?.did_sport === false}
        <p class="text-sm text-muted-foreground dark:text-foreground">
          Tidak olahraga{journal.sport_skip_reason
            ? `: ${journal.sport_skip_reason}`
            : '.'}
        </p>
      {:else}
        <p class="text-sm text-muted-foreground">Belum dijawab</p>
      {/if}
    </DetailBlock>

    <DetailBlock
      icon={IconNotebook}
      title="Gemar Belajar"
      tone="text-amber-500"
    >
      {#if journal?.did_study === true}
        <dl class="space-y-1 text-sm text-muted-foreground dark:text-foreground">
          <Row label="Topik" value={journal.study_about || '-'} />
          <Row label="Media" value={journal.study_media || '-'} />
          {@render proofs([
            { label: 'Mulai', url: journal.study_start_proof_url },
            { label: 'Selesai', url: journal.study_end_proof_url },
          ])}
        </dl>
      {:else if journal?.did_study === false}
        <p class="text-sm text-muted-foreground dark:text-foreground">
          Tidak belajar{journal.study_skip_reason
            ? `: ${journal.study_skip_reason}`
            : '.'}
        </p>
      {:else}
        <p class="text-sm text-muted-foreground">Belum dijawab</p>
      {/if}
    </DetailBlock>

    <p class="text-xs tabular-nums text-muted-foreground sm:col-span-2">
      {level(journal, check)} dari 4 modul selesai pada tanggal ini
    </p>
  </div>
{/if}
