<script lang="ts">
import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left';
import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
import DownloadIcon from '@lucide/svelte/icons/download';
import SearchIcon from '@lucide/svelte/icons/search';
import TrendingUpIcon from '@lucide/svelte/icons/trending-up';
import { fly } from 'svelte/transition';
import { goto } from '$app/navigation';
import { page } from '$app/state';
import api from '#lib/client/api.ts';
import HabitScoreNotice from '#lib/components/shared/HabitScoreNotice.svelte';
import InfoHint from '#lib/components/shared/InfoHint.svelte';
import TrendArea from '#lib/components/shared/TrendArea.svelte';
import { Button } from '#lib/components/ui/button/index.ts';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '#lib/components/ui/card/index.ts';
import { Input } from '#lib/components/ui/input/index.ts';
import {
  type ClassSummary,
  downloadRecapPdf,
  fetchClassSummary,
  fetchMemberRows,
  fetchMembers,
  isAdminRole,
  type Member,
  type MemberRow,
} from '#lib/constants/habit-admin.ts';
import { MONTHS, setHolidays } from '#lib/constants/habit-data.ts';
import type { SessionUser } from '#lib/server/auth/session.ts';
import {
  buildMemberUrl,
  filterAndSortMemberRows,
  findMemberByNis,
  SORTS,
  type SortKey,
  setMonthIndex,
  stepMonthDate,
} from './admin-utils.ts';
import DistributionBars from './charts/DistributionBars.svelte';
import ModuleBars from './charts/ModuleBars.svelte';
import ModuleRadar from './charts/ModuleRadar.svelte';
import DashboardSkeleton from './DashboardSkeleton.svelte';
import Guard from './Guard.svelte';
import MemberDetail from './MemberDetail.svelte';
import MemberTable from './MemberTable.svelte';
import Stat from './Stat.svelte';

let { user = null }: { user?: SessionUser | null } = $props();

const allowed = $derived(isAdminRole(user?.role));

let members = $state<Member[] | null>(null);
let rows = $state<MemberRow[]>([]);
let rowsLoading = $state(true);
let klass = $state<ClassSummary | null>(null);
let month = $state(
  new Date(new Date().getFullYear(), new Date().getMonth(), 1),
);
let query = $state('');
let sort = $state<SortKey>('score');
let exporting = $state(false);
let reduce = $state(false);
let holidaysVersion = $state(0);
let pushedMember = $state(false);

const selectedId = $derived(page.url.searchParams.get('member'));
const selected = $derived(findMemberByNis(members, selectedId));
const visible = $derived(filterAndSortMemberRows(rows, query, sort));

$effect(() => {
  if (typeof window === 'undefined') return;
  reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
});

$effect(() => {
  if (!allowed) return;
  let alive = true;
  const nowYear = new Date().getFullYear();
  const years = Array.from(
    new Set([month.getFullYear(), nowYear, nowYear - 1]),
  );
  Promise.all(
    years.map((y) => api.calendar.holidays.get({ query: { year: String(y) } })),
  )
    .then((responses) => {
      if (!alive) return;
      setHolidays(
        responses.flatMap((r) => (r.data?.data ?? []).map((h) => h.date)),
      );
      holidaysVersion += 1;
    })
    .catch(() => {});
  return () => {
    alive = false;
  };
});

$effect(() => {
  if (!allowed) return;
  let alive = true;
  fetchMembers()
    .then((list) => {
      if (alive) members = list;
    })
    .catch(() => {
      if (alive) members = [];
    });
  return () => {
    alive = false;
  };
});

$effect(() => {
  if (!allowed) return;
  const targetMonth = month;
  let alive = true;
  fetchClassSummary(targetMonth)
    .then((s) => {
      if (alive) klass = s;
    })
    .catch(() => {});
  return () => {
    alive = false;
  };
});

$effect(() => {
  const memberList = members;
  const targetMonth = month;
  if (!memberList) return;
  if (!memberList.length) {
    rows = [];
    rowsLoading = false;
    return;
  }
  let alive = true;
  rowsLoading = true;
  fetchMemberRows(memberList, targetMonth)
    .then((list) => {
      if (alive) rows = list;
    })
    .catch(() => {})
    .finally(() => {
      if (alive) rowsLoading = false;
    });
  return () => {
    alive = false;
  };
});

function exportPdf() {
  exporting = true;
  downloadRecapPdf(month)
    .catch(() => alert('Gagal mengunduh PDF. Coba lagi.'))
    .finally(() => {
      exporting = false;
    });
}

function setMember(nis: number) {
  pushedMember = true;
  void goto(buildMemberUrl(page.url.pathname, nis), { reset: false });
}

function handleBack() {
  if (pushedMember && typeof window !== 'undefined') {
    pushedMember = false;
    window.history.back();
    return;
  }
  void goto(page.url.pathname, { replace: true, reset: false });
}

function stepMonth(delta: number) {
  month = stepMonthDate(month, delta);
}
</script>

{#if !allowed}
  <Guard
    title="Halaman khusus pengajar"
    body={user
      ? 'Akun kamu tidak punya akses ke dasbor ini. Hanya developer, guru, dan wali kelas yang bisa membukanya.'
      : 'Masuk dengan akun pengajar untuk melihat rekap kebiasaan seluruh anggota.'}
  >
    {#snippet action()}
      {#if user}
        <Button variant="special" pointer href="/habit">
          Ke jurnal saya
        </Button>
      {:else}
        <Button
          variant="special"
          pointer
          href={`/login?r=${encodeURIComponent(page.url.pathname + page.url.search)}`}
        >
          Masuk
        </Button>
      {/if}
    {/snippet}
  </Guard>
{:else}
  <div class="bg-background min-h-screen transition-colors duration-300">
    <div class="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <header
        in:fly={{ y: reduce ? 0 : -16, duration: reduce ? 0 : 600 }}
        class="mb-8 space-y-4"
      >
        <div class="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 class="text-3xl font-bold tracking-tight text-foreground md:text-4xl dark:text-white">
              Dasbor Kebiasaan
            </h1>
            <p class="mt-1.5 text-base text-muted-foreground">
              {members?.length ?? 0} anggota ·{' '}
              {month.toLocaleDateString('id-ID', {
                month: 'long',
                year: 'numeric',
              })}
            </p>
          </div>
          <div class="flex items-center gap-3">
            {#if !selected}
              <Button
                variant="outline"
                pointer
                class="relative h-10"
                onclick={exportPdf}
                disabled={exporting}
              >
                <DownloadIcon class="size-4" />
                {exporting ? 'Menyiapkan…' : 'Export PDF'}
                <span class="absolute -top-2 -right-2 rotate-3 rounded-full bg-gradient-to-r from-sky-500 to-blue-600 px-1.5 py-px text-[10px] font-extrabold tracking-wider text-white uppercase shadow-sm">
                  New
                </span>
              </Button>
            {/if}
            <div class="flex items-center gap-1 rounded-xl border border-border p-1 dark:border-border">
              <button
                type="button"
                aria-label="Bulan sebelumnya"
                onclick={() => stepMonth(-1)}
                class="flex size-8 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground dark:hover:bg-secondary dark:hover:text-foreground"
              >
                <ChevronLeftIcon class="size-4" />
              </button>
              <select
                aria-label="Pilih bulan"
                value={month.getMonth()}
                onchange={(e) => {
                  month = setMonthIndex(
                    month,
                    Number(e.currentTarget.value),
                  );
                }}
                class="flex cursor-pointer items-center gap-1 rounded-lg bg-transparent px-2 py-1 text-sm font-semibold text-foreground outline-none hover:bg-secondary dark:text-foreground dark:hover:bg-secondary"
              >
                {#each MONTHS as n, i (n)}
                  <option
                    value={i}
                    class="bg-card text-foreground dark:bg-secondary dark:text-foreground"
                  >
                    {n}
                  </option>
                {/each}
              </select>
              <button
                type="button"
                aria-label="Bulan berikutnya"
                onclick={() => stepMonth(1)}
                class="flex size-8 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground dark:hover:bg-secondary dark:hover:text-foreground"
              >
                <ChevronRightIcon class="size-4" />
              </button>
            </div>
          </div>
        </div>

        <HabitScoreNotice tone="green" />
      </header>

      {#if !members || !klass}
        <DashboardSkeleton bare />
      {:else if selected}
        <MemberDetail
          member={selected}
          {month}
          {holidaysVersion}
          onBack={handleBack}
        />
      {:else}
        <div class="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Stat
            icon={TrendingUpIcon}
            label="Rata-rata kelas"
            value={`${klass.score}%`}
            hint={`${klass.perfect} hari penuh tercatat`}
            tone="emerald"
            info="Rata-rata keterisian jurnal seluruh anggota bulan ini. Hari sempurna bernilai 100% (100 poin)."
          />
          <Stat
            icon={TrendingUpIcon}
            label="Sedang streak"
            value={`${klass.streaking}`}
            hint="anggota ≥ 3 hari beruntun"
            tone="orange"
            info="Berapa anggota yang sedang punya rentetan minimal 3 hari berturut-turut hadir tepat waktu. Dihitung mundur dari hari ini, jadi tidak ikut berubah saat kamu ganti bulan."
          />
          <Stat
            icon={TrendingUpIcon}
            label="Keterlambatan"
            value={`${klass.late}`}
            hint="absen lewat batas bulan ini"
            tone="sky"
            info="Total kejadian absen lewat batas bulan ini. Batasnya 07:01 pada hari sekolah, dan 06:01 untuk Bangun Pagi di Sabtu dan Minggu."
          />
          <Stat
            icon={TrendingUpIcon}
            label="Perlu perhatian"
            value={`${klass.atRisk}`}
            hint="di bawah 50%"
            tone="rose"
            info="Jumlah anggota dengan rata-rata keterisian bulan ini di bawah 50%. Pakai ini untuk memilih siapa yang perlu ditindaklanjuti lebih dulu."
          />
        </div>

        <div class="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Card class="lg:col-span-2">
            <CardHeader>
              <CardTitle class="flex items-center gap-2 text-lg font-bold tracking-tight">
                Tren harian kelas{' '}
                <InfoHint
                  label="Tren harian kelas"
                  text="Tiap titik adalah satu tanggal: rata-rata keterisian seluruh anggota pada hari itu (0–100%)."
                />
              </CardTitle>
              <CardDescription>
                Rata-rata keterisian per tanggal.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <TrendArea series={klass.trend} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle class="flex items-center gap-2 text-lg font-bold tracking-tight">
                Ketuntasan modul{' '}
                <InfoHint
                  label="Ketuntasan modul"
                  text="Radar empat sumbu, satu per modul, membandingkan total poin terkumpul dari seluruh anggota kelas dengan target maksimal bulan ini."
                />
              </CardTitle>
              <CardDescription>Rata-rata seluruh anggota.</CardDescription>
            </CardHeader>
            <CardContent>
              <ModuleRadar
                stats={klass.modules}
                totals={klass.moduleTotals}
                days={klass.elapsedDays}
                multiplier={klass.studentCount}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle class="flex items-center gap-2 text-lg font-bold tracking-tight">
                Sebaran skor{' '}
                <InfoHint
                  label="Sebaran skor"
                  text="Berapa anggota yang jatuh di tiap rentang poin. Menunjukkan apakah kelas merata atau terbelah antara yang rajin dan yang tertinggal."
                />
              </CardTitle>
              <CardDescription>Jumlah anggota per rentang.</CardDescription>
            </CardHeader>
            <CardContent>
              <DistributionBars data={klass.buckets} />
            </CardContent>
          </Card>

          <Card class="lg:col-span-2">
            <CardHeader>
              <CardTitle class="flex items-center gap-2 text-lg font-bold tracking-tight">
                Total poin per modul{' '}
                <InfoHint
                  label="Total poin per modul"
                  text="Akumulasi seluruh poin yang dikumpulkan seluruh anggota kelas per modul bulan ini dibanding target maksimal."
                />
              </CardTitle>
              <CardDescription>
                Total poin terkumpul dari seluruh anggota kelas.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ModuleBars
                stats={klass.modules}
                totals={klass.moduleTotals}
                days={klass.elapsedDays}
                studentCount={klass.studentCount}
              />
            </CardContent>
          </Card>
        </div>

        <Card class="mt-6">
          <CardHeader class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle class="flex items-center gap-2 text-lg font-bold tracking-tight">
                Daftar anggota{' '}
                <InfoHint
                  label="Daftar anggota"
                  text="Kolom Ibadah sampai Belajar adalah persen hari modul itu selesai bulan ini. Hadir memakai 07:01 pada hari sekolah dan 06:01 untuk Bangun Pagi di Sabtu dan Minggu."
                />
              </CardTitle>
              <CardDescription>
                Klik satu nama untuk melihat statistik lengkapnya.
              </CardDescription>
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <div class="relative">
                <SearchIcon class="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  bind:value={query}
                  placeholder="Cari nama atau NIS"
                  class="h-9 w-52 pl-8"
                />
              </div>
              <select
                aria-label="Urutkan"
                bind:value={sort}
                class="h-9 cursor-pointer rounded-lg border border-border bg-card px-2.5 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/50 dark:border-border dark:bg-secondary dark:text-foreground"
              >
                {#each SORTS as s (s.key)}
                  <option
                    value={s.key}
                    class="bg-card text-foreground dark:bg-secondary dark:text-foreground"
                  >
                    {s.label}
                  </option>
                {/each}
              </select>
            </div>
          </CardHeader>
          <CardContent class="px-0">
            <MemberTable
              rows={visible}
              elapsedDays={klass.elapsedDays}
              loading={rowsLoading}
              onPick={setMember}
            />
          </CardContent>
        </Card>
      {/if}
    </div>
  </div>
{/if}
