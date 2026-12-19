<script lang="ts">
import type { BazzarOrder } from '@be/modules/bazzar-orders/model';
import type { UserModel } from '@be/modules/user/model';
import IconArrowDown from '@tabler/icons-svelte-runes/icons/arrow-down';
import IconArrowUp from '@tabler/icons-svelte-runes/icons/arrow-up';
import IconArrowsSort from '@tabler/icons-svelte-runes/icons/arrows-sort';
import IconBan from '@tabler/icons-svelte-runes/icons/ban';
import IconBoxMultiple from '@tabler/icons-svelte-runes/icons/box-multiple';
import IconCheck from '@tabler/icons-svelte-runes/icons/check';
import IconChefHat from '@tabler/icons-svelte-runes/icons/chef-hat';
import IconChevronDown from '@tabler/icons-svelte-runes/icons/chevron-down';
import IconCoffee from '@tabler/icons-svelte-runes/icons/coffee';
import IconLayoutList from '@tabler/icons-svelte-runes/icons/layout-list';
import IconLock from '@tabler/icons-svelte-runes/icons/lock';
import IconPencil from '@tabler/icons-svelte-runes/icons/pencil';
import IconRefresh from '@tabler/icons-svelte-runes/icons/refresh';
import IconArrowsSplit2 from '@tabler/icons-svelte-runes/icons/arrows-split-2';
import IconTable from '@tabler/icons-svelte-runes/icons/table';
import IconTrash from '@tabler/icons-svelte-runes/icons/trash';
import IconUsers from '@tabler/icons-svelte-runes/icons/users';
import IconToolsKitchen2 from '@tabler/icons-svelte-runes/icons/tools-kitchen-2';
import IconWallet from '@tabler/icons-svelte-runes/icons/wallet';
import type { Snippet } from 'svelte';
import api from '#lib/client/api.ts';
import InfoHint from '#lib/components/shared/InfoHint.svelte';
import PageHero from '#lib/components/shared/PageHero.svelte';
import XiRplMascot from '#lib/components/shared/XiRplMascot.svelte';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
} from '#lib/components/ui/alert-dialog/index.ts';
import { Button } from '#lib/components/ui/button/index.ts';
import { Checkbox } from '#lib/components/ui/checkbox/index.ts';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '#lib/components/ui/dropdown-menu/index.ts';
import { Skeleton } from '#lib/components/ui/skeleton/index.ts';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '#lib/components/ui/tooltip/index.ts';
import type { SessionUser } from '#lib/server/auth/session.ts';
import { cn, mergeProps } from '#lib/utils.ts';
import BazzarOrdersSkeleton from './BazzarOrdersSkeleton.svelte';
import FlavorChip from './FlavorChip.svelte';
import {
  allocFlavorRowId,
  BAZZAR_LOCKED,
  clock,
  computeOrderTotals,
  createEmptyForm,
  defaultSortDirForKey,
  defaultStudentSortDirForKey,
  FLAVOR_LABEL,
  FLAVORS,
  flavorGroups,
  flavorLabel,
  type GroupBy,
  groupByItem,
  groupByStudents,
  type OrderForm,
  resizeFlavors,
  rupiah,
  SORT_LABELS,
  SORT_OPTIONS,
  type SortDir,
  type SortKey,
  STUDENT_SORT_LABELS,
  STUDENT_SORT_OPTIONS,
  type StudentSortKey,
  sortOrders,
  TABLE_COLUMNS,
  toPayloadFlavor,
} from './orders.ts';
import SellerCombobox from './SellerCombobox.svelte';

type Student = UserModel['Student'];

let { user }: { user: SessionUser } = $props();

const canManage = $derived(
  !BAZZAR_LOCKED &&
    (user.id === 'd1f8f009-f157-49eb-abc8-44ae6a55a409' ||
      user.role === 'developer'),
);

let students = $state.raw<Student[]>([]);
let loadingStudents = $state(true);
let orders = $state.raw<BazzarOrder[]>([]);
let loading = $state(true);
let busy = $state(false);
let error = $state('');
let form = $state<OrderForm>(createEmptyForm());
let editingId = $state<string | null>(null);
let view = $state<'list' | 'table'>('list');
let groupBy = $state<GroupBy>('none');
let sortKey = $state<SortKey>('created_at');
let sortDir = $state<SortDir>('desc');
let studentSortKey = $state<StudentSortKey>('orders');
let studentSortDir = $state<SortDir>('desc');
let syncedAt = $state<Date | null>(null);
let pendingDelete = $state<{ id: string; customer: string } | null>(null);
let busyLock = false;

$effect(() => {
  let alive = true;
  api.users.students
    .get()
    .then(({ data }) => {
      if (!alive) return;
      if (data) students = data.data;
      loadingStudents = false;
    })
    .catch(() => {
      if (alive) loadingStudents = false;
    });
  return () => {
    alive = false;
  };
});

async function load(silent: boolean, force = false) {
  if (busyLock && !force) return;
  if (!silent) loading = true;
  try {
    const { data } = await api['bazzar-orders'].get();
    if (!data) throw new Error('Gagal memuat pesanan.');
    orders = data.data;
    syncedAt = new Date();
    error = '';
  } catch {
    error = 'Gagal memuat pesanan. Coba lagi.';
  } finally {
    if (!silent) loading = false;
  }
}

$effect(() => {
  void load(false);
});

// Auto refresh every 5s; hidden tabs skip the poll.
$effect(() => {
  const id = setInterval(() => {
    if (!document.hidden) void load(true);
  }, 5000);
  return () => clearInterval(id);
});

async function withBusy(task: () => Promise<void>) {
  if (busyLock) return;
  busyLock = true;
  busy = true;
  error = '';
  try {
    await task();
  } catch {
    error = 'Terjadi kesalahan. Coba lagi.';
  } finally {
    busyLock = false;
    busy = false;
  }
}

function reset() {
  editingId = null;
  form = createEmptyForm();
}

function setFoodQuantity(quantity: number) {
  form = {
    ...form,
    food_quantity: quantity,
    flavors: resizeFlavors(form.flavors, quantity),
  };
}

function toggleFlavor(index: number, flavor: string) {
  form = {
    ...form,
    flavors: form.flavors.map((row, at) =>
      at === index
        ? {
            ...row,
            picked: row.picked.includes(flavor)
              ? row.picked.filter((entry) => entry !== flavor)
              : [...row.picked, flavor],
          }
        : row,
    ),
  };
}

const totals = $derived(computeOrderTotals(orders));

function handleSort(key: SortKey) {
  if (sortKey === key) {
    sortDir = sortDir === 'asc' ? 'desc' : 'asc';
  } else {
    sortKey = key;
    sortDir = defaultSortDirForKey(key);
  }
}

const sortedOrders = $derived(sortOrders(orders, sortKey, sortDir));
const itemGroups = $derived(groupByItem(sortedOrders));
const studentGroups = $derived(
  groupByStudents(
    students,
    orders,
    sortedOrders,
    studentSortKey,
    studentSortDir,
  ),
);
const activeGroups = $derived(
  groupBy === 'item'
    ? itemGroups
    : groupBy === 'students'
      ? studentGroups
      : null,
);

const totalItems = $derived(form.food_quantity + form.drink_quantity);

async function submit(event: SubmitEvent) {
  event.preventDefault();
  if (busyLock) return;
  if (!form.customer_name.trim() || !form.seller.trim()) {
    error = 'Nama pelanggan dan penjual wajib diisi.';
    return;
  }
  if (
    ![form.food_quantity, form.drink_quantity].every(
      (value) => Number.isSafeInteger(value) && value >= 0 && value <= 214748,
    )
  ) {
    error =
      'Isi jumlah makanan dan minuman dengan bilangan bulat dari 0 sampai 214748.';
    return;
  }
  if (form.food_quantity + form.drink_quantity === 0) {
    error =
      'Isi minimal satu porsi Pangsit Sitt atau satu cup Es Lemon Tea Mager.';
    return;
  }
  const flavors = form.flavors.slice(0, form.food_quantity);

  await withBusy(async () => {
    const body = {
      customer_name: form.customer_name.trim(),
      seller: form.seller.trim(),
      food_quantity: form.food_quantity,
      drink_quantity: form.drink_quantity,
      food_flavors: flavors.map((row) => toPayloadFlavor(row.picked)),
      note: form.note.trim() || undefined,
    };
    const response = editingId
      ? await api['bazzar-orders']({ id: editingId }).put(body)
      : await api['bazzar-orders'].post(body);
    if (response.error || !response.data) {
      throw new Error('Gagal menyimpan pesanan.');
    }
    reset();
    await load(true, true);
  });
}

async function editOrder(id: string) {
  await withBusy(async () => {
    const { data, error: requestError } = await api['bazzar-orders']({
      id,
    }).get();
    if (requestError || !data) throw new Error('Gagal memuat pesanan.');
    const order = data.data;
    form = {
      customer_name: order.customer_name,
      seller: order.seller,
      food_quantity: order.food_quantity,
      drink_quantity: order.drink_quantity,
      note: order.note ?? '',
      flavors: resizeFlavors(
        order.food_flavors.map((entry) => ({
          id: allocFlavorRowId(),
          picked:
            !entry || entry === 'original'
              ? []
              : entry
                  .split('+')
                  .filter((f) =>
                    FLAVORS.includes(f as (typeof FLAVORS)[number]),
                  ),
        })),
        order.food_quantity,
      ),
    };
    editingId = id;
    document
      .getElementById('bazzar-order-form')
      ?.scrollIntoView({ behavior: 'smooth' });
  });
}

async function toggleDone(order: BazzarOrder) {
  await withBusy(async () => {
    const { error: requestError } = await api['bazzar-orders']({
      id: order.id,
    }).done.patch({ done: !order.done });
    if (requestError) throw new Error('Gagal menandai pesanan.');
    orders = orders.map((item) =>
      item.id === order.id ? { ...item, done: !item.done } : item,
    );
    await load(true, true);
  });
}

async function deleteOrder(id: string) {
  if (busyLock) return;
  await withBusy(async () => {
    const { error: requestError } = await api['bazzar-orders']({ id }).delete();
    if (requestError) throw new Error('Gagal menghapus pesanan.');
    if (editingId === id) reset();
    await load(true, true);
  });
}
</script>

{#snippet ActionTooltip({
  category,
  label,
  trigger,
}: {
  category: string;
  label: string | Snippet;
  trigger: Snippet<[Record<string, unknown>]>;
})}
  <Tooltip>
    <TooltipTrigger>
      {#snippet child({ props })}
        {@render trigger(props)}
      {/snippet}
    </TooltipTrigger>
    <TooltipContent
      side="bottom"
      sideOffset={6}
      class="flex flex-col items-center gap-0.5 rounded-lg px-2.5 py-1 text-center font-medium shadow-md"
    >
      <span class="font-semibold text-xs">{category}</span>
      {#if typeof label === 'string'}
        <span class="text-xs opacity-80">{label}</span>
      {:else}
        {@render label()}
      {/if}
    </TooltipContent>
  </Tooltip>
{/snippet}

{#snippet orderCard(order: BazzarOrder)}
  {@const groups = flavorGroups(order.food_flavors, order.food_quantity)}
  <li
    class={cn(
      'duo-card relative overflow-hidden rounded-2xl border-2 p-4',
      order.done
        ? 'border-emerald-400 bg-pastel-green/60 [--duo-shade:rgb(16_185_129/0.35)] dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:[--duo-shade:rgb(0_0_0/0.4)]'
        : 'bg-card',
    )}
  >
    <span class="border-border absolute inset-y-0 left-0 border-r-2 border-dashed"></span>
    <div class="flex flex-wrap items-start justify-between gap-2 pl-2">
      <div class="min-w-0">
        <h3 class="font-display truncate text-lg font-semibold">
          {order.customer_name}
        </h3>
        <p class="text-muted-foreground flex items-center gap-1 text-sm font-medium">
          <IconUsers class="size-4" />
          Penjual: {order.seller}
        </p>
      </div>
      <div class="text-right">
        <strong class="font-display block text-lg font-semibold tabular-nums">
          {rupiah.format(order.price)}
        </strong>
        {#if order.done}
          <span class="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2 py-0.5 text-xs font-medium text-white">
            <IconCheck class="size-3.5" /> Selesai
          </span>
        {/if}
      </div>
    </div>

    <dl class="mt-3 grid grid-cols-2 gap-2 pl-2 text-sm">
      <div>
        <dt class="text-muted-foreground text-xs font-medium">
          Pangsit Sitt
        </dt>
        <dd class="font-semibold tabular-nums">{order.food_quantity} porsi</dd>
      </div>
      <div>
        <dt class="text-muted-foreground text-xs font-medium">
          Es Lemon Tea Mager
        </dt>
        <dd class="font-semibold tabular-nums">{order.drink_quantity} cup</dd>
      </div>
    </dl>

    {#if groups.length > 0}
      <ul class="mt-2 flex flex-wrap gap-1.5 pl-2">
        {#each groups as group (group.entry)}
          <li class="flex items-center gap-1">
            <FlavorChip entry={group.entry} />
            <span class="text-muted-foreground text-xs font-medium tabular-nums">
              ×{group.count}
            </span>
          </li>
        {/each}
      </ul>
    {/if}

    {#if order.note}
      <p class="mt-2 rounded-lg bg-black/5 dark:bg-white/5 px-2 py-1 pl-2 text-sm font-medium whitespace-pre-wrap">
        {order.note}
      </p>
    {/if}

    <p class="text-muted-foreground mt-2 pl-2 text-xs font-medium tabular-nums">
      Dibuat: {clock(order.created_at)}
      {order.updated_at !== order.created_at
        ? ` · Diperbarui: ${clock(order.updated_at)}`
        : ''}
    </p>

    {#if canManage}
      <div class="mt-3 flex flex-wrap gap-2 pl-2">
        <Button
          type="button"
          variant={order.done ? 'outline' : 'special'}
          size="sm"
          disabled={busy}
          onclick={() => void toggleDone(order)}
          aria-label={`${order.done ? 'Batalkan selesai' : 'Tandai selesai'} pesanan ${order.customer_name}`}
        >
          <IconCheck />
          {order.done ? 'Batal selesai' : 'Pesanan selesai'}
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={busy}
          onclick={() => void editOrder(order.id)}
          aria-label={`Ubah pesanan ${order.customer_name}`}
        >
          <IconPencil /> Ubah
        </Button>
        <Button
          type="button"
          variant="destructive"
          size="sm"
          disabled={busy}
          onclick={() =>
            (pendingDelete = {
              id: order.id,
              customer: order.customer_name,
            })}
          aria-label={`Hapus pesanan ${order.customer_name}`}
        >
          <IconTrash /> Hapus
        </Button>
      </div>
    {/if}
  </li>
{/snippet}

{#snippet ordersTable(items: BazzarOrder[])}
  <div class="duo-card overflow-hidden rounded-2xl border-2">
    <div class="overflow-x-auto">
      <table class="w-full min-w-240 border-collapse text-sm">
        <thead>
          <tr class="bg-muted text-muted-foreground text-left text-xs font-semibold">
            {#each TABLE_COLUMNS as col (col.key)}
              {@const isSorted = sortKey === col.key}
              <th
                scope="col"
                onclick={() => handleSort(col.key)}
                class="group/th cursor-pointer select-none px-3 py-2 transition-colors hover:bg-black/5 dark:hover:bg-white/5"
                aria-sort={isSorted
                  ? sortDir === 'asc'
                    ? 'ascending'
                    : 'descending'
                  : 'none'}
              >
                <div class="flex items-center gap-1.5">
                  <span>{col.label}</span>
                  {#if isSorted}
                    {#if sortDir === 'asc'}
                      <IconArrowUp class="size-4 text-primary" />
                    {:else}
                      <IconArrowDown class="size-4 text-primary" />
                    {/if}
                  {:else}
                    <IconArrowsSort
                      class="size-3.5 opacity-30 transition-opacity group-hover/th:opacity-100"
                    />
                  {/if}
                </div>
              </th>
            {/each}
            {#if canManage}
              <th scope="col" class="px-3 py-2 text-right">Aksi</th>
            {/if}
          </tr>
        </thead>
        <tbody>
          {#each items as order (order.id)}
            <tr
              class={cn(
                'border-border border-t-2',
                order.done
                  ? 'bg-pastel-green/70 text-emerald-950 dark:bg-emerald-500/15 dark:text-emerald-100'
                  : 'bg-card even:bg-muted/30',
              )}
            >
              <td class="px-3 py-2 font-semibold">
                <span class="flex items-center gap-1.5">
                  {#if order.done}
                    <IconCheck
                      class="size-4 shrink-0 text-emerald-700 dark:text-emerald-300"
                    />
                  {/if}
                  {order.customer_name}
                </span>
              </td>
              <td class="px-3 py-2 font-medium">{order.seller}</td>
              <td class="px-3 py-2 tabular-nums">{order.food_quantity}</td>
              <td class="px-3 py-2">
                {#if order.food_quantity > 0}
                  <span class="flex flex-wrap gap-1">
                    {#each flavorGroups(order.food_flavors, order.food_quantity) as group (group.entry)}
                      <span class="inline-flex items-center gap-1">
                        <FlavorChip entry={group.entry} />
                        <span class="text-xs font-medium tabular-nums">×{group.count}</span>
                      </span>
                    {/each}
                  </span>
                {:else}
                  <span class="text-muted-foreground">—</span>
                {/if}
              </td>
              <td class="px-3 py-2 tabular-nums">{order.drink_quantity}</td>
              <td class="px-3 py-2 font-semibold tabular-nums">
                {rupiah.format(order.price)}
              </td>
              <td class="text-muted-foreground max-w-56 truncate px-3 py-2">
                {order.note ?? '—'}
              </td>
              <td class="text-muted-foreground px-3 py-2 text-xs font-medium whitespace-nowrap tabular-nums">
                {clock(order.created_at)}
              </td>
              {#if canManage}
                <td class="px-3 py-2">
                  <span class="flex justify-end gap-1">
                    <Button
                      type="button"
                      variant={order.done ? 'outline' : 'special'}
                      size="xs"
                      disabled={busy}
                      onclick={() => void toggleDone(order)}
                      aria-label={`${order.done ? 'Batalkan selesai' : 'Tandai selesai'} pesanan ${order.customer_name}`}
                    >
                      <IconCheck />
                      {order.done ? 'Batal' : 'Selesai'}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="icon-xs"
                      disabled={busy}
                      onclick={() => void editOrder(order.id)}
                      aria-label={`Ubah pesanan ${order.customer_name}`}
                    >
                      <IconPencil />
                    </Button>
                    <Button
                      type="button"
                      variant="destructive"
                      size="icon-xs"
                      disabled={busy}
                      onclick={() =>
                        (pendingDelete = {
                          id: order.id,
                          customer: order.customer_name,
                        })}
                      aria-label={`Hapus pesanan ${order.customer_name}`}
                    >
                      <IconTrash />
                    </Button>
                  </span>
                </td>
              {/if}
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </div>
{/snippet}

{#if loading && orders.length === 0}
  <BazzarOrdersSkeleton {canManage} />
{:else}
  <main class="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
    <PageHero
      pill="Kantin bazzar"
      title="Pesanan Bazzar"
      desc="Pangsit Sitt (Rp5.000/porsi) & Es Lemon Tea Mager (Rp5.000/cup)"
    >
      <XiRplMascot
        pose="cheer"
        size={150}
        class="hidden h-auto w-28 shrink-0 sm:block sm:w-36"
      />
    </PageHero>

    {#if BAZZAR_LOCKED}
      <div
        role="status"
        class="border-brand-yellow bg-pastel-yellow/70 text-brand-navy flex items-center gap-3 rounded-2xl border-2 px-4 py-3 text-sm font-medium dark:bg-amber-400/15 dark:text-amber-200"
      >
        <IconLock class="size-5 shrink-0" />
        <span>
          Halaman bazzar telah dikunci (hanya lihat). Pesanan tidak dapat
          ditambah, diubah, atau dihapus.
        </span>
      </div>
    {/if}

    {#if error}
      <p
        role="alert"
        class="border-destructive bg-destructive/10 text-destructive rounded-xl border-2 p-3 font-semibold"
      >
        {error}
      </p>
    {/if}

    {#if canManage}
      <section
        id="bazzar-order-form"
        class="duo-card scroll-mt-20 rounded-3xl border-2 bg-card p-5 sm:p-6"
      >
        <div class="mb-5 flex items-center gap-3">
          <span class="border-brand-blue/40 bg-pastel-blue text-brand-navy dark:text-accent-foreground grid size-10 shrink-0 place-items-center rounded-2xl border-2">
            <IconChefHat class="size-6" />
          </span>
          <div>
            <h2 class="font-display text-xl font-semibold">
              {editingId ? 'Ubah pesanan' : 'Catat pesanan baru'}
            </h2>
            <p class="text-muted-foreground text-sm">
              {editingId
                ? 'Perubahan akan menggantikan data pesanan ini.'
                : 'Isi nama pemesan, siswa penerima, lalu rasanya.'}
            </p>
          </div>
        </div>

        <form onsubmit={submit} class="grid gap-4 sm:grid-cols-2">
          <label class="grid gap-1.5 font-medium">
            Nama pelanggan
            <input
              required
              maxlength={255}
              bind:value={form.customer_name}
              placeholder="Siapa yang memesan?"
              class="border-input bg-background focus-visible:border-ring h-11 rounded-xl border-2 px-3 font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            />
          </label>

          <div class="grid gap-1.5">
            <span class="flex items-center gap-1.5 font-medium">
              Nama penjual
              <InfoHint
                label="Nama penjual"
                text="Siswa yang menerima pesanan ini."
              />
            </span>
            <SellerCombobox
              value={form.seller}
              disabled={busy}
              {students}
              {loadingStudents}
              onChange={(seller) => (form = { ...form, seller })}
            />
          </div>

          <div class="grid gap-3 rounded-2xl border-2 border-dashed p-4 sm:col-span-2 sm:grid-cols-[10rem_1fr]">
            <label class="grid content-start gap-1.5 font-medium">
              Pangsit Sitt
              <input
                type="number"
                min="0"
                max="214748"
                step="1"
                required
                value={form.food_quantity}
                oninput={(event) =>
                  setFoodQuantity(
                    event.currentTarget.value === ''
                      ? 0
                      : Number(event.currentTarget.value),
                  )}
                class="border-input bg-background focus-visible:border-ring h-11 rounded-xl border-2 px-3 font-medium tabular-nums outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
              />
            </label>

            <div class="space-y-2">
              <p class="text-sm font-medium">
                Varian rasa per porsi Pangsit Sitt{' '}
                <span class="text-muted-foreground font-normal">
                  (kosongkan untuk Original, boleh lebih dari satu = mix)
                </span>
              </p>
              {#if form.food_quantity === 0}
                <p class="text-muted-foreground rounded-xl border-2 border-dashed p-3 text-sm">
                  Isi jumlah porsi dulu untuk memilih rasa.
                </p>
              {/if}
              <div class="grid max-h-56 gap-2 overflow-y-auto pr-1">
                {#each form.flavors as row, index (row.id)}
                  <div class="flex flex-wrap items-center gap-2 rounded-xl bg-muted/60 px-2.5 py-2">
                    <span class="bg-card border-border grid size-7 shrink-0 place-items-center rounded-lg border-2 text-xs font-semibold tabular-nums">
                      {index + 1}
                    </span>
                    <div class="flex flex-wrap items-center gap-2 max-sm:grid max-sm:flex-1 max-sm:grid-cols-2">
                      {#each FLAVORS as flavor (flavor)}
                        {@const checked = row.picked.includes(flavor)}
                        {@const id = `flavor-${row.id}-${flavor}`}
                        <label
                          for={id}
                          class={cn(
                            'flex cursor-pointer items-center gap-1.5 rounded-full border-2 px-2.5 py-1 text-sm font-medium transition-colors max-sm:justify-self-center',
                            flavor === 'manis' && 'max-sm:col-span-2',
                            checked
                              ? 'border-primary bg-primary/10 text-primary'
                              : 'border-border bg-card hover:bg-accent',
                          )}
                        >
                          <Checkbox
                            {id}
                            bind:checked={
                              () => checked,
                              () => toggleFlavor(index, flavor)
                            }
                            class="size-4 rounded"
                          />
                          {FLAVOR_LABEL[flavor]}
                        </label>
                      {/each}
                    </div>
                    {#if row.picked.length > 1}
                      <span class="border-border bg-secondary text-foreground inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium max-sm:order-2">
                        <IconArrowsSplit2 class="size-3.5" />
                        {flavorLabel(toPayloadFlavor(row.picked))} · mix
                      </span>
                    {/if}
                    {#if row.picked.length === 0}
                      <span class="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700 max-sm:order-2 dark:bg-slate-800 dark:text-slate-300">
                        Original
                      </span>
                    {/if}
                  </div>
                {/each}
              </div>
            </div>
          </div>

          <label class="grid gap-1.5 font-medium">
            Es Lemon Tea Mager
            <input
              type="number"
              min="0"
              max="214748"
              step="1"
              required
              value={form.drink_quantity}
              oninput={(event) =>
                (form = {
                  ...form,
                  drink_quantity:
                    event.currentTarget.value === ''
                      ? 0
                      : Number(event.currentTarget.value),
                })}
              class="border-input bg-background focus-visible:border-ring h-11 rounded-xl border-2 px-3 font-medium tabular-nums outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            />
          </label>

          <label class="grid gap-1.5 font-medium">
            Catatan (opsional)
            <textarea
              bind:value={form.note}
              placeholder="Contoh: tanpa saus, bungkus terpisah"
              class="border-input bg-background focus-visible:border-ring min-h-11 rounded-xl border-2 px-3 py-2 font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            ></textarea>
          </label>

          <div class="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-muted/60 p-3 sm:col-span-2">
            <p class="font-semibold">
              Total pesanan:{' '}
              <span class="text-primary text-lg tabular-nums">
                {rupiah.format(totalItems * 5000)}
              </span>
              <span class="text-muted-foreground ml-2 text-sm font-medium tabular-nums">
                ({totalItems} item)
              </span>
            </p>
            <div class="flex gap-2">
              <Button type="submit" size="lg" disabled={busy}>
                {busy
                  ? 'Memproses'
                  : editingId
                    ? 'Simpan perubahan'
                    : 'Tambah pesanan'}
              </Button>
              {#if editingId}
                <Button
                  type="button"
                  size="lg"
                  variant="outline"
                  disabled={busy}
                  onclick={reset}
                >
                  Batal
                </Button>
              {/if}
            </div>
          </div>
        </form>
      </section>
    {/if}

    <section class="space-y-4" aria-labelledby="bazzar-list-title">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="bazzar-list-title" class="font-display text-2xl font-semibold">
            Daftar pesanan
          </h2>
          <p class="text-muted-foreground flex items-center gap-1.5 text-sm font-medium">
            <IconRefresh class={cn('size-4', loading && 'animate-spin')} />
            {syncedAt ? 'Diperbarui otomatis setiap 5 detik' : 'Memuat'}
          </p>
        </div>

        <div
          role="toolbar"
          aria-label="Filter dan tampilan daftar pesanan"
          class="flex flex-wrap items-center gap-2"
        >
          <!-- [Sort] -->
          {#snippet sortTooltipLabel()}
            {#if groupBy === 'students'}
              <div class="flex flex-col items-center gap-0.5 text-xs opacity-90">
                <span class="inline-flex items-center gap-1">
                  <span>{STUDENT_SORT_LABELS[studentSortKey]}</span>
                  {#if studentSortDir === 'asc'}
                    <IconArrowUp class="size-3.5 text-primary shrink-0" />
                  {:else}
                    <IconArrowDown class="size-3.5 text-primary shrink-0" />
                  {/if}
                </span>
                <span class="inline-flex items-center gap-1">
                  <span>{SORT_LABELS[sortKey]}</span>
                  {#if sortDir === 'asc'}
                    <IconArrowUp class="size-3.5 text-primary shrink-0" />
                  {:else}
                    <IconArrowDown class="size-3.5 text-primary shrink-0" />
                  {/if}
                </span>
              </div>
            {:else}
              <span class="inline-flex items-center gap-1 text-xs opacity-90">
                <span>{SORT_LABELS[sortKey]}</span>
                {#if sortDir === 'asc'}
                  <IconArrowUp class="size-3.5 text-primary shrink-0" />
                {:else}
                  <IconArrowDown class="size-3.5 text-primary shrink-0" />
                {/if}
              </span>
            {/if}
          {/snippet}
          <div class="border-border bg-card flex rounded-xl border-2 p-1">
            <DropdownMenu>
              <Tooltip>
                <TooltipTrigger>
                  {#snippet child({ props: tooltipProps })}
                    <DropdownMenuTrigger>
                      {#snippet child({ props: menuProps })}
                        <button
                          {...mergeProps(tooltipProps, menuProps)}
                          type="button"
                          aria-label="Urutkan pesanan"
                          class="flex items-center justify-center rounded-lg p-1.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                        >
                          <IconArrowsSort class="size-5" />
                        </button>
                      {/snippet}
                    </DropdownMenuTrigger>
                  {/snippet}
                </TooltipTrigger>
                <TooltipContent
                  side="bottom"
                  sideOffset={6}
                  class="flex flex-col items-center gap-0.5 rounded-lg px-2.5 py-1 text-center font-medium shadow-md"
                >
                  <span class="font-semibold text-xs">Urutkan</span>
                  {@render sortTooltipLabel()}
                </TooltipContent>
              </Tooltip>

              <DropdownMenuContent align="end" class="w-56">
                {#if groupBy === 'students'}
                  <DropdownMenuSub>
                    <DropdownMenuSubTrigger>
                      Urutkan pesanan
                    </DropdownMenuSubTrigger>
                    <DropdownMenuSubContent sideOffset={8} class="w-56">
                      <DropdownMenuLabel>
                        Urutkan berdasarkan
                      </DropdownMenuLabel>
                      <DropdownMenuRadioGroup
                        bind:value={
                          () => sortKey,
                          (val) => (sortKey = val as SortKey)
                        }
                      >
                        {#each SORT_OPTIONS as opt (opt.key)}
                          <DropdownMenuRadioItem value={opt.key}>
                            {opt.label}
                          </DropdownMenuRadioItem>
                        {/each}
                      </DropdownMenuRadioGroup>
                      <DropdownMenuSeparator />
                      <DropdownMenuLabel>Arah urutan</DropdownMenuLabel>
                      <DropdownMenuRadioGroup
                        bind:value={
                          () => sortDir,
                          (val) => (sortDir = val as SortDir)
                        }
                      >
                        <DropdownMenuRadioItem value="asc">
                          Menaik (A-Z, 0-9)
                        </DropdownMenuRadioItem>
                        <DropdownMenuRadioItem value="desc">
                          Menurun (Z-A, 9-0)
                        </DropdownMenuRadioItem>
                      </DropdownMenuRadioGroup>
                    </DropdownMenuSubContent>
                  </DropdownMenuSub>
                  <DropdownMenuSeparator />
                  <DropdownMenuLabel>Urutkan siswa</DropdownMenuLabel>
                  <DropdownMenuRadioGroup
                    bind:value={
                      () => studentSortKey,
                      (val) => {
                        const nextKey = val as StudentSortKey;
                        studentSortKey = nextKey;
                        studentSortDir = defaultStudentSortDirForKey(nextKey);
                      }
                    }
                  >
                    {#each STUDENT_SORT_OPTIONS as opt (opt.key)}
                      <DropdownMenuRadioItem value={opt.key}>
                        {opt.label}
                      </DropdownMenuRadioItem>
                    {/each}
                  </DropdownMenuRadioGroup>
                  <DropdownMenuSeparator />
                  <DropdownMenuLabel>Arah urutan siswa</DropdownMenuLabel>
                  <DropdownMenuRadioGroup
                    bind:value={
                      () => studentSortDir,
                      (val) => (studentSortDir = val as SortDir)
                    }
                  >
                    <DropdownMenuRadioItem value="asc">
                      Menaik (A-Z, 0-9)
                    </DropdownMenuRadioItem>
                    <DropdownMenuRadioItem value="desc">
                      Menurun (Z-A, 9-0)
                    </DropdownMenuRadioItem>
                  </DropdownMenuRadioGroup>
                {:else}
                  <DropdownMenuLabel>Urutkan berdasarkan</DropdownMenuLabel>
                  <DropdownMenuRadioGroup
                    bind:value={
                      () => sortKey,
                      (val) => (sortKey = val as SortKey)
                    }
                  >
                    {#each SORT_OPTIONS as opt (opt.key)}
                      <DropdownMenuRadioItem value={opt.key}>
                        {opt.label}
                      </DropdownMenuRadioItem>
                    {/each}
                  </DropdownMenuRadioGroup>
                  <DropdownMenuSeparator />
                  <DropdownMenuLabel>Arah urutan</DropdownMenuLabel>
                  <DropdownMenuRadioGroup
                    bind:value={
                      () => sortDir,
                      (val) => (sortDir = val as SortDir)
                    }
                  >
                    <DropdownMenuRadioItem value="asc">
                      Menaik (A-Z, 0-9)
                    </DropdownMenuRadioItem>
                    <DropdownMenuRadioItem value="desc">
                      Menurun (Z-A, 9-0)
                    </DropdownMenuRadioItem>
                  </DropdownMenuRadioGroup>
                {/if}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          <!-- [None|Students|Item] -->
          <div class="border-border bg-card flex rounded-xl border-2 p-1">
            {#snippet groupNoneTrigger(props: Record<string, unknown>)}
              <button
                {...mergeProps(props, { onclick: () => (groupBy = 'none') })}
                type="button"
                aria-pressed={groupBy === 'none'}
                aria-label="Tanpa grup"
                class={cn(
                  'flex items-center justify-center rounded-lg p-1.5 text-sm font-medium transition-colors',
                  groupBy === 'none'
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-muted',
                )}
              >
                <IconBan class="size-5" />
              </button>
            {/snippet}
            {@render ActionTooltip({
              category: 'Kelompokkan',
              label: 'Tidak ada',
              trigger: groupNoneTrigger,
            })}

            {#snippet groupStudentsTrigger(props: Record<string, unknown>)}
              <button
                {...mergeProps(props, {
                  onclick: () => (groupBy = 'students'),
                })}
                type="button"
                aria-pressed={groupBy === 'students'}
                aria-label="Grup berdasarkan murid"
                class={cn(
                  'flex items-center justify-center rounded-lg p-1.5 text-sm font-medium transition-colors',
                  groupBy === 'students'
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-muted',
                )}
              >
                <IconUsers class="size-5" />
              </button>
            {/snippet}
            {@render ActionTooltip({
              category: 'Kelompokkan',
              label: 'Murid',
              trigger: groupStudentsTrigger,
            })}

            {#snippet groupItemTrigger(props: Record<string, unknown>)}
              <button
                {...mergeProps(props, { onclick: () => (groupBy = 'item') })}
                type="button"
                aria-pressed={groupBy === 'item'}
                aria-label="Grup berdasarkan item"
                class={cn(
                  'flex items-center justify-center rounded-lg p-1.5 text-sm font-medium transition-colors',
                  groupBy === 'item'
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-muted',
                )}
              >
                <IconBoxMultiple class="size-5" />
              </button>
            {/snippet}
            {@render ActionTooltip({
              category: 'Kelompokkan',
              label: 'Item',
              trigger: groupItemTrigger,
            })}
          </div>

          <!-- [Grid|Table] -->
          <div class="border-border bg-card flex rounded-xl border-2 p-1">
            {#snippet viewListTrigger(props: Record<string, unknown>)}
              <button
                {...mergeProps(props, { onclick: () => (view = 'list') })}
                type="button"
                aria-pressed={view === 'list'}
                aria-label="Tampilan grid"
                class={cn(
                  'flex items-center justify-center rounded-lg p-1.5 text-sm font-medium transition-colors',
                  view === 'list'
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-muted',
                )}
              >
                <IconLayoutList class="size-5" />
              </button>
            {/snippet}
            {@render ActionTooltip({
              category: 'Tampilkan',
              label: 'Grid',
              trigger: viewListTrigger,
            })}

            {#snippet viewTableTrigger(props: Record<string, unknown>)}
              <button
                {...mergeProps(props, { onclick: () => (view = 'table') })}
                type="button"
                aria-pressed={view === 'table'}
                aria-label="Tampilan tabel"
                class={cn(
                  'flex items-center justify-center rounded-lg p-1.5 text-sm font-medium transition-colors',
                  view === 'table'
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-muted',
                )}
              >
                <IconTable class="size-5" />
              </button>
            {/snippet}
            {@render ActionTooltip({
              category: 'Tampilkan',
              label: 'Tabel',
              trigger: viewTableTrigger,
            })}
          </div>
        </div>
      </div>

      {#if loading && orders.length === 0}
        <div class="grid gap-3 md:grid-cols-2">
          {#each [0, 1, 2, 3] as i (i)}
            <Skeleton class="h-44 rounded-2xl" />
          {/each}
        </div>
      {:else}
        <section
          class="grid grid-cols-2 gap-3 sm:grid-cols-4"
          aria-label="Rekap pesanan"
        >
          <div class="duo-card rounded-2xl border-2 p-3 border-brand-blue/40 bg-pastel-blue/70 text-brand-navy dark:text-accent-foreground">
            <p class="flex items-center gap-1.5 text-xs font-medium opacity-80">
              <IconUsers class="size-4" /> Pesanan
            </p>
            <p class="font-display mt-1 text-2xl font-semibold tabular-nums">
              {orders.length}
            </p>
            <p class="text-xs font-medium opacity-70 tabular-nums">
              {totals.doneCount} selesai
            </p>
          </div>

          <div class="duo-card rounded-2xl border-2 p-3 border-orange-300 bg-orange-100/80 text-orange-900">
            <p class="flex items-center gap-1.5 text-xs font-medium opacity-80">
              <IconToolsKitchen2 class="size-4" /> Pangsit Sitt
            </p>
            <p class="font-display mt-1 text-2xl font-semibold tabular-nums">
              {totals.foodCount}
            </p>
            <p class="text-xs font-medium opacity-70">porsi</p>
          </div>

          <div class="duo-card rounded-2xl border-2 p-3 border-emerald-300 bg-pastel-green/80 text-emerald-900">
            <p class="flex items-center gap-1.5 text-xs font-medium opacity-80">
              <IconCoffee class="size-4" /> Es Lemon Tea Mager
            </p>
            <p class="font-display mt-1 text-2xl font-semibold tabular-nums">
              {totals.drinkCount}
            </p>
            <p class="text-xs font-medium opacity-70">cup</p>
          </div>

          <div class="duo-card rounded-2xl border-2 p-3 border-brand-yellow/70 bg-pastel-yellow/80 text-brand-navy">
            <p class="flex items-center gap-1.5 text-xs font-medium opacity-80">
              <IconWallet class="size-4" /> Total penjualan
            </p>
            <p class="font-display mt-1 text-2xl font-semibold tabular-nums">
              {rupiah.format(totals.totalPrice)}
            </p>
            <p class="text-xs font-medium opacity-70 tabular-nums">
              {totals.foodCount + totals.drinkCount} item
            </p>
          </div>
        </section>

        {#if orders.length === 0}
          <div class="bg-card rounded-3xl border-2 border-dashed p-8 text-center">
            <p class="font-display text-lg font-semibold">
              Belum ada pesanan
            </p>
            <p class="text-muted-foreground text-sm">
              Pesanan yang dicatat akan muncul di sini otomatis.
            </p>
          </div>
        {:else if activeGroups}
          <div class="space-y-4">
            {#if groupBy === 'students'}
              <div class="flex items-center justify-between px-1 text-xs font-medium text-muted-foreground">
                <span class="tabular-nums">{studentGroups.length} murid</span>
                <span class="inline-flex items-center gap-1">
                  <span>
                    Urutan murid: {STUDENT_SORT_LABELS[studentSortKey]}
                  </span>
                  {#if studentSortDir === 'asc'}
                    <IconArrowUp class="size-3.5 text-primary shrink-0" />
                  {:else}
                    <IconArrowDown class="size-3.5 text-primary shrink-0" />
                  {/if}
                </span>
              </div>
            {/if}
            {#each activeGroups as group (group.id)}
              <details
                open={group.orders.length > 0}
                class="duo-card group rounded-2xl border-2 bg-card overflow-hidden transition-colors"
              >
                <summary class="flex flex-wrap items-center justify-between gap-3 p-4 cursor-pointer select-none hover:bg-muted/40 transition-colors list-none [&::-webkit-details-marker]:hidden">
                  <div class="flex items-center gap-3">
                    <span class="grid size-9 shrink-0 place-items-center rounded-xl border-2 bg-pastel-blue/60 border-brand-blue/30 text-brand-navy dark:bg-blue-500/15 dark:border-blue-500/30 dark:text-blue-300">
                      {#if group.icon === 'food'}
                        <IconToolsKitchen2 class="size-5" />
                      {:else if group.icon === 'drink'}
                        <IconCoffee class="size-5" />
                      {:else}
                        <IconUsers class="size-5" />
                      {/if}
                    </span>
                    <div>
                      <h3 class="font-display text-base font-semibold">
                        {group.title}
                      </h3>
                      {#if group.subtitle}
                        <p class="text-muted-foreground text-xs font-medium">
                          {group.subtitle}
                        </p>
                      {/if}
                    </div>
                  </div>
                  <div class="flex flex-wrap items-center gap-2">
                    <div class="flex flex-wrap items-center gap-1.5 text-xs font-medium tabular-nums">
                      <span class="rounded-lg border bg-muted/60 px-2 py-0.5">
                        {group.summary.orderCount} pesanan
                      </span>
                      {#if group.summary.foodCount > 0}
                        <span class="rounded-lg border border-orange-300 bg-orange-100/80 px-2 py-0.5 text-orange-950 dark:border-orange-900 dark:bg-orange-950/40 dark:text-orange-200">
                          {group.summary.foodCount} porsi
                        </span>
                      {/if}
                      {#if group.summary.drinkCount > 0}
                        <span class="rounded-lg border border-emerald-300 bg-pastel-green/70 px-2 py-0.5 text-emerald-950 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
                          {group.summary.drinkCount} cup
                        </span>
                      {/if}
                      <span class="rounded-lg border border-primary/30 bg-primary/10 px-2 py-0.5 text-primary">
                        {rupiah.format(group.summary.totalPrice)}
                      </span>
                      {#if group.summary.doneCount > 0}
                        <span class="rounded-lg bg-emerald-600 px-2 py-0.5 text-white">
                          {group.summary.doneCount} selesai
                        </span>
                      {/if}
                    </div>
                    <IconChevronDown
                      class="size-5 text-muted-foreground transition-transform duration-200 group-open:rotate-180"
                    />
                  </div>
                </summary>

                <div class="border-t-2 border-border p-4">
                  {#if group.orders.length === 0}
                    <p class="text-muted-foreground text-xs py-2 text-center">
                      Belum ada pesanan untuk {group.title}.
                    </p>
                  {:else if view === 'list'}
                    <ul class="grid gap-3 md:grid-cols-2">
                      {#each group.orders as order (order.id)}
                        {@render orderCard(order)}
                      {/each}
                    </ul>
                  {:else}
                    {@render ordersTable(group.orders)}
                  {/if}
                </div>
              </details>
            {/each}
          </div>
        {:else if view === 'list'}
          <ul class="grid gap-3 md:grid-cols-2">
            {#each sortedOrders as order (order.id)}
              {@render orderCard(order)}
            {/each}
          </ul>
        {:else}
          {@render ordersTable(sortedOrders)}
        {/if}
      {/if}
    </section>

    {#if canManage}
      <AlertDialog
        bind:open={
          () => !!pendingDelete,
          (open) => {
            if (!open) pendingDelete = null;
          }
        }
      >
        <AlertDialogContent>
          <AlertDialogTitle>Hapus pesanan?</AlertDialogTitle>
          <AlertDialogDescription>
            Pesanan {pendingDelete?.customer} akan dihapus permanen. Tindakan ini
            tidak dapat dibatalkan.
          </AlertDialogDescription>
          <AlertDialogFooter>
            <AlertDialogCancel>
              {#snippet child({ props })}
                <Button {...props} type="button" variant="outline" disabled={busy}>
                  Batal
                </Button>
              {/snippet}
            </AlertDialogCancel>
            <AlertDialogAction>
              {#snippet child({ props })}
                <Button
                  {...props}
                  type="button"
                  variant="destructive"
                  disabled={busy}
                  onclick={() => {
                    if (pendingDelete) {
                      void deleteOrder(pendingDelete.id);
                    }
                    pendingDelete = null;
                  }}
                >
                  <IconTrash /> Hapus
                </Button>
              {/snippet}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    {/if}
  </main>
{/if}
