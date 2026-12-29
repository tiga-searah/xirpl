<script lang="ts">
	import IconAlarm from '@tabler/icons-svelte-runes/icons/alarm';
	import IconAward from '@tabler/icons-svelte-runes/icons/award';
	import IconClock from '@tabler/icons-svelte-runes/icons/clock';
	import IconNotebook from '@tabler/icons-svelte-runes/icons/notebook';
	import IconSpeakerphone from '@tabler/icons-svelte-runes/icons/speakerphone';
	import type { NotificationItem } from '#lib/api/types.js';
	import { cn } from '#lib/utils/cn.js';
	import { formatWibShortDate, formatWibTime } from '#lib/utils/format.js';

	type NotificationType = NotificationItem['type'];

	const TYPE_META: Record<
		NotificationType,
		{ label: string; iconClass: string; href: string }
	> = {
		announcement: {
			label: 'Pengumuman',
			iconClass: 'bg-brand-soft text-brand-ink',
			href: '/announcements',
		},
		announcement_reminder: {
			label: 'Pengingat Pengumuman',
			iconClass: 'bg-warning-soft text-warning-ink',
			href: '/announcements',
		},
		checkin_reminder: {
			label: 'Pengingat Absen',
			iconClass: 'bg-success-soft text-success-ink',
			href: '/',
		},
		journal_reminder: {
			label: 'Pengingat Jurnal',
			iconClass: 'bg-brand-soft text-brand-ink',
			href: '/journals/habit',
		},
		badge_awarded: {
			label: 'Lencana Baru',
			iconClass: 'bg-warning-soft text-warning-ink',
			href: '/u/me',
		},
	};

	let {
		item,
		onMarkRead,
	}: {
		item: NotificationItem;
		onMarkRead: (item: NotificationItem) => void;
	} = $props();

	let meta = $derived(TYPE_META[item.type]);
	let isUnread = $derived(!item.readAt);
</script>

<li
	class={cn(
		'-mx-2 rounded-lg transition-colors',
		isUnread ? 'bg-brand-soft/40' : 'hover:bg-muted/30',
	)}
>
	<div class="flex items-start gap-3.5 px-2 py-4 sm:gap-4 sm:px-3">
		<div
			class={cn(
				'mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl',
				meta.iconClass,
			)}
		>
			{#if item.type === 'announcement'}
				<IconSpeakerphone class="size-4.5" stroke={2} />
			{:else if item.type === 'announcement_reminder'}
				<IconAlarm class="size-4.5" stroke={2} />
			{:else if item.type === 'checkin_reminder'}
				<IconClock class="size-4.5" stroke={2} />
			{:else if item.type === 'journal_reminder'}
				<IconNotebook class="size-4.5" stroke={2} />
			{:else}
				<IconAward class="size-4.5" stroke={2} />
			{/if}
		</div>

		<div class="min-w-0 flex-1">
			<div class="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
				<div class="flex min-w-0 items-center gap-2">
					{#if isUnread}
						<span
							class="bg-brand size-2 shrink-0 rounded-full"
							aria-hidden="true"
						></span>
						<span class="sr-only">Belum dibaca</span>
					{/if}
					<p
						class={cn(
							'truncate text-sm text-foreground',
							isUnread ? 'font-bold' : 'font-semibold',
						)}
					>
						{item.title}
					</p>
				</div>
				<span class="text-muted-foreground shrink-0 text-xs tabular-nums">
					{formatWibShortDate(item.createdAt)} ·
					{formatWibTime(item.createdAt)}
				</span>
			</div>

			<p class="text-muted-foreground mt-1 text-sm leading-relaxed">
				{item.body}
			</p>

			<div class="mt-2.5 flex flex-wrap items-center gap-3">
				<span class="text-muted-foreground text-xs font-medium">
					{meta.label}
				</span>
				<a
					href={meta.href}
					class="text-brand-ink text-xs font-semibold hover:underline"
					onclick={() => onMarkRead(item)}
				>
					Buka halaman
				</a>
				{#if isUnread}
					<button
						type="button"
						class="text-muted-foreground hover:text-foreground cursor-pointer text-xs font-medium transition-colors"
						onclick={() => onMarkRead(item)}
					>
						Tandai dibaca
					</button>
				{/if}
			</div>
		</div>
	</div>
</li>
