<script lang="ts">
	import IconBell from '@tabler/icons-svelte-runes/icons/bell';
	import IconBellFilled from '@tabler/icons-svelte-runes/icons/bell-filled';
	import IconChecks from '@tabler/icons-svelte-runes/icons/checks';
	import { mergeProps } from 'bits-ui';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import * as Popover from '#lib/components/ui/popover/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import { getNotificationsContext } from '#lib/stores/notifications.svelte.js';
	import { cn } from '#lib/utils/cn.js';
	import { formatWibShortDate } from '#lib/utils/format.js';

	const notifications = getNotificationsContext();
	let open = $state(false);
</script>

<Popover.Root
	bind:open
	onOpenChange={(nextOpen) => {
		if (nextOpen) {
			void notifications.refresh();
		}
	}}
>
	<Tooltip.Root>
		<Tooltip.Trigger>
			{#snippet child({ props: tooltipProps })}
				<Popover.Trigger>
					{#snippet child({ props: popoverProps })}
						<Button
							{...mergeProps(tooltipProps, popoverProps)}
							variant="outline"
							size="icon-sm"
							class="relative size-9"
							aria-label="Notifikasi"
						>
							{#if open}
								<IconBellFilled />
							{:else}
								<IconBell stroke={2} />
							{/if}
							{#if notifications.unreadCount > 0}
								<span
									class="animate-spring-pop bg-danger text-danger-fg font-display tabular-nums absolute -top-1.5 -right-1.5 flex min-w-4.5 items-center justify-center rounded-full px-1 text-[10px] font-bold"
								>
									{notifications.unreadCount > 99
										? '99+'
										: notifications.unreadCount}
								</span>
							{/if}
						</Button>
					{/snippet}
				</Popover.Trigger>
			{/snippet}
		</Tooltip.Trigger>
		<Tooltip.Content>Notifikasi</Tooltip.Content>
	</Tooltip.Root>
	<Popover.Content
		align="end"
		portalProps={{ disabled: true }}
		class="w-80 p-0"
	>
		<div
			class="border-border flex items-center justify-between border-b px-3.5 py-2.5"
		>
			<p class="font-display text-sm font-semibold">Kotak Masuk</p>
			{#if notifications.unreadCount > 0}
				<Button
					variant="ghost"
					size="xs"
					onclick={() => void notifications.markAllRead()}
				>
					<IconChecks data-icon="inline-start" stroke={2} />
					Tandai semua
				</Button>
			{/if}
		</div>

		<div class="max-h-72 overflow-y-auto p-1.5">
			{#if notifications.loading && notifications.items.length === 0}
				<div
					class="flex items-center justify-center gap-2 py-8 text-xs text-muted-foreground"
				>
					<Spinner />
					Memuat notifikasi...
				</div>
			{:else if notifications.items.length === 0}
				<Empty.Root class="p-6">
					<Empty.Header>
						<Empty.Media variant="icon">
							<IconBell stroke={2} />
						</Empty.Media>
						<Empty.Title class="text-sm">Belum ada notifikasi</Empty.Title>
						<Empty.Description class="text-xs">
							Semua sudah dibaca.
						</Empty.Description>
					</Empty.Header>
				</Empty.Root>
			{:else}
				{#each notifications.items as item (item.id)}
					<button
						type="button"
						class={cn(
							'hover:bg-muted flex w-full flex-col gap-0.5 rounded-xl px-3 py-2 text-left transition-colors',
							!item.readAt && 'bg-brand-soft/60',
						)}
						onclick={() => {
							if (!item.readAt) {
								void notifications.markRead(item.id);
							}
						}}
					>
						<div class="flex items-center justify-between gap-2">
							<span class="truncate text-xs font-semibold text-foreground">
								{item.title}
							</span>
							<span
								class="text-muted-foreground shrink-0 text-[11px] tabular-nums"
							>
								{formatWibShortDate(item.createdAt)}
							</span>
						</div>
						<p class="text-muted-foreground line-clamp-2 text-xs">
							{item.body}
						</p>
					</button>
				{/each}
			{/if}
		</div>

		<div class="border-border border-t p-1.5">
			<Button
				href="/notifications"
				variant="ghost"
				size="sm"
				class="w-full justify-center"
				onclick={() => (open = false)}
			>
				Lihat semua notifikasi
			</Button>
		</div>
	</Popover.Content>
</Popover.Root>
