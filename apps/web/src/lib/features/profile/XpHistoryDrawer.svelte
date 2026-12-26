<script lang="ts">
	import IconHistory from '@tabler/icons-svelte-runes/icons/history';
	import XpIcon from '#lib/components/shared/XpIcon.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import * as Sheet from '#lib/components/ui/sheet/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import { IsMobile } from '#lib/hooks/is-mobile.svelte.js';
	import { cn } from '#lib/utils/cn.js';
	import { formatWibShortDate, formatWibTime } from '#lib/utils/format.js';
	import type { XpLogItem } from './types.js';

	let {
		open = $bindable(false),
		xpLogs,
		loading = false,
		onLoadMore,
		hasMore = false,
	}: {
		open?: boolean;
		xpLogs: XpLogItem[];
		loading?: boolean;
		onLoadMore?: () => void;
		hasMore?: boolean;
	} = $props();

	const isMobile = new IsMobile();
</script>

{#snippet xpBody()}
	<div class="flex flex-col gap-4">
		{#if loading && xpLogs.length === 0}
			<div class="flex items-center justify-center py-10">
				<Spinner class="size-5 text-brand-ink" />
			</div>
		{:else if xpLogs.length === 0}
			<Empty.Root class="rounded-2xl border border-dashed border-border py-10">
				<Empty.Header>
					<Empty.Media variant="icon"><IconHistory /></Empty.Media>
					<Empty.Title>Belum ada riwayat XP</Empty.Title>
				</Empty.Header>
			</Empty.Root>
		{:else}
			<ul
				class="divide-y divide-dashed divide-border/70 rounded-2xl border border-border bg-card"
			>
				{#each xpLogs as log (log.id)}
					<li class="flex items-center gap-3 px-4 py-3">
						<XpIcon class="size-5 shrink-0" />
						<div class="min-w-0 flex-1 space-y-0.5">
							<p class="truncate text-sm font-medium text-foreground">
								{log.description?.trim() || log.sourceType}
							</p>
							<p class="text-xs text-muted-foreground tabular-nums">
								<span class="font-medium">{log.sourceType}</span>
								· {formatWibShortDate(log.createdAt)} ·
								{formatWibTime(log.createdAt)}
							</p>
						</div>
						<span
							class={cn(
								'shrink-0 text-sm font-semibold tabular-nums',
								log.amount >= 0 ? 'text-success-ink' : 'text-danger-ink',
							)}
						>
							{log.amount >= 0 ? `+${log.amount}` : log.amount} XP
						</span>
					</li>
				{/each}
			</ul>

			{#if hasMore && onLoadMore}
				<Button
					type="button"
					variant="outline"
					size="sm"
					class="w-full"
					disabled={loading}
					onclick={onLoadMore}
				>
					{#if loading}
						<Spinner data-icon="inline-start" />
					{/if}
					Muat lebih banyak
				</Button>
			{/if}
		{/if}
	</div>
{/snippet}

{#if isMobile.current}
	<Sheet.Root bind:open>
		<Sheet.Content
			side="bottom"
			class="max-h-[90dvh] overflow-y-auto rounded-t-2xl px-4 pt-4 pb-6"
		>
			<Sheet.Header class="pb-3">
				<Sheet.Title>Riwayat XP</Sheet.Title>
				<Sheet.Description>
					Catatan perolehan dan penyesuaian XP terbarumu.
				</Sheet.Description>
			</Sheet.Header>
			{@render xpBody()}
		</Sheet.Content>
	</Sheet.Root>
{:else}
	<Dialog.Root bind:open>
		<Dialog.Content
			class="max-h-[85dvh] overflow-y-auto sm:max-w-xl md:max-w-2xl"
		>
			<Dialog.Header>
				<Dialog.Title>Riwayat XP</Dialog.Title>
				<Dialog.Description>
					Catatan perolehan dan penyesuaian XP terbarumu.
				</Dialog.Description>
			</Dialog.Header>
			{@render xpBody()}
		</Dialog.Content>
	</Dialog.Root>
{/if}
