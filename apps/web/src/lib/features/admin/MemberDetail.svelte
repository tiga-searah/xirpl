<script lang="ts">
import ArrowLeftIcon from '@lucide/svelte/icons/arrow-left';
import CalendarDaysIcon from '@lucide/svelte/icons/calendar-days';
import ClockIcon from '@lucide/svelte/icons/clock';
import FlameIcon from '@lucide/svelte/icons/flame';
import ShieldAlertIcon from '@lucide/svelte/icons/shield-alert';
import { fly } from 'svelte/transition';
import InfoHint from '#lib/components/shared/InfoHint.svelte';
import TrendArea from '#lib/components/shared/TrendArea.svelte';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '#lib/components/ui/card/index.ts';
import {
  fetchMemberDay,
  fetchMemberDetail,
  type Member,
  type MemberDay,
  type MemberDetail as MemberDetailData,
} from '#lib/constants/habit-admin.ts';
import {
  fmtDate,
  MODULES,
  MONTHS,
  toLocalDate,
} from '#lib/constants/habit-data.ts';
import { cn } from '#lib/utils.ts';
import { computeModuleProgress } from './charts/chart-utils.ts';
import HeatCalendar from './charts/HeatCalendar.svelte';
import ModuleRadar from './charts/ModuleRadar.svelte';
import DashboardSkeleton from './DashboardSkeleton.svelte';
import DayDetail from './DayDetail.svelte';
import ProofModal from './ProofModal.svelte';
import Stat from './Stat.svelte';

let {
  member,
  month,
  holidaysVersion = 0,
  onBack,
}: {
  member: Member;
  month: Date;
  holidaysVersion?: number;
  onBack: () => void;
} = $props();

let row = $state<MemberDetailData | null>(null);
let day = $state<number | null>(null);
let detail = $state<MemberDay | null>(null);
let detailLoading = $state(false);
let proof = $state<{ label: string; filename: string } | null>(null);
let reduce = $state(false);

$effect(() => {
  if (typeof window === 'undefined') return;
  reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
});

$effect(() => {
  const memberId = member.id;
  const targetMonth = month;
  let alive = true;
  row = null;
  day = null;
  proof = null;
  fetchMemberDetail(memberId, targetMonth)
    .then((d) => {
      if (alive) row = d;
    })
    .catch(() => {});
  return () => {
    alive = false;
  };
});

$effect(() => {
  const memberId = member.id;
  const targetMonth = month;
  const selectedDay = day;
  if (selectedDay === null) {
    detail = null;
    detailLoading = false;
    return;
  }
  let alive = true;
  detail = null;
  detailLoading = true;
  const date = fmtDate(
    new Date(targetMonth.getFullYear(), targetMonth.getMonth(), selectedDay),
  );
  fetchMemberDay(memberId, date)
    .then((d) => {
      if (alive) detail = d;
    })
    .catch(() => {
      if (alive) detail = null;
    })
    .finally(() => {
      if (alive) detailLoading = false;
    });
  return () => {
    alive = false;
  };
});

const moduleProgress = $derived(
  row
    ? computeModuleProgress(
        row.modules,
        row.moduleTotals,
        row.elapsedDays ?? row.tracked,
        1,
      )
    : [],
);

const moduleDotByKey = Object.fromEntries(MODULES.map((m) => [m.key, m.dot]));
</script>

{#if !row}
  <DashboardSkeleton bare />
{:else}
  <div in:fly={{ y: reduce ? 0 : 12, duration: reduce ? 0 : 350 }}>
    <div class="mb-6 flex flex-wrap items-center justify-between gap-3">
      <div>
        <button
          type="button"
          onclick={onBack}
          class="mb-2 inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg pr-2 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeftIcon class="size-4" /> Semua anggota
        </button>
        <h2 class="font-display text-2xl font-extrabold tracking-tight text-foreground dark:text-white">
          {member.name}
        </h2>
        <p class="text-sm text-muted-foreground">
          NIS {member.nis} · {row.logged} dari {row.tracked} hari terisi
        </p>
      </div>
      <div class="flex flex-col items-end gap-1 sm:flex-row sm:items-baseline sm:gap-4">
        <div class="flex items-baseline gap-2">
          <span class="font-display text-3xl font-extrabold tabular-nums text-foreground dark:text-foreground">
            {row.totalScore ?? row.score * row.tracked}
          </span>
          <span class="text-sm text-muted-foreground">total poin</span>
        </div>
        <div class="flex items-baseline gap-1.5 border-t border-border/50 pt-1 sm:border-l sm:border-t-0 sm:pt-0 sm:pl-4">
          <span class="font-display text-2xl font-extrabold tabular-nums text-foreground dark:text-foreground">
            {row.score}%
          </span>
          <span class="text-xs text-muted-foreground">
            rata-rata harian
          </span>
        </div>
      </div>
    </div>

    <div class="grid grid-cols-2 gap-4 lg:grid-cols-4">
      <Stat
        icon={FlameIcon}
        label="Streak berjalan"
        value={`${row.streak}`}
        hint={row.since
          ? `terakhir absen ${toLocalDate(row.since).toLocaleDateString('id-ID', { day: 'numeric', month: 'long' })}`
          : 'belum pernah absen'}
        tone="orange"
        info="Rentetan hari berturut-turut anggota ini punya catatan absen, dihitung mundur dari absen terakhir lintas bulan. Satu hari terlewat memutusnya."
      />
      <Stat
        icon={CalendarDaysIcon}
        label="Hari penuh"
        value={`${row.perfect}`}
        hint={`dari ${row.tracked} hari`}
        tone="emerald"
        info="Jumlah hari di bulan ini yang keempat modulnya selesai semua. Hari yang cuma sebagian terisi tidak dihitung."
      />
      <Stat
        icon={ClockIcon}
        label="Terlambat"
        value={`${row.late}`}
        hint="absen lewat batas"
        tone="sky"
        info="Berapa kali anggota ini absen lewat batas bulan ini. Batasnya 07:01 pada hari sekolah, dan 06:01 untuk Bangun Pagi di Sabtu dan Minggu — kesiangan, kesorean setelah 15:00, kemalaman setelah 18:00. Tetap tercatat hadir."
      />
      <Stat
        icon={ShieldAlertIcon}
        label="Tanpa absen"
        value={`${row.absent}`}
        hint="tidak tercatat hadir"
        tone="rose"
        info="Hari di bulan ini yang sama sekali tidak diabsen. Beda dengan Terlambat: di sini tidak ada catatan kehadiran sama sekali."
      />
    </div>

    <div class="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
      <Card class="lg:col-span-2">
        <CardHeader>
          <CardTitle class="flex items-center gap-2 text-lg font-bold tracking-tight">
            Tren harian{' '}
            <InfoHint
              label="Tren harian"
              text="Persen ketuntasan anggota ini per tanggal (0–100%)."
            />
          </CardTitle>
          <CardDescription>
            Persentase ketuntasan tiap tanggal.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <TrendArea series={row.series} name={member.name} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle class="flex items-center gap-2 text-lg font-bold tracking-tight">
            Profil modul{' '}
            <InfoHint
              label="Profil modul"
              text="Persen ketuntasan per modul untuk anggota ini bulan ini. Angka di daftar bawah radar adalah nilai yang sama dalam bentuk pasti."
            />
          </CardTitle>
          <CardDescription>Kekuatan dan kelemahan.</CardDescription>
        </CardHeader>
        <CardContent>
          <ModuleRadar
            stats={row.modules}
            totals={row.moduleTotals}
            days={row.elapsedDays ?? row.tracked}
          />
          <div class="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 border-t border-border/70 pt-4 dark:border-border">
            {#each moduleProgress as mod (mod.key)}
              <div class="flex items-center gap-2">
                <span
                  class={cn('size-2 shrink-0 rounded-full', moduleDotByKey[mod.key])}
                ></span>
                <span class="text-sm text-muted-foreground dark:text-muted-foreground">
                  {mod.label}
                </span>
                <span class="ml-auto text-sm font-semibold tabular-nums text-foreground dark:text-foreground">
                  {mod.collected}/{mod.target} poin{' '}
                  <span class="text-xs font-normal text-muted-foreground">
                    ({mod.pct}%)
                  </span>
                </span>
              </div>
            {/each}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle class="flex items-center gap-2 text-lg font-bold tracking-tight">
            Kalender {MONTHS[month.getMonth()]}{' '}
            <InfoHint
              label="Kalender"
              text="Warna tiap tanggal menunjukkan perolehan poin hari itu. Klik satu tanggal untuk melihat rinciannya di kartu sebelahnya."
            />
          </CardTitle>
          <CardDescription>
            Warna makin pekat berarti makin banyak modul selesai.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <HeatCalendar
            {month}
            levels={row.levels}
            selected={day}
            onSelect={(d) => {
              day = d;
            }}
          />
        </CardContent>
      </Card>

      <Card class="lg:col-span-2">
        <CardHeader>
          <CardTitle class="text-lg font-bold tracking-tight">
            {day === null
              ? 'Rincian hari'
              : `Rincian ${day} ${MONTHS[month.getMonth()]}`}
          </CardTitle>
          <CardDescription>
            {day === null
              ? 'Pilih satu tanggal di kalender.'
              : 'Catatan yang diisi anggota pada tanggal ini.'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <DayDetail
            day={detail}
            picked={day !== null}
            loading={detailLoading}
            date={day === null
              ? null
              : new Date(month.getFullYear(), month.getMonth(), day)}
            {holidaysVersion}
            onProofOpen={(p) => {
              proof = p;
            }}
          />
        </CardContent>
      </Card>
    </div>

    <ProofModal
      {proof}
      onClose={() => {
        proof = null;
      }}
    />
  </div>
{/if}
