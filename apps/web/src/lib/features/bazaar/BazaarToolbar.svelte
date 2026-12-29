<script lang="ts">
	import IconArrowDown from '@tabler/icons-svelte-runes/icons/arrow-down';
	import IconArrowUp from '@tabler/icons-svelte-runes/icons/arrow-up';
	import IconArrowsSort from '@tabler/icons-svelte-runes/icons/arrows-sort';
	import IconBan from '@tabler/icons-svelte-runes/icons/ban';
	import IconBoxMultiple from '@tabler/icons-svelte-runes/icons/box-multiple';
	import IconLayoutList from '@tabler/icons-svelte-runes/icons/layout-list';
	import IconPlus from '@tabler/icons-svelte-runes/icons/plus';
	import IconSearch from '@tabler/icons-svelte-runes/icons/search';
	import IconTable from '@tabler/icons-svelte-runes/icons/table';
	import IconUsers from '@tabler/icons-svelte-runes/icons/users';
	import IconX from '@tabler/icons-svelte-runes/icons/x';
	import ActiveIndicator from '#lib/components/shared/ActiveIndicator.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import { cn } from '#lib/utils/cn.js';
	import {
		type GroupBy,
		SORT_LABELS,
		SORT_OPTIONS,
		type SortDir,
		type SortKey,
	} from './bazaar-utils.js';

	let {
		search = $bindable(''),
		sortKey = $bindable<SortKey>('createdAt'),
		sortDir = $bindable<SortDir>('desc'),
		groupBy = $bindable<GroupBy>('none'),
		viewMode = $bindable<'list' | 'table'>('list'),
		canCreate,
		onSearchInput,
		onSearchClear,
		onCreate,
	}: {
		search: string;
		sortKey: SortKey;
		sortDir: SortDir;
		groupBy: GroupBy;
		viewMode: 'list' | 'table';
		canCreate: boolean;
		onSearchInput: () => void;
		onSearchClear: () => void;
		onCreate: () => void;
	} = $props();

	let groupByRef = $state<HTMLElement | null>(null);
	let viewModeRef = $state<HTMLElement | null>(null);
</script>

<div
	role="toolbar"
	aria-label="Filter dan tampilan daftar pesanan"
	class="flex flex-wrap items-center gap-2"
>
	<div class="relative w-full sm:w-auto">
		<IconSearch
			class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
			aria-hidden="true"
		/>
		<Input
			type="search"
			bind:value={search}
			placeholder="Cari pembeli atau penjual"
			class="h-8 w-full rounded-full pl-9 pr-8 text-xs sm:w-48"
			oninput={onSearchInput}
		/>
		{#if search}
			<Button
				type="button"
				variant="ghost"
				size="icon-sm"
				onclick={onSearchClear}
				class="absolute top-1/2 right-1 size-6 -translate-y-1/2 rounded-full text-muted-foreground hover:text-foreground"
				aria-label="Hapus pencarian"
			>
				<IconX class="size-3.5" />
			</Button>
		{/if}
	</div>

	<div class="border-border bg-card flex rounded-full border p-0.5">
		<DropdownMenu.Root>
			<Tooltip.Root>
				<Tooltip.Trigger>
					{#snippet child({ props: tooltipProps })}
						<DropdownMenu.Trigger>
							{#snippet child({ props: menuProps })}
								<button
									{...tooltipProps}
									{...menuProps}
									type="button"
									aria-label="Urutkan pesanan"
									class="flex size-7 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
								>
									<IconArrowsSort class="size-4" stroke={1.75} />
								</button>
							{/snippet}
						</DropdownMenu.Trigger>
					{/snippet}
				</Tooltip.Trigger>
				<Tooltip.Content
					side="bottom"
					sideOffset={6}
					class="flex flex-col items-center gap-0.5 rounded-lg px-2.5 py-1 text-center font-medium shadow-md"
				>
					<span class="text-xs font-semibold">Urutkan</span>
					<span class="inline-flex items-center gap-1 text-xs opacity-90">
						<span>{SORT_LABELS[sortKey]}</span>
						{#if sortDir === 'asc'}
							<IconArrowUp class="size-3.5 shrink-0 text-primary" />
						{:else}
							<IconArrowDown class="size-3.5 shrink-0 text-primary" />
						{/if}
					</span>
				</Tooltip.Content>
			</Tooltip.Root>
			<DropdownMenu.Content align="end" class="w-56">
				<DropdownMenu.Label>Urutkan berdasarkan</DropdownMenu.Label>
				<DropdownMenu.RadioGroup
					bind:value={
						() => sortKey,
						(val) => {
		sortKey = val as SortKey;
	}
					}
				>
					{#each SORT_OPTIONS as opt (opt.key)}
						<DropdownMenu.RadioItem value={opt.key}>
							{opt.label}
						</DropdownMenu.RadioItem>
					{/each}
				</DropdownMenu.RadioGroup>
				<DropdownMenu.Separator />
				<DropdownMenu.Label>Arah urutan</DropdownMenu.Label>
				<DropdownMenu.RadioGroup
					bind:value={
						() => sortDir,
						(val) => {
		sortDir = val as SortDir;
	}
					}
				>
					<DropdownMenu.RadioItem value="asc">
						Menaik (A-Z, 0-9)
					</DropdownMenu.RadioItem>
					<DropdownMenu.RadioItem value="desc">
						Menurun (Z-A, 9-0)
					</DropdownMenu.RadioItem>
				</DropdownMenu.RadioGroup>
			</DropdownMenu.Content>
		</DropdownMenu.Root>
	</div>

	<div
		bind:this={groupByRef}
		class="border-border bg-card relative flex rounded-full border p-0.5"
	>
		<ActiveIndicator
			container={groupByRef}
			activeKey={groupBy}
			activeSelector='[aria-pressed="true"]'
			itemSelector="button"
			orientation="horizontal"
			class="rounded-full border-0 bg-primary shadow-none"
		/>
		<Tooltip.Root>
			<Tooltip.Trigger>
				{#snippet child({ props })}
					<button
						{...props}
						type="button"
						aria-pressed={groupBy === 'none'}
						aria-label="Tanpa grup"
						onclick={() => (groupBy = 'none')}
						class={cn(
							'relative z-10 flex size-7 items-center justify-center rounded-full transition-colors',
							groupBy === 'none'
								? 'text-primary-foreground'
								: 'text-muted-foreground hover:text-foreground',
						)}
					>
						<IconBan class="size-4" stroke={1.75} />
					</button>
				{/snippet}
			</Tooltip.Trigger>
			<Tooltip.Content
				side="bottom"
				sideOffset={6}
				class="flex flex-col items-center gap-0.5 rounded-lg px-2.5 py-1 text-center font-medium shadow-md"
			>
				<span class="text-xs font-semibold">Kelompokkan</span>
				<span class="text-xs opacity-80">Tidak ada</span>
			</Tooltip.Content>
		</Tooltip.Root>

		<Tooltip.Root>
			<Tooltip.Trigger>
				{#snippet child({ props })}
					<button
						{...props}
						type="button"
						aria-pressed={groupBy === 'sellers'}
						aria-label="Grup berdasarkan murid"
						onclick={() => (groupBy = 'sellers')}
						class={cn(
							'relative z-10 flex size-7 items-center justify-center rounded-full transition-colors',
							groupBy === 'sellers'
								? 'text-primary-foreground'
								: 'text-muted-foreground hover:text-foreground',
						)}
					>
						<IconUsers class="size-4" stroke={1.75} />
					</button>
				{/snippet}
			</Tooltip.Trigger>
			<Tooltip.Content
				side="bottom"
				sideOffset={6}
				class="flex flex-col items-center gap-0.5 rounded-lg px-2.5 py-1 text-center font-medium shadow-md"
			>
				<span class="text-xs font-semibold">Kelompokkan</span>
				<span class="text-xs opacity-80">Murid</span>
			</Tooltip.Content>
		</Tooltip.Root>

		<Tooltip.Root>
			<Tooltip.Trigger>
				{#snippet child({ props })}
					<button
						{...props}
						type="button"
						aria-pressed={groupBy === 'item'}
						aria-label="Grup berdasarkan item"
						onclick={() => (groupBy = 'item')}
						class={cn(
							'relative z-10 flex size-7 items-center justify-center rounded-full transition-colors',
							groupBy === 'item'
								? 'text-primary-foreground'
								: 'text-muted-foreground hover:text-foreground',
						)}
					>
						<IconBoxMultiple class="size-4" stroke={1.75} />
					</button>
				{/snippet}
			</Tooltip.Trigger>
			<Tooltip.Content
				side="bottom"
				sideOffset={6}
				class="flex flex-col items-center gap-0.5 rounded-lg px-2.5 py-1 text-center font-medium shadow-md"
			>
				<span class="text-xs font-semibold">Kelompokkan</span>
				<span class="text-xs opacity-80">Item</span>
			</Tooltip.Content>
		</Tooltip.Root>
	</div>

	{#if canCreate}
		<Button size="sm" class="hidden md:inline-flex" onclick={onCreate}>
			<IconPlus data-icon="inline-start" stroke={1.75} />
			Tambah
		</Button>
	{/if}

	<div
		bind:this={viewModeRef}
		class="border-border bg-card relative flex rounded-full border p-0.5"
	>
		<ActiveIndicator
			container={viewModeRef}
			activeKey={viewMode}
			activeSelector='[aria-pressed="true"]'
			itemSelector="button"
			orientation="horizontal"
			class="rounded-full border-0 bg-primary shadow-none"
		/>
		<Tooltip.Root>
			<Tooltip.Trigger>
				{#snippet child({ props })}
					<button
						{...props}
						type="button"
						aria-pressed={viewMode === 'list'}
						aria-label="Tampilan grid"
						onclick={() => (viewMode = 'list')}
						class={cn(
							'relative z-10 flex size-7 items-center justify-center rounded-full transition-colors',
							viewMode === 'list'
								? 'text-primary-foreground'
								: 'text-muted-foreground hover:text-foreground',
						)}
					>
						<IconLayoutList class="size-4" stroke={1.75} />
					</button>
				{/snippet}
			</Tooltip.Trigger>
			<Tooltip.Content
				side="bottom"
				sideOffset={6}
				class="flex flex-col items-center gap-0.5 rounded-lg px-2.5 py-1 text-center font-medium shadow-md"
			>
				<span class="text-xs font-semibold">Tampilkan</span>
				<span class="text-xs opacity-80">Grid</span>
			</Tooltip.Content>
		</Tooltip.Root>

		<Tooltip.Root>
			<Tooltip.Trigger>
				{#snippet child({ props })}
					<button
						{...props}
						type="button"
						aria-pressed={viewMode === 'table'}
						aria-label="Tampilan tabel"
						onclick={() => (viewMode = 'table')}
						class={cn(
							'relative z-10 flex size-7 items-center justify-center rounded-full transition-colors',
							viewMode === 'table'
								? 'text-primary-foreground'
								: 'text-muted-foreground hover:text-foreground',
						)}
					>
						<IconTable class="size-4" stroke={1.75} />
					</button>
				{/snippet}
			</Tooltip.Trigger>
			<Tooltip.Content
				side="bottom"
				sideOffset={6}
				class="flex flex-col items-center gap-0.5 rounded-lg px-2.5 py-1 text-center font-medium shadow-md"
			>
				<span class="text-xs font-semibold">Tampilkan</span>
				<span class="text-xs opacity-80">Tabel</span>
			</Tooltip.Content>
		</Tooltip.Root>
	</div>
</div>
