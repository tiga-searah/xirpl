<script lang="ts">
	import IconAward from '@tabler/icons-svelte-runes/icons/award';
	import IconBell from '@tabler/icons-svelte-runes/icons/bell';
	import IconBolt from '@tabler/icons-svelte-runes/icons/bolt';
	import IconCalendarEvent from '@tabler/icons-svelte-runes/icons/calendar-event';
	import IconChecklist from '@tabler/icons-svelte-runes/icons/checklist';
	import IconPhoto from '@tabler/icons-svelte-runes/icons/photo';
	import IconTarget from '@tabler/icons-svelte-runes/icons/target';
	import IconTrophy from '@tabler/icons-svelte-runes/icons/trophy';
	import {
		ACHIEVEMENTS_META,
		BADGES_META,
		QUESTS_META,
	} from '@xirpl/shared/gamification';
	import { api } from '#lib/api/client.js';
	import { unwrapApi } from '#lib/api/envelope.js';
	import UserAvatar from '#lib/components/shared/UserAvatar.svelte';
	import * as Command from '#lib/components/ui/command/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { getUiContext } from '#lib/stores/ui.svelte.js';
	import { debounce } from '#lib/utils/debounce.js';
	import { goto } from '$app/navigation';
	import { getVisibleNavGroups, QUICK_LINKS } from './nav-config.js';

	interface SearchableItem {
		id: string;
		title: string;
		subtitle?: string;
		href: string;
		haystack: string;
	}

	interface SearchableUser {
		id: string;
		username: string;
		displayName: string;
		avatarUrl: string | null;
		role: string;
		nis: string | null;
	}

	const MAX_PER_GROUP = 5;
	const USER_SEARCH_DEBOUNCE_MS = 300;

	const GAMIFICATION_ITEMS: SearchableItem[] = [
		...QUESTS_META.map((q) => ({
			id: `quest:${q.slug}`,
			title: q.name,
			subtitle: 'Misi',
			href: '/quests',
			haystack: `${q.name} ${q.description} ${q.slug} misi quest`.toLowerCase(),
		})),
		...ACHIEVEMENTS_META.map((a) => ({
			id: `achievement:${a.slug}`,
			title: a.name,
			subtitle: 'Pencapaian',
			href: '/quests',
			haystack:
				`${a.name} ${a.description} ${a.slug} pencapaian achievement`.toLowerCase(),
		})),
		...BADGES_META.map((b) => ({
			id: `badge:${b.slug}`,
			title: b.name,
			subtitle: 'Lencana',
			href: '/quests',
			haystack:
				`${b.name} ${b.description} ${b.slug} lencana badge`.toLowerCase(),
		})),
	];

	const auth = getAuthContext();
	const ui = getUiContext();

	let query = $state('');
	let catalogLoaded = $state(false);
	let catalogLoading = $state(false);
	let usersLoading = $state(false);

	let albums = $state<SearchableItem[]>([]);
	let announcements = $state<SearchableItem[]>([]);
	let assignments = $state<SearchableItem[]>([]);
	let activities = $state<SearchableItem[]>([]);
	let events = $state<SearchableItem[]>([]);
	let users = $state<SearchableUser[]>([]);

	let userSearchSeq = 0;

	let trimmedQuery = $derived(query.trim());
	let normalizedQuery = $derived(trimmedQuery.toLowerCase());
	let hasQuery = $derived(normalizedQuery.length > 0);

	let groups = $derived(
		getVisibleNavGroups(auth.user?.role, auth.user?.effectivePermissions),
	);

	let filteredNavGroups = $derived.by(() => {
		if (!hasQuery) return groups;
		return groups
			.map((group) => ({
				...group,
				items: group.items.filter((item) =>
					`${group.label ?? ''} ${item.label}`
						.toLowerCase()
						.includes(normalizedQuery),
				),
			}))
			.filter((group) => group.items.length > 0);
	});

	let filteredQuickLinks = $derived(
		hasQuery
			? QUICK_LINKS.filter((item) =>
					`akun ${item.label}`.toLowerCase().includes(normalizedQuery),
				)
			: QUICK_LINKS,
	);

	function matchItems(items: SearchableItem[]): SearchableItem[] {
		if (!hasQuery) return [];
		return items
			.filter((item) => item.haystack.includes(normalizedQuery))
			.slice(0, MAX_PER_GROUP);
	}

	let matchedAssignments = $derived(matchItems(assignments));
	let matchedAnnouncements = $derived(matchItems(announcements));
	let matchedAlbums = $derived(matchItems(albums));
	let matchedEvents = $derived(matchItems(events));
	let matchedActivities = $derived(matchItems(activities));
	let matchedGamification = $derived(matchItems(GAMIFICATION_ITEMS));

	let hasAnyResult = $derived(
		filteredNavGroups.length > 0 ||
			filteredQuickLinks.length > 0 ||
			users.length > 0 ||
			matchedAssignments.length > 0 ||
			matchedAnnouncements.length > 0 ||
			matchedAlbums.length > 0 ||
			matchedEvents.length > 0 ||
			matchedActivities.length > 0 ||
			matchedGamification.length > 0,
	);

	async function loadSearchCatalog() {
		if (catalogLoaded || catalogLoading || !auth.user) return;
		catalogLoading = true;
		try {
			const [
				albumsRes,
				announcementsRes,
				assignmentsRes,
				activitiesRes,
				eventsRes,
			] = await Promise.allSettled([
				api.albums.get(),
				api.announcements.get(),
				api.assignments.get(),
				api.activities.get(),
				api.events.get(),
			]);

			if (albumsRes.status === 'fulfilled') {
				try {
					const list = unwrapApi(albumsRes.value).data;
					albums = list.map((a) => ({
						id: a.id,
						title: a.title,
						subtitle: a.description ?? undefined,
						href: `/albums/${a.id}`,
						haystack: `${a.title} ${a.description ?? ''}`.toLowerCase(),
					}));
				} catch {
					albums = [];
				}
			}

			if (announcementsRes.status === 'fulfilled') {
				try {
					const list = unwrapApi(announcementsRes.value).data;
					announcements = list.map((a) => ({
						id: a.id,
						title: a.title,
						subtitle: a.content,
						href: '/announcements',
						haystack: `${a.title} ${a.content}`.toLowerCase(),
					}));
				} catch {
					announcements = [];
				}
			}

			if (assignmentsRes.status === 'fulfilled') {
				try {
					const list = unwrapApi(assignmentsRes.value).data.items;
					assignments = list.map((a) => ({
						id: a.id,
						title: a.title,
						subtitle:
							a.source === 'classroom' ? 'Google Classroom' : 'Internal',
						href: `/assignments/${a.id}`,
						haystack: `${a.title} ${a.description ?? ''}`.toLowerCase(),
					}));
				} catch {
					assignments = [];
				}
			}

			if (activitiesRes.status === 'fulfilled') {
				try {
					const list = unwrapApi(activitiesRes.value).data;
					activities = list.map((a) => ({
						id: a.id,
						title: a.name,
						subtitle: a.status === 'active' ? 'Aktif' : 'Arsip',
						href: /baza?ar/i.test(a.slug)
							? '/activities/bazaar'
							: '/activities',
						haystack: `${a.name} ${a.slug}`.toLowerCase(),
					}));
				} catch {
					activities = [];
				}
			}

			if (eventsRes.status === 'fulfilled') {
				try {
					const list = unwrapApi(eventsRes.value).data;
					events = list.map((e) => ({
						id: e.id,
						title: e.name,
						subtitle: e.description ?? undefined,
						href: '/events',
						haystack: `${e.name} ${e.description ?? ''}`.toLowerCase(),
					}));
				} catch {
					events = [];
				}
			}

			catalogLoaded = true;
		} finally {
			catalogLoading = false;
		}
	}

	$effect(() => {
		if (ui.commandOpen) {
			void loadSearchCatalog();
		} else {
			query = '';
			users = [];
			usersLoading = false;
		}
	});

	const debouncedSearchUsers = debounce(async (term: string, seq: number) => {
		try {
			const res = await api.users.get({
				query: { search: term, limit: MAX_PER_GROUP },
			});
			if (seq !== userSearchSeq) return;
			users = unwrapApi(res).data.map((u) => ({
				id: u.id,
				username: u.username,
				displayName: u.displayName,
				avatarUrl: u.avatarUrl,
				role: u.role,
				nis: u.nis,
			}));
		} catch {
			if (seq === userSearchSeq) users = [];
		} finally {
			if (seq === userSearchSeq) usersLoading = false;
		}
	}, USER_SEARCH_DEBOUNCE_MS);

	$effect(() => {
		if (!ui.commandOpen || !auth.user) {
			debouncedSearchUsers.cancel();
			return;
		}
		const term = trimmedQuery;
		if (term.length < 2) {
			userSearchSeq += 1;
			debouncedSearchUsers.cancel();
			users = [];
			usersLoading = false;
			return;
		}

		const seq = ++userSearchSeq;
		usersLoading = true;
		debouncedSearchUsers(term, seq);

		return () => debouncedSearchUsers.cancel();
	});

	function handleKeydown(event: KeyboardEvent) {
		if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
			event.preventDefault();
			ui.commandOpen = !ui.commandOpen;
		}
	}

	async function jump(href: string) {
		ui.commandOpen = false;
		query = '';
		await goto(href);
	}
</script>

<svelte:window onkeydown={handleKeydown} />

<Command.Dialog bind:open={ui.commandOpen} shouldFilter={false}>
	<Command.Input
		bind:value={query}
		placeholder="Cari halaman, anggota, tugas, album, pengumuman..."
	/>
	<Command.List>
		{#if !hasAnyResult && !usersLoading && !catalogLoading}
			<Command.Empty>
				{hasQuery
					? `Tidak ada hasil untuk "${trimmedQuery}".`
					: 'Halaman tidak ditemukan.'}
			</Command.Empty>
		{/if}

		{#if hasQuery && (users.length > 0 || usersLoading)}
			<Command.Group heading="Anggota">
				{#if usersLoading && users.length === 0}
					<div
						class="text-muted-foreground flex items-center gap-2 px-3 py-2 text-xs"
					>
						<Spinner class="size-3.5" />
						<span>Mencari anggota...</span>
					</div>
				{:else}
					{#each users as user (user.id)}
						<Command.Item
							value={`user:${user.id}`}
							onSelect={() => void jump(`/u/${user.username}`)}
						>
							<UserAvatar
								name={user.displayName}
								src={user.avatarUrl}
								size="sm"
							/>
							<div class="flex min-w-0 flex-1 flex-col">
								<span class="truncate">{user.displayName}</span>
								<span class="text-muted-foreground truncate text-xs">
									@{user.username}{user.nis ? ` · ${user.nis}` : ''}
								</span>
							</div>
						</Command.Item>
					{/each}
				{/if}
			</Command.Group>
		{/if}

		{#if matchedAssignments.length > 0}
			<Command.Group heading="Tugas">
				{#each matchedAssignments as item (item.id)}
					<Command.Item
						value={`assignment:${item.id}`}
						onSelect={() => void jump(item.href)}
					>
						<IconChecklist stroke={2} />
						<div class="flex min-w-0 flex-1 flex-col">
							<span class="truncate">{item.title}</span>
							{#if item.subtitle}
								<span class="text-muted-foreground truncate text-xs">
									{item.subtitle}
								</span>
							{/if}
						</div>
					</Command.Item>
				{/each}
			</Command.Group>
		{/if}

		{#if matchedAnnouncements.length > 0}
			<Command.Group heading="Pengumuman">
				{#each matchedAnnouncements as item (item.id)}
					<Command.Item
						value={`announcement:${item.id}`}
						onSelect={() => void jump(item.href)}
					>
						<IconBell stroke={2} />
						<div class="flex min-w-0 flex-1 flex-col">
							<span class="truncate">{item.title}</span>
							{#if item.subtitle}
								<span class="text-muted-foreground truncate text-xs">
									{item.subtitle}
								</span>
							{/if}
						</div>
					</Command.Item>
				{/each}
			</Command.Group>
		{/if}

		{#if matchedAlbums.length > 0}
			<Command.Group heading="Album">
				{#each matchedAlbums as item (item.id)}
					<Command.Item
						value={`album:${item.id}`}
						onSelect={() => void jump(item.href)}
					>
						<IconPhoto stroke={2} />
						<div class="flex min-w-0 flex-1 flex-col">
							<span class="truncate">{item.title}</span>
							{#if item.subtitle}
								<span class="text-muted-foreground truncate text-xs">
									{item.subtitle}
								</span>
							{/if}
						</div>
					</Command.Item>
				{/each}
			</Command.Group>
		{/if}

		{#if matchedEvents.length > 0}
			<Command.Group heading="Event">
				{#each matchedEvents as item (item.id)}
					<Command.Item
						value={`event:${item.id}`}
						onSelect={() => void jump(item.href)}
					>
						<IconCalendarEvent stroke={2} />
						<div class="flex min-w-0 flex-1 flex-col">
							<span class="truncate">{item.title}</span>
							{#if item.subtitle}
								<span class="text-muted-foreground truncate text-xs">
									{item.subtitle}
								</span>
							{/if}
						</div>
					</Command.Item>
				{/each}
			</Command.Group>
		{/if}

		{#if matchedActivities.length > 0}
			<Command.Group heading="Aktivitas">
				{#each matchedActivities as item (item.id)}
					<Command.Item
						value={`activity:${item.id}`}
						onSelect={() => void jump(item.href)}
					>
						<IconBolt stroke={2} />
						<div class="flex min-w-0 flex-1 flex-col">
							<span class="truncate">{item.title}</span>
							{#if item.subtitle}
								<span class="text-muted-foreground truncate text-xs">
									{item.subtitle}
								</span>
							{/if}
						</div>
					</Command.Item>
				{/each}
			</Command.Group>
		{/if}

		{#if matchedGamification.length > 0}
			<Command.Group heading="Misi & Lencana">
				{#each matchedGamification as item (item.id)}
					<Command.Item value={item.id} onSelect={() => void jump(item.href)}>
						{#if item.id.startsWith('quest:')}
							<IconTarget stroke={2} />
						{:else if item.id.startsWith('achievement:')}
							<IconTrophy stroke={2} />
						{:else}
							<IconAward stroke={2} />
						{/if}
						<div class="flex min-w-0 flex-1 flex-col">
							<span class="truncate">{item.title}</span>
							{#if item.subtitle}
								<span class="text-muted-foreground truncate text-xs">
									{item.subtitle}
								</span>
							{/if}
						</div>
					</Command.Item>
				{/each}
			</Command.Group>
		{/if}

		{#each filteredNavGroups as group (group.id)}
			<Command.Group heading={group.label}>
				{#each group.items as item (item.href)}
					<Command.Item
						value={`${group.label ?? ''} ${item.label}`}
						onSelect={() => void jump(item.href)}
					>
						<item.icon stroke={2} />
						<span>{item.label}</span>
					</Command.Item>
				{/each}
			</Command.Group>
		{/each}

		{#if filteredQuickLinks.length > 0}
			<Command.Group heading="Akun">
				{#each filteredQuickLinks as item (item.href)}
					<Command.Item
						value={`Akun ${item.label}`}
						onSelect={() => void jump(item.href)}
					>
						<item.icon class="size-4" stroke={2} />
						<span>{item.label}</span>
					</Command.Item>
				{/each}
			</Command.Group>
		{/if}
	</Command.List>
</Command.Dialog>
