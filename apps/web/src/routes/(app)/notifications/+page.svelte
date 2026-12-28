<script lang="ts">
	import IconAlarm from '@tabler/icons-svelte-runes/icons/alarm';
	import IconAward from '@tabler/icons-svelte-runes/icons/award';
	import IconBell from '@tabler/icons-svelte-runes/icons/bell';
	import IconChecks from '@tabler/icons-svelte-runes/icons/checks';
	import IconChevronLeft from '@tabler/icons-svelte-runes/icons/chevron-left';
	import IconChevronRight from '@tabler/icons-svelte-runes/icons/chevron-right';
	import IconClock from '@tabler/icons-svelte-runes/icons/clock';
	import IconNotebook from '@tabler/icons-svelte-runes/icons/notebook';
	import IconSpeakerphone from '@tabler/icons-svelte-runes/icons/speakerphone';
	import { onMount } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import type { NotificationItem } from '#lib/api/types.js';
	import PageHero from '#lib/components/shared/PageHero.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import * as Tabs from '#lib/components/ui/tabs/index.js';
	import { getNotificationsContext } from '#lib/stores/notifications.svelte.js';
	import { cn } from '#lib/utils/cn.js';
	import { formatWibShortDate, formatWibTime } from '#lib/utils/format.js';

	type NotificationType = NotificationItem['type'];
	type FilterMode = 'all' | 'unread';

	const PAGE_LIMIT = 20;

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

	const notifications = getNotificationsContext();

	let items = $state.raw<NotificationItem[]>([]);
	let unreadCount = $state(0);
	let filter = $state<FilterMode>('all');
	let page = $state(1);
	let totalPages = $state(1);
	let loading = $state(true);
	let markingAll = $state(false);
	let error = $state<string | null>(null);

	async function load(targetPage = page) {
		loading = true;
		error = null;
		try {
			const response = await api.notifications.get({
				query: {
					page: targetPage,
					limit: PAGE_LIMIT,
					unreadOnly: filter === 'unread' ? true : undefined,
				},
			});
			const envelope = unwrapApi(response);
			items = envelope.data.items;
			unreadCount = envelope.data.unreadCount;
			notifications.unreadCount = envelope.data.unreadCount;
			page = envelope.meta?.page ?? targetPage;
			totalPages = Math.max(1, envelope.meta?.totalPages ?? 1);
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) return;
			error =
				err instanceof ApiError ? err.message : 'Notifikasi belum bisa dimuat.';
		} finally {
			loading = false;
		}
	}

	async function handleMarkRead(item: NotificationItem) {
		if (item.readAt) return;
		const now = new Date();
		items = items.map((entry) =>
			entry.id === item.id ? { ...entry, readAt: now } : entry,
		);
		unreadCount = Math.max(0, unreadCount - 1);
		notifications.unreadCount = unreadCount;
		try {
			await api.notifications({ id: item.id }).read.patch();
			notifications.items = notifications.items.map((entry) =>
				entry.id === item.id ? { ...entry, readAt: now } : entry,
			);
			if (filter === 'unread') {
				items = items.filter((entry) => entry.id !== item.id);
			}
		} catch (err) {
			toast.error(
				err instanceof ApiError
					? err.message
					: 'Gagal menandai notifikasi sebagai dibaca.',
			);
			void load(page);
		}
	}

	async function handleMarkAllRead() {
		if (unreadCount === 0 || markingAll) return;
		markingAll = true;
		try {
			await notifications.markAllRead();
			const now = new Date();
			unreadCount = 0;
			if (filter === 'unread') {
				items = [];
				page = 1;
				totalPages = 1;
			} else {
				items = items.map((entry) => ({
					...entry,
					readAt: entry.readAt ?? now,
				}));
			}
			toast.success('Semua notifikasi ditandai sudah dibaca.');
		} catch (err) {
			toast.error(
				err instanceof ApiError
					? err.message
					: 'Gagal menandai semua notifikasi.',
			);
		} finally {
			markingAll = false;
		}
	}

	function setFilter(next: string) {
		if (next !== 'all' && next !== 'unread') return;
		if (next === filter) return;
		filter = next;
		page = 1;
		void load(1);
	}

	onMount(() => {
		void load(1);
	});
</script>

<svelte:head>
	<title>Kotak Masuk | XI RPL</title>
</svelte:head>

<div class="flex flex-col gap-6">
	<PageHero
		pill="Inbox"
		title="Kotak Masuk"
		desc="Pengumuman, pengingat absen & jurnal, serta lencana yang kamu raih."
	>
		{#snippet actions()}
			{#if unreadCount > 0}
				<Button
					variant="outline"
					size="icon"
					disabled={markingAll}
					aria-label="Tandai semua dibaca"
					title="Tandai semua dibaca"
					onclick={() => void handleMarkAllRead()}
				>
					{#if markingAll}
						<Spinner />
					{:else}
						<IconChecks stroke={2} />
					{/if}
				</Button>
			{/if}
		{/snippet}
		{#if unreadCount > 0}
			<Button
				variant="outline"
				class="hidden sm:inline-flex"
				disabled={markingAll}
				onclick={() => void handleMarkAllRead()}
			>
				{#if markingAll}
					<Spinner data-icon="inline-start" />
				{:else}
					<IconChecks data-icon="inline-start" stroke={2} />
				{/if}
				Tandai semua dibaca
			</Button>
		{/if}
	</PageHero>

	<div class="flex flex-wrap items-center justify-between gap-3">
		<Tabs.Root
			value={filter}
			onValueChange={(value) => {
				if (value === 'all' || value === 'unread') setFilter(value);
			}}
		>
			<Tabs.List>
				<Tabs.Trigger value="all">Semua</Tabs.Trigger>
				<Tabs.Trigger value="unread">
					Belum dibaca
					{#if unreadCount > 0}
						<span
							class="bg-danger text-danger-fg font-display ml-1 inline-flex min-w-4.5 items-center justify-center rounded-full px-1 text-[10px] font-bold tabular-nums"
						>
							{unreadCount > 99 ? '99+' : unreadCount}
						</span>
					{/if}
				</Tabs.Trigger>
			</Tabs.List>
		</Tabs.Root>

		<p class="text-muted-foreground text-xs font-medium tabular-nums">
			{#if unreadCount > 0}
				{unreadCount} belum dibaca
			{:else}
				Semua sudah dibaca
			{/if}
		</p>
	</div>

	{#if error}
		<Alert.Root variant="destructive">
			<Alert.Description
				class="flex flex-wrap items-center justify-between gap-2"
			>
				<span>{error}</span>
				<Button variant="outline" size="sm" onclick={() => void load(page)}>
					Coba lagi
				</Button>
			</Alert.Description>
		</Alert.Root>
	{:else if loading && items.length === 0}
		<div class="flex flex-col gap-3">
			{#each [1, 2, 3, 4] as row (row)}
				<Skeleton class="h-20 w-full rounded-2xl" />
			{/each}
		</div>
	{:else if items.length === 0}
		<Empty.Root class="border-y border-dashed border-border py-14">
			<Empty.Header>
				<Empty.Media variant="icon">
					<IconBell stroke={2} />
				</Empty.Media>
				<Empty.Title>
					{filter === 'unread'
						? 'Tidak ada notifikasi belum dibaca'
						: 'Belum ada notifikasi'}
				</Empty.Title>
				<Empty.Description>
					{filter === 'unread'
						? 'Semua pesan di kotak masukmu sudah dibaca.'
						: 'Pengumuman, pengingat, dan lencana baru akan muncul di sini.'}
				</Empty.Description>
			</Empty.Header>
			{#if filter === 'unread'}
				<Empty.Content>
					<Button variant="outline" size="sm" onclick={() => setFilter('all')}>
						Lihat semua notifikasi
					</Button>
				</Empty.Content>
			{/if}
		</Empty.Root>
	{:else}
		<ul class="divide-border/70 border-border divide-y border-y">
			{#each items as item (item.id)}
				{const meta = $derived(TYPE_META[item.type])}
				{const isUnread = $derived(!item.readAt)}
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
							<div
								class="flex flex-wrap items-center justify-between gap-x-3 gap-y-1"
							>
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
								<span
									class="text-muted-foreground shrink-0 text-xs tabular-nums"
								>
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
									onclick={() => void handleMarkRead(item)}
								>
									Buka halaman
								</a>
								{#if isUnread}
									<button
										type="button"
										class="text-muted-foreground hover:text-foreground cursor-pointer text-xs font-medium transition-colors"
										onclick={() => void handleMarkRead(item)}
									>
										Tandai dibaca
									</button>
								{/if}
							</div>
						</div>
					</div>
				</li>
			{/each}
		</ul>

		{#if totalPages > 1}
			<div class="flex items-center justify-between gap-3">
				<Button
					variant="outline"
					size="sm"
					disabled={loading || page <= 1}
					onclick={() => void load(page - 1)}
				>
					<IconChevronLeft data-icon="inline-start" class="size-4" />
					Sebelumnya
				</Button>
				<span class="text-muted-foreground text-xs font-medium tabular-nums">
					Halaman {page} dari {totalPages}
				</span>
				<Button
					variant="outline"
					size="sm"
					disabled={loading || page >= totalPages}
					onclick={() => void load(page + 1)}
				>
					Berikutnya
					<IconChevronRight data-icon="inline-end" class="size-4" />
				</Button>
			</div>
		{/if}
	{/if}
</div>
