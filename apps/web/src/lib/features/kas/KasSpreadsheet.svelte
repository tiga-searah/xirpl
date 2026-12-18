<script lang="ts">
import CalendarIcon from '@lucide/svelte/icons/calendar';
import CheckIcon from '@lucide/svelte/icons/check';
import ChevronDownIcon from '@lucide/svelte/icons/chevron-down';
import ChevronLeftIcon from '@lucide/svelte/icons/chevron-left';
import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
import CoinsIcon from '@lucide/svelte/icons/coins';
import PencilIcon from '@lucide/svelte/icons/pencil';
import PlusIcon from '@lucide/svelte/icons/plus';
import SearchIcon from '@lucide/svelte/icons/search';
import Trash2Icon from '@lucide/svelte/icons/trash-2';
import UsersIcon from '@lucide/svelte/icons/users';
import XIcon from '@lucide/svelte/icons/x';
import PageHero from '#lib/components/shared/PageHero.svelte';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
} from '#lib/components/ui/alert-dialog/index.ts';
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
import { Separator } from '#lib/components/ui/separator/index.ts';
import {
  canEditKas,
  DEFAULT_KAS_AMOUNT,
  formatRupiah,
  formatShortDateId,
  getKasDayLabel,
  getWeeksInMonth,
  KAS_DAY_OPTIONS,
  type KasPayment,
  type KasStudent,
  MONTH_NAMES_ID,
  paymentKey,
} from '#lib/features/kas/types.ts';
import { cn } from '#lib/utils.ts';
import { enhance } from '$app/forms';
import { invalidateAll } from '$app/navigation';

type StatusFilter = 'all' | 'complete' | 'partial' | 'unpaid';

interface Props {
  user: {
    id: string;
    role: string;
    display_name?: string | null;
    username: string;
  };
  students: KasStudent[];
  payments: KasPayment[];
  kasDay: number;
  studentsError: string | null;
}

let { user, students, payments, kasDay, studentsError }: Props = $props();

const now = new Date();
const currentYear = now.getFullYear();
const currentMonth = now.getMonth() + 1;

function todayIso(): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

let selectedYear = $state(currentYear);
let selectedMonth = $state(currentMonth);
let searchQuery = $state('');
let statusFilter = $state<StatusFilter>('all');

let localPayments = $state<KasPayment[]>([]);
let localKasDay = $state<number>(5);

$effect(() => {
  localPayments = payments;
});

$effect(() => {
  localKasDay = kasDay;
});

const canEdit = $derived(canEditKas(user.role));
const kasDayLabel = $derived(getKasDayLabel(localKasDay));
const weekColumns = $derived(
  getWeeksInMonth(selectedYear, selectedMonth, localKasDay),
);
const yearOptions = $derived([currentYear - 1, currentYear, currentYear + 1]);

const paymentMap = $derived.by(() => {
  const map = new Map<string, KasPayment>();
  for (const p of localPayments) {
    map.set(paymentKey(p.studentId, p.year, p.month, p.week), p);
  }
  return map;
});

const grandTotalKas = $derived(
  localPayments.reduce((sum, p) => sum + p.amount, 0),
);

const monthPayments = $derived(
  localPayments.filter(
    (p) => p.year === selectedYear && p.month === selectedMonth,
  ),
);

const monthTotalKas = $derived(
  monthPayments.reduce((sum, p) => sum + p.amount, 0),
);

function getStudentMonthSummary(studentId: string) {
  let total = 0;
  let paidWeeks = 0;
  for (const col of weekColumns) {
    const p = paymentMap.get(
      paymentKey(studentId, selectedYear, selectedMonth, col.week),
    );
    if (p) {
      total += p.amount;
      paidWeeks += 1;
    }
  }
  return { total, paidWeeks, totalWeeks: weekColumns.length };
}

const paidAtLeastOnceCount = $derived.by(() => {
  let count = 0;
  for (const s of students) {
    if (getStudentMonthSummary(s.id).paidWeeks > 0) count += 1;
  }
  return count;
});

const filteredStudents = $derived.by(() => {
  if (!canEdit) return students;
  const q = searchQuery.trim().toLowerCase();
  return students.filter((s) => {
    if (q) {
      const nameMatch = s.name.toLowerCase().includes(q);
      const nisMatch = s.nis ? String(s.nis).includes(q) : false;
      if (!nameMatch && !nisMatch) return false;
    }
    if (statusFilter === 'all') return true;
    const summary = getStudentMonthSummary(s.id);
    if (statusFilter === 'complete')
      return summary.paidWeeks === summary.totalWeeks;
    if (statusFilter === 'partial')
      return summary.paidWeeks > 0 && summary.paidWeeks < summary.totalWeeks;
    return summary.paidWeeks === 0;
  });
});

const weeklyTotals = $derived.by(() =>
  weekColumns.map((col) =>
    filteredStudents.reduce((sum, s) => {
      const p = paymentMap.get(
        paymentKey(s.id, selectedYear, selectedMonth, col.week),
      );
      return sum + (p?.amount ?? 0);
    }, 0),
  ),
);

const filteredMonthTotal = $derived(
  weeklyTotals.reduce((sum, v) => sum + v, 0),
);

function prevMonth() {
  if (selectedMonth === 1) {
    selectedMonth = 12;
    selectedYear -= 1;
  } else {
    selectedMonth -= 1;
  }
}

function nextMonth() {
  if (selectedMonth === 12) {
    selectedMonth = 1;
    selectedYear += 1;
  } else {
    selectedMonth += 1;
  }
}

function goToCurrentMonth() {
  selectedYear = currentYear;
  selectedMonth = currentMonth;
}

// Kas day update form
let kasDayFormEl = $state<HTMLFormElement | null>(null);
let pendingKasDay = $state<number>(5);
let savingKasDay = $state(false);

function handleSelectKasDay(value: string) {
  const parsed = Number.parseInt(value, 10);
  if (Number.isNaN(parsed) || parsed === localKasDay) return;
  pendingKasDay = parsed;
  localKasDay = parsed;
  queueMicrotask(() => {
    kasDayFormEl?.requestSubmit();
  });
}

// Cell editor dialog state
interface EditingCell {
  student: KasStudent;
  week: number;
  weekLabel: string;
  shortDateLabel: string;
  existing: KasPayment | null;
}

let editingCell = $state<EditingCell | null>(null);
let dialogOpen = $state(false);
let formAmount = $state<number>(DEFAULT_KAS_AMOUNT);
let formDate = $state<string>(todayIso());
let formError = $state<string | null>(null);
let submitting = $state(false);

function openCellEditor(student: KasStudent, week: number) {
  if (!canEdit) return;
  const col = weekColumns.find((c) => c.week === week);
  if (!col) return;
  const existing =
    paymentMap.get(paymentKey(student.id, selectedYear, selectedMonth, week)) ??
    null;
  editingCell = {
    student,
    week,
    weekLabel: col.label,
    shortDateLabel: col.shortDateLabel,
    existing,
  };
  formAmount = existing?.amount ?? DEFAULT_KAS_AMOUNT;
  formDate = existing?.paidAt ?? todayIso();
  formError = null;
  dialogOpen = true;
}

function handleDialogOpenChange(open: boolean) {
  if (!open && submitting) return;
  dialogOpen = open;
  if (!open) {
    editingCell = null;
    formError = null;
  }
}

const FILTER_OPTIONS: ReadonlyArray<{ id: StatusFilter; label: string }> = [
  { id: 'all', label: 'Semua' },
  { id: 'complete', label: 'Lunas' },
  { id: 'partial', label: 'Sebagian' },
  { id: 'unpaid', label: 'Belum Bayar' },
];
</script>

<div class="bg-background min-h-screen p-4 transition-colors duration-300 sm:p-6 lg:p-8">
  <div class="mx-auto max-w-7xl space-y-6">
    <!-- Consistent PageHero Header -->
    <PageHero
      pill="Kas"
      title="Kas Kelas"
      desc={`Iuran mingguan setiap ${kasDayLabel}, Rp5.000 per minggu.`}
    />

    <!-- Summary Cards using shadcn Card -->
    <div class="grid grid-cols-2 gap-3 lg:grid-cols-3 lg:gap-4">
      <Card class="col-span-2 border-2 lg:col-span-1">
        <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-1.5">
          <CardDescription class="text-xs font-semibold sm:text-sm">
            Total Kas
          </CardDescription>
          <CoinsIcon class="size-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          <CardTitle class="font-display text-2xl font-semibold tabular-nums sm:text-3xl">
            {formatRupiah(grandTotalKas)}
          </CardTitle>
          <p class="mt-1 text-xs text-muted-foreground tabular-nums">
            {localPayments.length} transaksi tercatat
          </p>
        </CardContent>
      </Card>

      <Card class="min-w-0 border-2">
        <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-1.5">
          <CardDescription class="text-xs font-semibold sm:text-sm">
            {MONTH_NAMES_ID[selectedMonth - 1]} {selectedYear}
          </CardDescription>
          <CalendarIcon class="hidden size-4 text-muted-foreground sm:block" />
        </CardHeader>
        <CardContent>
          <CardTitle class="font-display text-base font-semibold tabular-nums sm:text-2xl">
            {formatRupiah(monthTotalKas)}
          </CardTitle>
          <p class="mt-1 text-xs text-muted-foreground tabular-nums">
            {monthPayments.length} pembayaran bulan ini
          </p>
        </CardContent>
      </Card>

      <Card class="min-w-0 border-2">
        <CardHeader class="flex flex-row items-center justify-between space-y-0 pb-1.5">
          <CardDescription class="text-xs font-semibold sm:text-sm">
            Partisipasi
          </CardDescription>
          <UsersIcon class="hidden size-4 text-muted-foreground sm:block" />
        </CardHeader>
        <CardContent>
          <CardTitle class="font-display text-base font-semibold tabular-nums sm:text-2xl">
            {paidAtLeastOnceCount} / {students.length}
          </CardTitle>
          <p class="mt-1 text-xs text-muted-foreground">
            Setiap {kasDayLabel}
          </p>
        </CardContent>
      </Card>
    </div>

    {#if studentsError}
      <Card class="border-2 border-destructive/50 bg-destructive/10">
        <CardContent class="py-3 text-sm font-medium text-destructive">
          {studentsError}
        </CardContent>
      </Card>
    {/if}

    <!-- Hidden form for updating Kas Day -->
    <form
      bind:this={kasDayFormEl}
      method="POST"
      action="?/setKasDay"
      class="hidden"
      use:enhance={() => {
        savingKasDay = true;
        return async ({ result }) => {
          savingKasDay = false;
          if (result.type === 'success') {
            await invalidateAll();
          } else {
            localKasDay = kasDay;
          }
        };
      }}
    >
      <input type="hidden" name="kasDay" value={pendingKasDay} />
    </form>

    <!-- Controls: Month/Year + Kas Day + Search + Filter -->
    <div class="space-y-3">
      <div class="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
        <!-- Month, Year, and Kas Day selectors -->
        <div class="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          <div class="flex w-full items-center justify-between gap-1 rounded-xl border-2 border-border bg-card p-1 sm:w-auto sm:justify-start">
            <Button
              variant="ghost"
              size="icon"
              class="size-10 shrink-0 rounded-lg"
              aria-label="Bulan sebelumnya"
              onclick={prevMonth}
            >
              <ChevronLeftIcon class="size-4" />
            </Button>

            <div class="flex items-center gap-1">
              <DropdownMenu>
                <DropdownMenuTrigger>
                  {#snippet child({ props })}
                    <Button
                      {...props}
                      variant="ghost"
                      class="h-10 gap-1.5 rounded-lg px-3 font-semibold"
                    >
                      <span>{MONTH_NAMES_ID[selectedMonth - 1]}</span>
                      <ChevronDownIcon class="size-3.5 opacity-70" />
                    </Button>
                  {/snippet}
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" class="w-44">
                  <DropdownMenuLabel>Pilih Bulan</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuRadioGroup
                    value={String(selectedMonth)}
                    onValueChange={(v) => {
                      const parsed = Number.parseInt(v, 10);
                      if (!Number.isNaN(parsed)) selectedMonth = parsed;
                    }}
                  >
                    {#each MONTH_NAMES_ID as name, idx (name)}
                      <DropdownMenuRadioItem value={String(idx + 1)}>
                        {name}
                      </DropdownMenuRadioItem>
                    {/each}
                  </DropdownMenuRadioGroup>
                </DropdownMenuContent>
              </DropdownMenu>

              <DropdownMenu>
                <DropdownMenuTrigger>
                  {#snippet child({ props })}
                    <Button
                      {...props}
                      variant="ghost"
                      class="h-10 gap-1.5 rounded-lg px-3 font-mono font-semibold"
                    >
                      <span>{selectedYear}</span>
                      <ChevronDownIcon class="size-3.5 opacity-70" />
                    </Button>
                  {/snippet}
                </DropdownMenuTrigger>
                <DropdownMenuContent align="start" class="w-32">
                  <DropdownMenuLabel>Tahun</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuRadioGroup
                    value={String(selectedYear)}
                    onValueChange={(v) => {
                      const parsed = Number.parseInt(v, 10);
                      if (!Number.isNaN(parsed)) selectedYear = parsed;
                    }}
                  >
                    {#each yearOptions as y (y)}
                      <DropdownMenuRadioItem value={String(y)}>
                        {y}
                      </DropdownMenuRadioItem>
                    {/each}
                  </DropdownMenuRadioGroup>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            <Button
              variant="ghost"
              size="icon"
              class="size-10 shrink-0 rounded-lg"
              aria-label="Bulan berikutnya"
              onclick={nextMonth}
            >
              <ChevronRightIcon class="size-4" />
            </Button>
          </div>

          {#if selectedYear !== currentYear || selectedMonth !== currentMonth || canEdit}
            <div class="flex flex-wrap items-center gap-2">
              {#if selectedYear !== currentYear || selectedMonth !== currentMonth}
                <Button
                  variant="secondary"
                  class="h-11 flex-1 rounded-xl border-2 border-border px-4 text-xs font-semibold sm:flex-none"
                  onclick={goToCurrentMonth}
                >
                  Bulan Ini
                </Button>
              {/if}

              {#if canEdit}
                <DropdownMenu>
                  <DropdownMenuTrigger>
                    {#snippet child({ props })}
                      <Button
                        {...props}
                        variant="outline"
                        disabled={savingKasDay}
                        class="h-11 flex-1 gap-2 rounded-xl border-2 px-3.5 text-xs font-semibold sm:flex-none"
                      >
                        <CalendarIcon class="size-3.5" />
                        <span>Hari Kas: {kasDayLabel}</span>
                        <ChevronDownIcon class="size-3.5 opacity-70" />
                      </Button>
                    {/snippet}
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start" class="w-44">
                    <DropdownMenuLabel>Ubah Hari Kas</DropdownMenuLabel>
                    <DropdownMenuSeparator />
                    <DropdownMenuRadioGroup
                      value={String(localKasDay)}
                      onValueChange={handleSelectKasDay}
                    >
                      {#each KAS_DAY_OPTIONS as dayOpt (dayOpt.value)}
                        <DropdownMenuRadioItem value={String(dayOpt.value)}>
                          Setiap {dayOpt.label}
                        </DropdownMenuRadioItem>
                      {/each}
                    </DropdownMenuRadioGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
              {/if}
            </div>
          {/if}
        </div>

        {#if canEdit}
          <!-- Search Input -->
          <div class="relative w-full lg:w-72">
            <SearchIcon
              class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              type="search"
              bind:value={searchQuery}
              placeholder="Cari nama atau NIS siswa"
              class="h-11 rounded-xl border-2 pl-9 pr-10"
            />
            {#if searchQuery}
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onclick={() => (searchQuery = '')}
                class="absolute top-1/2 right-1 size-9 -translate-y-1/2 rounded-lg text-muted-foreground hover:text-foreground"
                aria-label="Hapus pencarian"
              >
                <XIcon class="size-4" />
              </Button>
            {/if}
          </div>
        {/if}
      </div>

      {#if canEdit}
        <!-- Filter Status Buttons -->
        <div class="flex flex-wrap items-center gap-2">
          {#each FILTER_OPTIONS as opt (opt.id)}
            <Button
              type="button"
              variant={statusFilter === opt.id ? 'default' : 'secondary'}
              onclick={() => (statusFilter = opt.id)}
              class="h-10 shrink-0 rounded-xl px-4 text-xs font-semibold"
            >
              {opt.label}
            </Button>
          {/each}
        </div>
      {/if}
    </div>

    <!-- Spreadsheet Table -->
    <Card class="overflow-hidden border-2 py-0">
      <div class="overflow-x-auto">
        <table class="w-full border-collapse text-left text-sm">
          <thead>
            <tr class="border-b-2 border-border bg-muted/60">
              <th
                class="sticky left-0 z-20 w-12 min-w-12 border-r-2 border-border bg-muted px-2 py-3 text-center font-semibold text-foreground"
              >
                No
              </th>
              <th
                class="whitespace-nowrap border-r border-border/70 px-3 py-3 font-semibold text-foreground sm:px-4"
              >
                Nama Siswa
              </th>
              {#each weekColumns as col (col.week)}
                <th
                  class="min-w-28 whitespace-nowrap border-r border-border/70 px-2.5 py-2.5 text-center sm:min-w-32 sm:px-3"
                >
                  <div class="font-semibold text-foreground">{col.label}</div>
                  <div class="text-xs font-medium text-muted-foreground tabular-nums">
                    {col.shortDateLabel}
                  </div>
                </th>
              {/each}
              <th
                class="min-w-28 whitespace-nowrap px-3 py-3 text-right font-semibold text-foreground sm:min-w-32 sm:px-4"
              >
                Total Bulan
              </th>
            </tr>
          </thead>

          <tbody>
            {#if filteredStudents.length === 0}
              <tr>
                <td
                  colspan={weekColumns.length + 3}
                  class="px-4 py-12 text-center text-sm text-muted-foreground"
                >
                  {students.length === 0
                    ? 'Belum ada data siswa yang dimuat.'
                    : 'Tidak ada siswa yang cocok dengan pencarian atau filter.'}
                </td>
              </tr>
            {:else}
              {#each filteredStudents as student, idx (student.id)}
                {@const summary = getStudentMonthSummary(student.id)}
                <tr
                  class="group border-b border-border/70 transition-colors hover:bg-muted/30"
                >
                  <!-- Frozen Absen Number Column -->
                  <td
                    class="sticky left-0 z-10 w-12 min-w-12 border-r-2 border-border bg-card px-2 py-2.5 text-center font-mono text-xs font-semibold text-muted-foreground tabular-nums group-hover:bg-muted/40"
                  >
                    {idx + 1}
                  </td>

                  <!-- Student Name Column -->
                  <td
                    class="whitespace-nowrap border-r border-border/70 px-3 py-2.5 sm:px-4"
                  >
                    <div>
                      <div class="flex items-center gap-1.5">
                        <span class="font-semibold text-foreground">
                          {student.name}
                        </span>
                        {#if student.role === 'treasurer'}
                          <span
                            class="shrink-0 rounded-md border border-border bg-pastel-yellow px-1.5 py-0.5 text-xs font-medium text-foreground"
                          >
                            Bendahara
                          </span>
                        {/if}
                      </div>
                      {#if student.nis}
                        <div class="font-mono text-xs text-muted-foreground tabular-nums">
                          NIS {student.nis}
                        </div>
                      {/if}
                    </div>
                  </td>

                  <!-- Weekly Columns -->
                  {#each weekColumns as col (col.week)}
                    {@const payment = paymentMap.get(
                      paymentKey(
                        student.id,
                        selectedYear,
                        selectedMonth,
                        col.week,
                      ),
                    )}
                    <td class="border-r border-border/70 p-1.5 text-center align-middle">
                      {#if canEdit}
                        <Button
                          type="button"
                          variant="ghost"
                          onclick={() => openCellEditor(student, col.week)}
                          class={cn(
                            'h-auto min-h-11 w-full flex-col gap-0.5 rounded-xl px-2 py-1.5 font-normal',
                            payment
                              ? 'bg-emerald-500/12 text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300'
                              : 'text-muted-foreground hover:bg-secondary hover:text-foreground',
                          )}
                        >
                          {#if payment}
                            <span class="font-mono text-xs font-semibold tabular-nums">
                              {formatRupiah(payment.amount)}
                            </span>
                            <span class="flex items-center gap-1 text-xs opacity-80 tabular-nums">
                              {formatShortDateId(payment.paidAt)}
                              <PencilIcon class="size-2.5 opacity-0 transition-opacity group-hover:opacity-70" />
                            </span>
                          {:else}
                            <span class="inline-flex items-center gap-1 text-xs">
                              <PlusIcon class="size-3.5 opacity-60" />
                              <span>Catat</span>
                            </span>
                          {/if}
                        </Button>
                      {:else if payment}
                        <div
                          class="flex min-h-11 flex-col items-center justify-center rounded-xl bg-emerald-500/12 px-2 py-1.5 text-emerald-700 dark:text-emerald-300"
                        >
                          <span class="font-mono text-xs font-semibold tabular-nums">
                            {formatRupiah(payment.amount)}
                          </span>
                          <span class="mt-0.5 text-xs opacity-80 tabular-nums">
                            {formatShortDateId(payment.paidAt)}
                          </span>
                        </div>
                      {:else}
                        <span class="text-xs text-muted-foreground/60">Belum</span>
                      {/if}
                    </td>
                  {/each}

                  <!-- Student Monthly Total -->
                  <td class="px-3 py-2.5 text-right sm:px-4">
                    <div class="font-mono text-sm font-semibold text-foreground tabular-nums">
                      {formatRupiah(summary.total)}
                    </div>
                    <div class="text-xs text-muted-foreground tabular-nums">
                      {summary.paidWeeks}/{summary.totalWeeks} minggu
                    </div>
                  </td>
                </tr>
              {/each}
            {/if}
          </tbody>

          <tfoot>
            <tr class="border-t-2 border-border bg-muted/60 font-semibold">
              <td
                class="sticky left-0 z-20 w-12 min-w-12 border-r-2 border-border bg-muted px-2 py-3 text-center font-mono text-xs text-muted-foreground"
              >
                #
              </td>
              <td
                class="border-r border-border/70 px-3 py-3 text-xs text-foreground tabular-nums sm:px-4 sm:text-sm"
              >
                Total per Minggu ({filteredStudents.length} siswa)
              </td>
              {#each weeklyTotals as weekTotal, i (weekColumns[i]?.week ?? i)}
                <td
                  class="border-r border-border/70 px-2.5 py-3 text-center font-mono text-xs font-semibold text-foreground tabular-nums sm:px-3"
                >
                  {formatRupiah(weekTotal)}
                </td>
              {/each}
              <td
                class="px-3 py-3 text-right font-mono text-sm font-semibold text-foreground tabular-nums sm:px-4"
              >
                {formatRupiah(filteredMonthTotal)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
    </Card>
  </div>
</div>

<!-- Quick Cell Editor using shadcn AlertDialog (Bendahara & Dev only) -->
<AlertDialog open={dialogOpen} onOpenChange={handleDialogOpenChange}>
  <AlertDialogContent class="max-w-md rounded-2xl border-2">
    {#if editingCell}
      <div class="space-y-1">
        <div class="text-xs font-medium text-muted-foreground tabular-nums">
          {editingCell.weekLabel} ({editingCell.shortDateLabel}) · {MONTH_NAMES_ID[selectedMonth - 1]} {selectedYear}
        </div>
        <AlertDialogTitle class="font-display text-xl font-semibold">
          {editingCell.student.name}
        </AlertDialogTitle>
        {#if editingCell.student.nis}
          <AlertDialogDescription>
            NIS {editingCell.student.nis}
          </AlertDialogDescription>
        {/if}
      </div>

      <Separator />

      <form
        method="POST"
        action="?/save"
        class="space-y-4"
        use:enhance={({ action }) => {
          submitting = true;
          formError = null;
          const isRemove = action.search === '?/remove';
          const targetCell = editingCell;
          return async ({ result }) => {
            submitting = false;
            if (result.type === 'failure') {
              formError =
                (result.data as { message?: string } | undefined)?.message ??
                'Gagal menyimpan pembayaran.';
              return;
            }
            if (result.type === 'success') {
              if (isRemove && targetCell) {
                const key = paymentKey(
                  targetCell.student.id,
                  selectedYear,
                  selectedMonth,
                  targetCell.week,
                );
                localPayments = localPayments.filter(
                  (p) =>
                    paymentKey(p.studentId, p.year, p.month, p.week) !== key,
                );
              } else {
                const saved = (
                  result.data as { payment?: KasPayment } | undefined
                )?.payment;
                if (saved) {
                  const key = paymentKey(
                    saved.studentId,
                    saved.year,
                    saved.month,
                    saved.week,
                  );
                  localPayments = [
                    ...localPayments.filter(
                      (p) =>
                        paymentKey(p.studentId, p.year, p.month, p.week) !== key,
                    ),
                    saved,
                  ];
                }
              }
              dialogOpen = false;
              editingCell = null;
              await invalidateAll();
            }
          };
        }}
      >
        <input type="hidden" name="studentId" value={editingCell.student.id} />
        <input type="hidden" name="year" value={selectedYear} />
        <input type="hidden" name="month" value={selectedMonth} />
        <input type="hidden" name="week" value={editingCell.week} />

        <div>
          <label for="kas-amount" class="mb-1.5 block text-xs font-medium">
            Nominal Bayar (Rp)
          </label>
          <Input
            id="kas-amount"
            name="amount"
            type="number"
            min={500}
            step={500}
            required
            bind:value={formAmount}
            class="h-11 rounded-xl border-2 font-mono font-semibold tabular-nums"
          />
          <div class="mt-2 flex flex-wrap gap-1.5">
            {#each [5000, 10000, 15000, 20000] as preset (preset)}
              <Button
                type="button"
                variant={formAmount === preset ? 'default' : 'secondary'}
                onclick={() => (formAmount = preset)}
                class="h-10 rounded-lg px-3 font-mono text-xs font-semibold tabular-nums"
              >
                {formatRupiah(preset)}
              </Button>
            {/each}
          </div>
        </div>

        <div>
          <label for="kas-date" class="mb-1.5 block text-xs font-medium">
            Tanggal Bayar
          </label>
          <Input
            id="kas-date"
            name="paidAt"
            type="date"
            required
            bind:value={formDate}
            class="h-11 rounded-xl border-2 font-mono"
          />
        </div>

        {#if formError}
          <p class="text-xs font-semibold text-destructive">{formError}</p>
        {/if}

        <AlertDialogFooter class="flex-row items-center justify-between gap-2 pt-2">
          {#if editingCell.existing}
            <Button
              type="submit"
              formaction="?/remove"
              variant="destructive"
              disabled={submitting}
              class="h-11 rounded-xl px-4"
            >
              <Trash2Icon class="mr-1.5 size-4" />
              Hapus
            </Button>
          {:else}
            <div></div>
          {/if}

          <div class="flex items-center gap-2">
            <AlertDialogCancel
              type="button"
              disabled={submitting}
              class="mt-0 h-11 rounded-xl px-4"
            >
              Batal
            </AlertDialogCancel>
            <Button
              type="submit"
              disabled={submitting}
              class="h-11 rounded-xl px-4"
            >
              <CheckIcon class="mr-1.5 size-4" />
              {submitting ? 'Menyimpan' : 'Simpan'}
            </Button>
          </div>
        </AlertDialogFooter>
      </form>
    {/if}
  </AlertDialogContent>
</AlertDialog>
