<script lang="ts">
import IconArrowDownLeft from '@tabler/icons-svelte-runes/icons/arrow-down-left';
import IconArrowUpRight from '@tabler/icons-svelte-runes/icons/arrow-up-right';
import IconCalendar from '@tabler/icons-svelte-runes/icons/calendar';
import IconCheck from '@tabler/icons-svelte-runes/icons/check';
import IconChevronDown from '@tabler/icons-svelte-runes/icons/chevron-down';
import IconChevronLeft from '@tabler/icons-svelte-runes/icons/chevron-left';
import IconChevronRight from '@tabler/icons-svelte-runes/icons/chevron-right';
import IconCoins from '@tabler/icons-svelte-runes/icons/coins';
import IconPencil from '@tabler/icons-svelte-runes/icons/pencil';
import IconPlus from '@tabler/icons-svelte-runes/icons/plus';
import IconSearch from '@tabler/icons-svelte-runes/icons/search';
import IconTrash from '@tabler/icons-svelte-runes/icons/trash';
import IconX from '@tabler/icons-svelte-runes/icons/x';
import { flip } from 'svelte/animate';
import { cubicOut } from 'svelte/easing';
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
  type KasTransaction,
  type KasTransactionType,
  MONTH_NAMES_ID,
  paymentKey,
} from '#lib/features/funds/types.ts';
import { cn } from '#lib/utils.ts';
import { enhance } from '$app/forms';
import { invalidateAll } from '$app/navigation';

type StatusFilter = 'all' | 'complete' | 'unpaid';

interface Props {
  user: {
    id: string;
    role: string;
    display_name?: string | null;
    username: string;
  };
  students: KasStudent[];
  payments: KasPayment[];
  transactions?: KasTransaction[];
  kasDay: number;
  kasAmount?: number;
  studentsError: string | null;
}

let {
  user,
  students,
  payments,
  transactions = [],
  kasDay,
  kasAmount = DEFAULT_KAS_AMOUNT,
  studentsError,
}: Props = $props();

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
let localTransactions = $state<KasTransaction[]>([]);
let localKasDay = $state<number>(5);
let localKasAmount = $state<number>(DEFAULT_KAS_AMOUNT);

$effect(() => {
  localPayments = payments;
});

$effect(() => {
  localTransactions = transactions;
});

$effect(() => {
  localKasDay = kasDay;
});

$effect(() => {
  localKasAmount = kasAmount;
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

const iuranTotalKas = $derived(
  localPayments.reduce((sum, p) => sum + p.amount, 0),
);

const otherIncomeTotal = $derived(
  localTransactions.reduce(
    (sum, t) => (t.type === 'income' ? sum + t.amount : sum),
    0,
  ),
);

const otherExpenseTotal = $derived(
  localTransactions.reduce(
    (sum, t) => (t.type === 'expense' ? sum + t.amount : sum),
    0,
  ),
);

const grandTotalKas = $derived(
  iuranTotalKas + otherIncomeTotal - otherExpenseTotal,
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

const filteredStudents = $derived.by(() => {
  if (!canEdit) return students;
  const q = searchQuery.trim().toLowerCase();
  return students.filter((s) => {
    if (q && !s.name.toLowerCase().includes(q)) return false;
    if (statusFilter === 'all') return true;
    const summary = getStudentMonthSummary(s.id);
    if (statusFilter === 'complete')
      return summary.paidWeeks === summary.totalWeeks;
    return summary.paidWeeks === 0;
  });
});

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

// Kas amount setting dialog
let amountDialogOpen = $state(false);
let draftKasAmount = $state<number>(DEFAULT_KAS_AMOUNT);
let amountFormError = $state<string | null>(null);
let savingKasAmount = $state(false);

function openAmountDialog() {
  draftKasAmount = localKasAmount;
  amountFormError = null;
  amountDialogOpen = true;
}

function handleAmountDialogChange(open: boolean) {
  if (!open && savingKasAmount) return;
  amountDialogOpen = open;
  if (!open) amountFormError = null;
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
  formAmount = existing?.amount ?? localKasAmount;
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

// Extra income / expense transaction dialog state
let txDialogOpen = $state(false);
let txType = $state<KasTransactionType>('expense');
let txTitle = $state('');
let txAmount = $state<number>(0);
let txDate = $state<string>(todayIso());
let txError = $state<string | null>(null);
let txSubmitting = $state(false);

function openTxDialog() {
  txType = 'expense';
  txTitle = '';
  txAmount = 0;
  txDate = todayIso();
  txError = null;
  txDialogOpen = true;
}

function handleTxDialogChange(open: boolean) {
  if (!open && txSubmitting) return;
  txDialogOpen = open;
  if (!open) txError = null;
}

const FILTER_OPTIONS: ReadonlyArray<{ id: StatusFilter; label: string }> = [
  { id: 'all', label: 'Semua' },
  { id: 'complete', label: 'Lunas' },
  { id: 'unpaid', label: 'Belum bayar' },
];
</script>

<div class="bg-background min-h-screen px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
  <div class="mx-auto max-w-6xl space-y-6">
    <!-- Consistent PageHero header -->
    <div class="stagger-item" style:--i={0}>
      <PageHero
        pill="Kas"
        title="Kas Kelas"
        desc={`Iuran mingguan setiap ${kasDayLabel}, ${formatRupiah(localKasAmount)} per minggu.`}
      />
    </div>

    <!-- Total Kas Card (consistent Card style with other pages) -->
    <div class="stagger-item max-w-sm" style:--i={1}>
      <Card>
        <CardHeader class="pb-1">
          <CardDescription class="text-xs font-medium text-muted-foreground">
            Total kas terkumpul
          </CardDescription>
        </CardHeader>
        <CardContent>
          <CardTitle class="font-display text-3xl font-semibold tracking-tight tabular-nums">
            {formatRupiah(grandTotalKas)}
          </CardTitle>
          {#if localTransactions.length > 0}
            <p class="mt-1 text-xs text-muted-foreground tabular-nums">
              Iuran {formatRupiah(iuranTotalKas)}
              {#if otherIncomeTotal > 0}
                · +{formatRupiah(otherIncomeTotal)}
              {/if}
              {#if otherExpenseTotal > 0}
                · −{formatRupiah(otherExpenseTotal)}
              {/if}
            </p>
          {:else}
            <p class="mt-1 text-xs text-muted-foreground tabular-nums">
              {localPayments.length} transaksi tercatat
            </p>
          {/if}
        </CardContent>
      </Card>
    </div>

    {#if studentsError}
      <Card class="border-destructive/40 bg-destructive/10">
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

    <!-- Controls: Month/Year + Kas Settings + Search + Filter -->
    <div class="stagger-item space-y-3" style:--i={2}>
      <div class="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div class="flex flex-wrap items-center gap-2">
          <div class="duo-card flex items-center gap-0.5 rounded-xl border-border bg-card p-1">
            <Button
              variant="ghost"
              size="icon"
              class="size-8 shrink-0 rounded-lg text-muted-foreground hover:text-foreground"
              aria-label="Bulan sebelumnya"
              onclick={prevMonth}
            >
              <IconChevronLeft class="size-5" />
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger>
                {#snippet child({ props })}
                  <Button
                    {...props}
                    variant="ghost"
                    class="h-8 gap-1.5 rounded-lg px-2.5 text-sm font-medium"
                  >
                    <span>{MONTH_NAMES_ID[selectedMonth - 1]}</span>
                    <IconChevronDown class="size-4 text-muted-foreground" />
                  </Button>
                {/snippet}
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" class="w-44 rounded-xl">
                <DropdownMenuLabel class="text-xs font-medium text-muted-foreground">
                  Pilih bulan
                </DropdownMenuLabel>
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
                    class="h-8 gap-1 rounded-lg px-2.5 font-mono text-sm font-medium tabular-nums"
                  >
                    <span>{selectedYear}</span>
                    <IconChevronDown class="size-4 text-muted-foreground" />
                  </Button>
                {/snippet}
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" class="w-32 rounded-xl">
                <DropdownMenuLabel class="text-xs font-medium text-muted-foreground">
                  Tahun
                </DropdownMenuLabel>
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

            <Button
              variant="ghost"
              size="icon"
              class="size-8 shrink-0 rounded-lg text-muted-foreground hover:text-foreground"
              aria-label="Bulan berikutnya"
              onclick={nextMonth}
            >
              <IconChevronRight class="size-5" />
            </Button>
          </div>

          {#if selectedYear !== currentYear || selectedMonth !== currentMonth}
            <Button
              variant="secondary"
              class="h-10 rounded-xl px-3.5 text-xs font-medium normal-case tracking-normal"
              onclick={goToCurrentMonth}
            >
              Bulan ini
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
                    class="h-10 gap-2 rounded-xl px-3.5 text-xs font-medium normal-case tracking-normal"
                  >
                    <IconCalendar class="size-4 text-muted-foreground" />
                    <span>Hari kas: {kasDayLabel}</span>
                    <IconChevronDown class="size-4 text-muted-foreground" />
                  </Button>
                {/snippet}
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" class="w-44 rounded-xl">
                <DropdownMenuLabel class="text-xs font-medium text-muted-foreground">
                  Ubah hari kas
                </DropdownMenuLabel>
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

            <Button
              type="button"
              variant="outline"
              onclick={openAmountDialog}
              class="h-10 gap-2 rounded-xl px-3.5 font-mono text-xs font-medium tabular-nums normal-case tracking-normal"
            >
              <IconCoins class="size-4 text-muted-foreground" />
              <span>{formatRupiah(localKasAmount)}</span>
            </Button>
          {/if}
        </div>

        {#if canEdit}
          <div class="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div class="duo-card flex items-center gap-0.5 overflow-x-auto rounded-xl border-border bg-card p-1">
              {#each FILTER_OPTIONS as opt (opt.id)}
                <button
                  type="button"
                  onclick={() => (statusFilter = opt.id)}
                  class={cn(
                    'h-8 shrink-0 cursor-pointer rounded-lg px-3 text-xs font-medium transition-colors duration-150',
                    statusFilter === opt.id
                      ? 'bg-primary text-primary-foreground'
                      : 'text-muted-foreground hover:bg-secondary/70 hover:text-foreground',
                  )}
                >
                  {opt.label}
                </button>
              {/each}
            </div>

            <div class="relative w-full sm:w-52">
              <IconSearch
                class="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                type="search"
                bind:value={searchQuery}
                placeholder="Cari siswa"
                class="h-10 rounded-xl pl-9 pr-9"
              />
              {#if searchQuery}
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onclick={() => (searchQuery = '')}
                  class="absolute top-1/2 right-1 size-8 -translate-y-1/2 rounded-lg text-muted-foreground hover:text-foreground"
                  aria-label="Hapus pencarian"
                >
                  <IconX class="size-4" />
                </Button>
              {/if}
            </div>
          </div>
        {/if}
      </div>
    </div>

    <!-- Spreadsheet Table -->
    <div class="stagger-item" style:--i={3}>
      <Card class="overflow-hidden py-0">
      <div class="overflow-x-auto">
        <table class="w-full border-collapse text-left text-sm">
          <thead>
            <tr class="border-b border-border bg-muted/50">
              <th
                class="sticky left-0 z-20 w-12 min-w-12 border-r border-border/70 bg-muted px-2 py-3 text-center text-xs font-medium text-muted-foreground"
              >
                No
              </th>
              <th
                class="whitespace-nowrap border-r border-border/70 px-4 py-3 text-xs font-medium text-muted-foreground"
              >
                Nama siswa
              </th>
              {#each weekColumns as col (col.week)}
                <th
                  class="min-w-28 whitespace-nowrap border-r border-border/70 px-3 py-2.5 text-center last:border-r-0 sm:min-w-32"
                >
                  <div class="text-xs font-medium text-foreground">{col.label}</div>
                  <div class="mt-0.5 font-mono text-[11px] text-muted-foreground tabular-nums">
                    {col.shortDateLabel}
                  </div>
                </th>
              {/each}
            </tr>
          </thead>

          <tbody class="divide-y divide-border/60">
            {#if filteredStudents.length === 0}
              <tr>
                <td
                  colspan={weekColumns.length + 2}
                  class="px-4 py-14 text-center text-sm text-muted-foreground"
                >
                  {students.length === 0
                    ? 'Belum ada data siswa yang dimuat'
                    : 'Tidak ada siswa yang cocok dengan pencarian atau filter'}
                </td>
              </tr>
            {:else}
              {#each filteredStudents as student, idx (student.id)}
                <tr class="group transition-colors duration-150 hover:bg-muted/25">
                  <td
                    class="sticky left-0 z-10 w-12 min-w-12 border-r border-border/70 bg-card px-2 py-2.5 text-center font-mono text-xs text-muted-foreground tabular-nums transition-colors duration-150 group-hover:bg-muted/40"
                  >
                    {idx + 1}
                  </td>

                  <td class="whitespace-nowrap border-r border-border/70 px-4 py-2.5">
                    <div class="flex items-center gap-2">
                      <span class="text-sm font-medium text-foreground">
                        {student.name}
                      </span>
                      {#if student.role === 'treasurer'}
                        <span class="font-mono text-[11px] text-muted-foreground">
                          Bendahara
                        </span>
                      {/if}
                    </div>
                  </td>

                  {#each weekColumns as col (col.week)}
                    {@const payment = paymentMap.get(
                      paymentKey(
                        student.id,
                        selectedYear,
                        selectedMonth,
                        col.week,
                      ),
                    )}
                    <td class="border-r border-border/70 p-1.5 text-center align-middle last:border-r-0">
                      {#if canEdit}
                        <button
                          type="button"
                          onclick={() => openCellEditor(student, col.week)}
                          class={cn(
                            'flex min-h-11 w-full cursor-pointer flex-col items-center justify-center gap-0.5 rounded-lg px-2 py-1.5 transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                            payment
                              ? 'bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/18 dark:text-emerald-300'
                              : 'text-muted-foreground/70 hover:bg-secondary hover:text-foreground',
                          )}
                        >
                          {#if payment}
                            <span class="font-mono text-xs font-medium tabular-nums">
                              {formatRupiah(payment.amount)}
                            </span>
                            <span class="inline-flex items-center gap-1 font-mono text-[11px] opacity-75 tabular-nums">
                              {formatShortDateId(payment.paidAt)}
                              <IconPencil class="size-3 opacity-0 transition-opacity duration-150 group-hover:opacity-70" />
                            </span>
                          {:else}
                            <span class="inline-flex items-center gap-1 text-xs">
                              <IconPlus class="size-3.5 opacity-60" />
                              <span>Catat</span>
                            </span>
                          {/if}
                        </button>
                      {:else if payment}
                        <div class="flex min-h-11 flex-col items-center justify-center rounded-lg bg-emerald-500/10 px-2 py-1.5 text-emerald-700 dark:text-emerald-300">
                          <span class="font-mono text-xs font-medium tabular-nums">
                            {formatRupiah(payment.amount)}
                          </span>
                          <span class="mt-0.5 font-mono text-[11px] opacity-75 tabular-nums">
                            {formatShortDateId(payment.paidAt)}
                          </span>
                        </div>
                      {:else}
                        <span class="font-mono text-xs text-muted-foreground/50">—</span>
                      {/if}
                    </td>
                  {/each}
                </tr>
              {/each}
            {/if}
          </tbody>
        </table>
      </div>
      </Card>
    </div>

    <!-- Extra Income & Expense Ledger -->
    <div class="stagger-item" style:--i={4}>
      <Card>
        <CardHeader class="flex flex-row flex-wrap items-center justify-between gap-3">
          <div>
            <CardTitle class="font-display text-base font-semibold">
              Pemasukan & pengeluaran lain
            </CardTitle>
            <CardDescription class="mt-0.5 text-xs text-muted-foreground">
              Catatan dana masuk dan keluar di luar iuran kas mingguan
            </CardDescription>
          </div>
          {#if canEdit}
            <Button
              type="button"
              variant="outline"
              onclick={openTxDialog}
              class="h-9 rounded-xl px-3.5 text-xs font-medium normal-case tracking-normal"
            >
              <IconPlus class="size-4" />
              Tambah catatan
            </Button>
          {/if}
        </CardHeader>

        <CardContent class="pt-0">
          {#if localTransactions.length === 0}
            <p class="border-t border-border/60 py-8 text-center text-sm text-muted-foreground">
              Belum ada catatan pemasukan atau pengeluaran lain
            </p>
          {:else}
            <ul class="divide-y divide-border/60 border-t border-border/60">
              {#each localTransactions as tx (tx.id)}
                <li
                  animate:flip={{ duration: 240, easing: cubicOut }}
                  class="flex items-center justify-between gap-3 py-3"
                >
                  <div class="flex min-w-0 items-center gap-3">
                    <span
                      class={cn(
                        'flex size-8 shrink-0 items-center justify-center rounded-lg',
                        tx.type === 'income'
                          ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300'
                          : 'bg-destructive/10 text-destructive',
                      )}
                      aria-hidden="true"
                    >
                      {#if tx.type === 'income'}
                        <IconArrowDownLeft class="size-5" />
                      {:else}
                        <IconArrowUpRight class="size-5" />
                      {/if}
                    </span>
                    <div class="min-w-0">
                      <p class="truncate text-sm font-medium text-foreground">
                        {tx.title}
                      </p>
                      <p class="font-mono text-[11px] text-muted-foreground tabular-nums">
                        {tx.type === 'income' ? 'Pemasukan' : 'Pengeluaran'} · {formatShortDateId(tx.date)}
                      </p>
                    </div>
                  </div>

                  <div class="flex shrink-0 items-center gap-2">
                    <span
                      class={cn(
                        'font-mono text-sm font-medium tabular-nums',
                        tx.type === 'income'
                          ? 'text-emerald-700 dark:text-emerald-300'
                          : 'text-destructive',
                      )}
                    >
                      {tx.type === 'income' ? '+' : '−'}{formatRupiah(tx.amount)}
                    </span>

                    {#if canEdit}
                      <form
                        method="POST"
                        action="?/removeTransaction"
                        use:enhance={() => {
                          const removedId = tx.id;
                          return async ({ result }) => {
                            if (result.type === 'success') {
                              localTransactions = localTransactions.filter(
                                (item) => item.id !== removedId,
                              );
                              await invalidateAll();
                            }
                          };
                        }}
                      >
                        <input type="hidden" name="id" value={tx.id} />
                        <Button
                          type="submit"
                          variant="ghost"
                          size="icon"
                          aria-label={`Hapus ${tx.title}`}
                          class="size-8 rounded-lg text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        >
                          <IconTrash class="size-4" />
                        </Button>
                      </form>
                    {/if}
                  </div>
                </li>
              {/each}
            </ul>
          {/if}
        </CardContent>
      </Card>
    </div>
  </div>
</div>

<!-- Add Transaction Dialog (Bendahara & Dev only) -->
<AlertDialog open={txDialogOpen} onOpenChange={handleTxDialogChange}>
  <AlertDialogContent class="duo-card max-w-md rounded-2xl border-border">
    <div class="space-y-1">
      <AlertDialogTitle class="font-display text-lg font-semibold">
        Tambah catatan kas
      </AlertDialogTitle>
      <AlertDialogDescription class="text-xs text-muted-foreground">
        Catat pemasukan atau pengeluaran di luar iuran mingguan
      </AlertDialogDescription>
    </div>

    <Separator />

    <form
      method="POST"
      action="?/addTransaction"
      class="space-y-4"
      use:enhance={() => {
        txSubmitting = true;
        txError = null;
        return async ({ result }) => {
          txSubmitting = false;
          if (result.type === 'failure') {
            txError =
              (result.data as { message?: string } | undefined)?.message ??
              'Gagal menyimpan catatan.';
            return;
          }
          if (result.type === 'success') {
            const added = (
              result.data as { transaction?: KasTransaction } | undefined
            )?.transaction;
            if (added) {
              localTransactions = [added, ...localTransactions].sort(
                (a, b) =>
                  b.date.localeCompare(a.date) ||
                  b.createdAt.localeCompare(a.createdAt),
              );
            }
            txDialogOpen = false;
            await invalidateAll();
          }
        };
      }}
    >
      <input type="hidden" name="type" value={txType} />

      <div class="grid grid-cols-2 gap-1 rounded-xl border border-border bg-secondary/50 p-1">
        <button
          type="button"
          onclick={() => (txType = 'expense')}
          class={cn(
            'h-8 cursor-pointer rounded-lg text-xs font-medium transition-colors duration-150',
            txType === 'expense'
              ? 'bg-card text-foreground shadow-xs'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          Pengeluaran
        </button>
        <button
          type="button"
          onclick={() => (txType = 'income')}
          class={cn(
            'h-8 cursor-pointer rounded-lg text-xs font-medium transition-colors duration-150',
            txType === 'income'
              ? 'bg-card text-foreground shadow-xs'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          Pemasukan
        </button>
      </div>

      <div>
        <label for="tx-title" class="mb-1.5 block text-xs font-medium text-muted-foreground">
          Keterangan
        </label>
        <Input
          id="tx-title"
          name="title"
          type="text"
          required
          placeholder="Contoh: Beli spidol & penghapus"
          bind:value={txTitle}
          class="h-10 rounded-xl"
        />
      </div>

      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label for="tx-amount" class="mb-1.5 block text-xs font-medium text-muted-foreground">
            Nominal (Rp)
          </label>
          <Input
            id="tx-amount"
            name="amount"
            type="number"
            min={100}
            step={100}
            required
            bind:value={txAmount}
            class="h-10 rounded-xl font-mono font-medium tabular-nums"
          />
        </div>
        <div>
          <label for="tx-date" class="mb-1.5 block text-xs font-medium text-muted-foreground">
            Tanggal
          </label>
          <Input
            id="tx-date"
            name="date"
            type="date"
            required
            bind:value={txDate}
            class="h-10 rounded-xl font-mono"
          />
        </div>
      </div>

      {#if txError}
        <p role="alert" class="text-xs font-medium text-destructive">
          {txError}
        </p>
      {/if}

      <AlertDialogFooter class="flex-row items-center justify-end gap-2 pt-1">
        <AlertDialogCancel
          type="button"
          disabled={txSubmitting}
          class="mt-0 h-9 rounded-xl px-4 font-medium normal-case tracking-normal"
        >
          Batal
        </AlertDialogCancel>
        <Button
          type="submit"
          disabled={txSubmitting}
          class="h-9 rounded-xl px-4 font-medium normal-case tracking-normal"
        >
          <IconCheck class="size-5" />
          {txSubmitting ? 'Menyimpan' : 'Simpan'}
        </Button>
      </AlertDialogFooter>
    </form>
  </AlertDialogContent>
</AlertDialog>

<!-- Kas Amount Setting Dialog (Bendahara & Dev only) -->
<AlertDialog open={amountDialogOpen} onOpenChange={handleAmountDialogChange}>
  <AlertDialogContent class="duo-card max-w-sm rounded-2xl border-border">
    <div class="space-y-1">
      <AlertDialogTitle class="font-display text-lg font-semibold">
        Atur nominal kas
      </AlertDialogTitle>
      <AlertDialogDescription class="text-xs text-muted-foreground">
        Nominal ini dipakai otomatis saat mencatat pembayaran baru
      </AlertDialogDescription>
    </div>

    <Separator />

    <form
      method="POST"
      action="?/setKasAmount"
      class="space-y-4"
      use:enhance={() => {
        savingKasAmount = true;
        amountFormError = null;
        return async ({ result }) => {
          savingKasAmount = false;
          if (result.type === 'failure') {
            amountFormError =
              (result.data as { message?: string } | undefined)?.message ??
              'Gagal menyimpan nominal kas.';
            return;
          }
          if (result.type === 'success') {
            const updated = (
              result.data as { kasAmount?: number } | undefined
            )?.kasAmount;
            if (typeof updated === 'number' && updated > 0) {
              localKasAmount = updated;
            }
            amountDialogOpen = false;
            await invalidateAll();
          }
        };
      }}
    >
      <div>
        <label for="kas-default-amount" class="mb-1.5 block text-xs font-medium text-muted-foreground">
          Nominal per minggu (Rp)
        </label>
        <Input
          id="kas-default-amount"
          name="kasAmount"
          type="number"
          min={500}
          step={500}
          required
          bind:value={draftKasAmount}
          class="h-10 rounded-xl font-mono font-medium tabular-nums"
        />
      </div>

      {#if amountFormError}
        <p role="alert" class="text-xs font-medium text-destructive">
          {amountFormError}
        </p>
      {/if}

      <AlertDialogFooter class="flex-row items-center justify-end gap-2 pt-1">
        <AlertDialogCancel
          type="button"
          disabled={savingKasAmount}
          class="mt-0 h-9 rounded-xl px-4 font-medium normal-case tracking-normal"
        >
          Batal
        </AlertDialogCancel>
        <Button
          type="submit"
          disabled={savingKasAmount}
          class="h-9 rounded-xl px-4 font-medium normal-case tracking-normal"
        >
          <IconCheck class="size-5" />
          {savingKasAmount ? 'Menyimpan' : 'Simpan'}
        </Button>
      </AlertDialogFooter>
    </form>
  </AlertDialogContent>
</AlertDialog>

<!-- Quick Cell Editor Dialog (Bendahara & Dev only) -->
<AlertDialog open={dialogOpen} onOpenChange={handleDialogOpenChange}>
  <AlertDialogContent class="duo-card max-w-md rounded-2xl border-border">
    {#if editingCell}
      <div class="space-y-1">
        <p class="font-mono text-xs text-muted-foreground tabular-nums">
          {editingCell.weekLabel} ({editingCell.shortDateLabel}) · {MONTH_NAMES_ID[selectedMonth - 1]} {selectedYear}
        </p>
        <AlertDialogTitle class="font-display text-lg font-semibold">
          {editingCell.student.name}
        </AlertDialogTitle>
        <AlertDialogDescription class="font-mono text-xs text-muted-foreground tabular-nums">
          Nominal: {formatRupiah(formAmount)}
        </AlertDialogDescription>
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
        <input type="hidden" name="amount" value={formAmount} />

        <div>
          <label for="kas-date" class="mb-1.5 block text-xs font-medium text-muted-foreground">
            Tanggal bayar
          </label>
          <Input
            id="kas-date"
            name="paidAt"
            type="date"
            required
            bind:value={formDate}
            class="h-10 rounded-xl font-mono"
          />
        </div>

        {#if formError}
          <p role="alert" class="text-xs font-medium text-destructive">{formError}</p>
        {/if}

        <AlertDialogFooter class="flex-row items-center justify-between gap-2 pt-2">
          {#if editingCell.existing}
            <Button
              type="submit"
              formaction="?/remove"
              variant="destructive"
              disabled={submitting}
              class="h-9 rounded-xl px-3.5 font-medium normal-case tracking-normal"
            >
              <IconTrash class="size-5" />
              Hapus
            </Button>
          {:else}
            <div></div>
          {/if}

          <div class="flex items-center gap-2">
            <AlertDialogCancel
              type="button"
              disabled={submitting}
              class="mt-0 h-9 rounded-xl px-4 font-medium normal-case tracking-normal"
            >
              Batal
            </AlertDialogCancel>
            <Button
              type="submit"
              disabled={submitting}
              class="h-9 rounded-xl px-4 font-medium normal-case tracking-normal"
            >
              <IconCheck class="size-5" />
              {submitting ? 'Menyimpan' : 'Simpan'}
            </Button>
          </div>
        </AlertDialogFooter>
      </form>
    {/if}
  </AlertDialogContent>
</AlertDialog>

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
  animation-delay: calc(var(--i, 0) * 45ms);
}
</style>
