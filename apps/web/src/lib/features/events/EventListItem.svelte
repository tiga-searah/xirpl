<script lang="ts">
	import type { Treaty } from '@elysia/eden';
	import IconTrash from '@tabler/icons-svelte-runes/icons/trash';
	import type { api } from '#lib/api/client.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { formatWibShortDate, formatWibTime } from '#lib/utils/format.js';

	type EventItem = Treaty.Data<typeof api.events.get>['data'][number];
	type TargetModule = 'all' | 'journal' | 'checkin' | 'assignment';

	const MODULE_LABELS: Record<TargetModule, string> = {
		all: 'Semua Modul',
		journal: 'Jurnal',
		checkin: 'Absen',
		assignment: 'Tugas',
	};

	let {
		item,
		canDelete,
		onRequestDelete,
	}: {
		item: EventItem;
		canDelete: boolean;
		onRequestDelete: (event: EventItem) => void;
	} = $props();
</script>

<li
	class={item.isActive
		? 'flex flex-col gap-3 bg-success-soft/20 px-5 py-5 transition-colors hover:bg-success-soft/30 sm:flex-row sm:items-center sm:justify-between'
		: 'flex flex-col gap-3 px-5 py-5 transition-colors hover:bg-muted/35 sm:flex-row sm:items-center sm:justify-between'}
>
	<div class="min-w-0 flex-1 space-y-1">
		<div class="flex flex-wrap items-center gap-x-2.5 gap-y-1">
			<h2 class="font-display text-lg font-semibold text-foreground">
				{item.name}
			</h2>
			<span
				class="inline-flex items-center gap-1.5 text-xs font-medium {item.isActive
					? 'text-success-ink'
					: 'text-muted-foreground'}"
			>
				<span
					class="size-1.5 rounded-full {item.isActive
						? 'bg-success'
						: 'bg-muted-foreground/50'}"
					aria-hidden="true"
				></span>
				{item.isActive ? 'Aktif' : 'Selesai / Terjadwal'}
			</span>
		</div>
		{#if item.description}
			<p class="text-muted-foreground max-w-2xl text-sm">{item.description}</p>
		{/if}
		<p class="text-muted-foreground text-xs font-medium tabular-nums">
			{MODULE_LABELS[item.targetModule as TargetModule] ?? item.targetModule}
			· {formatWibShortDate(item.startsAt)}
			{formatWibTime(item.startsAt)} –
			{formatWibShortDate(item.endsAt)}
			{formatWibTime(item.endsAt)} WIB
		</p>
	</div>

	<div class="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
		<span class="font-display text-xl font-semibold text-xp-ink tabular-nums">
			{item.multiplier}x XP
		</span>
		{#if canDelete}
			<Button
				variant="ghost"
				size="icon-sm"
				aria-label="Hapus event"
				onclick={() => onRequestDelete(item)}
			>
				<IconTrash />
			</Button>
		{/if}
	</div>
</li>
