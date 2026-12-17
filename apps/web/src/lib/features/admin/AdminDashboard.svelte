<script lang="ts">
import ArrowUpDownIcon from '@lucide/svelte/icons/arrow-up-down';
import CalendarIcon from '@lucide/svelte/icons/calendar';
import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left';
import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
import ClockIcon from '@lucide/svelte/icons/clock';
import DownloadIcon from '@lucide/svelte/icons/download';
import FlameIcon from '@lucide/svelte/icons/flame';
import RotateCcwIcon from '@lucide/svelte/icons/rotate-ccw';
import SearchIcon from '@lucide/svelte/icons/search';
import ShieldAlertIcon from '@lucide/svelte/icons/shield-alert';
import TrendingUpIcon from '@lucide/svelte/icons/trending-up';
import XIcon from '@lucide/svelte/icons/x';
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '#lib/components/ui/dropdown-menu/index.ts';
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
let exportError = $state<string | null>(null);
let loadError = $state<string | null>(null);
let retryTick = $state(0);
let holidaysVersion = $state(0);
let pushedMember = $state(false);

const selectedId = $derived(page.url.searchParams.get('member'));
const selected = $derived(findMemberByNis(members, selectedId));
const visible = $derived(filterAndSortMemberRows(rows, query, sort));
const currentMonthLabel = $derived(MONTHS[month.getMonth()] ?? '');
const currentSortLabel = $derived(
  SORTS.find((s) => s.key === sort)?.label ?? SORTS[0].label,
);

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
  void retryTick;
  let alive = true;
  fetchMembers()
    .then((list) => {
      if (alive) members = list;
    })
    .catch(() => {
      if (alive) {
        members = [];
        loadError = 'Gagal memuat daftar anggota. Periksa koneksi lalu coba lagi.';
      }
    });
  return () => {
    alive = false;
  };
});

$effect(() => {
  if (!allowed) return;
  void retryTick;
  const targetMonth = month;
  let alive = true;
  loadError = null;
  fetchClassSummary(targetMonth)
    .then((s) => {
      if (alive) klass = s;
    })
    .catch(() => {
      if (alive) {
        loadError = 'Gagal memuat ringkasan kelas. Periksa koneksi lalu coba lagi.';
      }
    });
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
  exportError = null;
  downloadRecapPdf(month)
    .catch(() => {
      exportError = 'Gagal mengunduh PDF. Silakan coba lagi.';
    })
    .finally(() => {
      exporting = false;
    });
}

function retryLoad() {
  loadError = null;
  klass = null;
  members = null;
  retryTick += 1;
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
    <div class="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
      <header class="mb-6 space-y-4 border-b border-border/70 pb-6">
        <div class="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 class="font-display text-2xl font-extrabold tracking-tight text-foreground sm:text-3xl dark:text-white">
              Dasbor Kebiasaan
            </h1>
            <p class="mt-1 text-sm font-medium text-muted-foreground">
              {members?.length ?? 0} anggota ·{' '}
              {month.toLocaleDateString('id-ID', {
                month: 'long',
                year: 'numeric',
              })}
            </p>
          </div>
          <div class="flex flex-wrap items-center gap-2.5">
            {#if !selected}
              <Button
                variant="outline"
                pointer
                class="h-10 rounded-xl"
                onclick={exportPdf}
                disabled={exporting}
              >
                <DownloadIcon class="size-4" />
                {exporting ? 'Menyiapkan…' : 'Export PDF'}
              </Button>
            {/if}
            <div class="flex h-10 items-center gap-0.5 rounded-xl border-2 border-border bg-card p-1">
              <button
                type="button"
                aria-label="Bulan sebelumnya"
                onclick={() => stepMonth(-1)}
                class="flex size-8 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              >
                <ChevronLeftIcon class="size-4" />
              </button>
              <DropdownMenu>
                <DropdownMenuTrigger>
                  {#snippet child({ props })}
                    <button
                      {...props}
                      type="button"
                      aria-label="Pilih bulan"
                      class="flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
                    >
                      <CalendarIcon class="size-3.5 text-muted-foreground" />
                      <span>{currentMonthLabel}</span>
                      <ChevronDownIcon class="size-3.5 text-muted-foreground" />
                    </button>
                  {/snippet}
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" class="w-44 rounded-xl">
                  <DropdownMenuLabel class="text-xs text-muted-foreground">
                    Pilih Bulan
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuRadioGroup
                    value={String(month.getMonth())}
                    onValueChange={(val) => {
                      month = setMonthIndex(month, Number(val));
                    }}
                  >
                    {#each MONTHS as n, i (n)}
                      <DropdownMenuRadioItem
                        value={String(i)}
                        class="cursor-pointer rounded-lg font-medium"
                      >
                        {n}
                      </DropdownMenuRadioItem>
                    {/each}
                  </DropdownMenuRadioGroup>
                </DropdownMenuContent>
              </DropdownMenu>
              <button
                type="button"
                aria-label="Bulan berikutnya"
                onclick={() => stepMonth(1)}
                class="flex size-8 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              >
                <ChevronRightIcon class="size-4" />
              </button>
            </div>
          </div>
        </div>

        {#if exportError}
          <div
            role="alert"
            class="flex items-center justify-between gap-3 rounded-xl border-2 border-destructive/30 bg-destructive/10 px-4 py-2.5 text-sm font-medium text-destructive"
          >
            <span>{exportError}</span>
            <button
              type="button"
              aria-label="Tutup pesan error"
              onclick={() => (exportError = null)}
              class="flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-lg transition-colors hover:bg-destructive/15"
            >
              <XIcon class="size-4" />
            </button>
          </div>
        {/if}

        <HabitScoreNotice tone="green" />
      </header>

      {#if loadError}
        <Card class="mx-auto max-w-md text-center">
          <CardContent class="flex flex-col items-center gap-3 py-8">
            <p class="font-display text-lg font-bold text-foreground">
              Data tidak dapat dimuat
            </p>
            <p class="text-sm text-muted-foreground">{loadError}</p>
            <Button variant="outline" pointer onclick={retryLoad}>
              <RotateCcwIcon class="size-4" />
              Coba lagi
            </Button>
          </CardContent>
        </Card>
      {:else if !members || !klass}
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
            icon={FlameIcon}
            label="Sedang streak"
            value={`${klass.streaking}`}
            hint="anggota ≥ 3 hari beruntun"
            tone="orange"
            info="Berapa anggota yang sedang punya rentetan minimal 3 hari berturut-turut hadir tepat waktu. Dihitung mundur dari hari ini, jadi tidak ikut berubah saat kamu ganti bulan."
          />
          <Stat
            icon={ClockIcon}
            label="Keterlambatan"
            value={`${klass.late}`}
            hint="absen lewat batas bulan ini"
            tone="sky"
            info="Total kejadian absen lewat batas bulan ini. Batasnya 07:01 pada hari sekolah, dan 06:01 untuk Bangun Pagi di Sabtu dan Minggu."
          />
          <Stat
            icon={ShieldAlertIcon}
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
              <CardTitle class="font-display flex items-center gap-2 text-lg font-bold tracking-tight">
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
              <CardTitle class="font-display flex items-center gap-2 text-lg font-bold tracking-tight">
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
              <CardTitle class="font-display flex items-center gap-2 text-lg font-bold tracking-tight">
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
              <CardTitle class="font-display flex items-center gap-2 text-lg font-bold tracking-tight">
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
              <CardTitle class="font-display flex items-center gap-2 text-lg font-bold tracking-tight">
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
            <div class="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
              <div class="relative flex-1 sm:flex-initial">
                <SearchIcon class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  bind:value={query}
                  placeholder="Cari nama atau NIS"
                  class="h-10 w-full rounded-xl pl-9 sm:w-56"
                />
              </div>
              <DropdownMenu>
                <DropdownMenuTrigger>
                  {#snippet child({ props })}
                    <Button
                      {...props}
                      variant="outline"
                      pointer
                      class="h-10 w-full justify-between gap-2 rounded-xl sm:w-auto"
                    >
                      <span class="flex items-center gap-2">
                        <ArrowUpDownIcon class="size-4 text-muted-foreground" />
                        <span>{currentSortLabel}</span>
                      </span>
                      <ChevronDownIcon class="size-4 text-muted-foreground" />
                    </Button>
                  {/snippet}
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" class="w-52 rounded-xl">
                  <DropdownMenuLabel class="text-xs text-muted-foreground">
                    Urutkan Berdasarkan
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuRadioGroup bind:value={sort}>
                    {#each SORTS as s (s.key)}
                      <DropdownMenuRadioItem
                        value={s.key}
                        class="cursor-pointer rounded-lg font-medium"
                      >
                        {s.label}
                      </DropdownMenuRadioItem>
                    {/each}
                  </DropdownMenuRadioGroup>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </CardHeader>
          <CardContent class="px-0">
            <MemberTable
              rows={visible}
              elapsedDays={klass.elapsedDays}
              loading={rowsLoading}
              hasFilter={query.trim().length > 0}
              onResetFilter={() => (query = '')}
              onPick={setMember}
            />
          </CardContent>
        </Card>
      {/if}
    </div>
  </div>
{/if}
