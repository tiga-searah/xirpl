<script lang="ts">
	import type { Treaty } from '@elysia/eden';
	import IconShieldLock from '@tabler/icons-svelte-runes/icons/shield-lock';
	import {
		PERMISSION_SCOPES,
		type PermissionScope,
	} from '@xirpl/shared/permissions';
	import { onDestroy, onMount, tick } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import PageHero from '#lib/components/shared/PageHero.svelte';
	import Seo from '#lib/components/shared/Seo.svelte';
	import UserAvatar from '#lib/components/shared/UserAvatar.svelte';
	import XiRplMascot from '#lib/components/shared/XiRplMascot.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Checkbox } from '#lib/components/ui/checkbox/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { type DebouncedFunction, debounce } from '#lib/utils/debounce.js';

	type MemberItem = Treaty.Data<typeof api.users.get>['data'][number];

	const GROUP_LABELS: Record<string, string> = {
		users: 'Pengguna & Izin',
		checkins: 'Presensi / Check-in',
		holidays: 'Hari Libur',
		journals: 'Jurnal',
		works: 'Tugas & Materi',
		announcements: 'Pengumuman',
		treasury: 'Kas',
		gamification: 'Gamifikasi',
		leaderboards: 'Peringkat',
		events: 'Event',
		albums: 'Album',
		schedules: 'Jadwal',
		activities: 'Aktivitas',
		notifications: 'Notifikasi',
		storage: 'Penyimpanan',
	};

	const SCOPE_GROUPS: {
		key: string;
		label: string;
		scopes: PermissionScope[];
	}[] = (() => {
		const grouped = new Map<string, PermissionScope[]>();
		for (const scope of PERMISSION_SCOPES) {
			const key = scope.split('.', 1)[0] ?? scope;
			const list = grouped.get(key) ?? [];
			list.push(scope);
			grouped.set(key, list);
		}
		return [...grouped.entries()].map(([key, scopes]) => ({
			key,
			label: GROUP_LABELS[key] ?? key,
			scopes,
		}));
	})();

	let scopeSearch = $state('');

	let filteredGroups = $derived.by(() => {
		const keyword = scopeSearch.trim().toLowerCase();
		if (!keyword) return SCOPE_GROUPS;
		return SCOPE_GROUPS.map((group) => ({
			...group,
			scopes: group.scopes.filter(
				(scope) =>
					scope.toLowerCase().includes(keyword) ||
					group.label.toLowerCase().includes(keyword),
			),
		})).filter((group) => group.scopes.length > 0);
	});

	let members = $state<MemberItem[]>([]);
	let selected = $state<MemberItem | null>(null);
	let effective = $state<string[]>([]);
	let search = $state('');
	let loading = $state(true);
	let busyScope = $state<string | null>(null);
	let error = $state<string | null>(null);
	let detailPanel = $state<HTMLElement | null>(null);
	const scopeToggleTimers = new Map<
		string,
		DebouncedFunction<[userId: string, scope: string, allowed: boolean]>
	>();

	function cancelPendingToggles() {
		for (const fn of scopeToggleTimers.values()) fn.cancel();
		scopeToggleTimers.clear();
	}

	let filteredMembers = $derived.by(() => {
		const keyword = search.trim().toLowerCase();
		if (!keyword) return members;
		return members.filter(
			(item) =>
				item.displayName.toLowerCase().includes(keyword) ||
				item.username.toLowerCase().includes(keyword),
		);
	});

	async function load() {
		loading = true;
		error = null;
		try {
			const response = await api.users.get({ query: { limit: 100 } });
			members = unwrapApi(response).data as MemberItem[];
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) return;
			error =
				err instanceof ApiError
					? err.message
					: 'Daftar pengguna belum bisa dimuat.';
		} finally {
			loading = false;
		}
	}

	async function selectUser(member: MemberItem) {
		cancelPendingToggles();
		selected = member;
		if (typeof window !== 'undefined' && window.innerWidth < 1024) {
			await tick();
			detailPanel?.scrollIntoView({ behavior: 'smooth', block: 'start' });
		}
		try {
			const result = unwrapApi(
				await api.users({ id: member.id }).permissions.get(),
			);
			effective = [...result.data.effectivePermissions];
		} catch {
			effective = [];
		}
	}

	async function commitScopeToggle(
		targetUserId: string,
		scope: string,
		allowed: boolean,
	) {
		busyScope = scope;
		try {
			const result = unwrapApi(
				await api
					.users({ id: targetUserId })
					.permissions({ scope })
					.put({ allowed }),
			);
			if (selected?.id === targetUserId) {
				effective = [...result.data.effectivePermissions];
			}
			toast.success(`${scope} diperbarui.`);
		} catch (err) {
			if (selected?.id === targetUserId) {
				effective = allowed
					? effective.filter((item) => item !== scope)
					: [...new Set([...effective, scope])];
			}
			toast.error(
				err instanceof ApiError ? err.message : 'Gagal memperbarui izin.',
			);
		} finally {
			if (busyScope === scope) busyScope = null;
		}
	}

	function toggleScope(scope: string, allowed: boolean) {
		if (!selected) return;
		const targetUserId = selected.id;
		effective = allowed
			? [...new Set([...effective, scope])]
			: effective.filter((item) => item !== scope);

		let debounced = scopeToggleTimers.get(scope);
		if (!debounced) {
			debounced = debounce(
				(uid: string, targetScope: string, nextAllowed: boolean) => {
					void commitScopeToggle(uid, targetScope, nextAllowed);
				},
				500,
			);
			scopeToggleTimers.set(scope, debounced);
		}
		debounced(targetUserId, scope, allowed);
	}

	onMount(() => {
		void load();
	});

	onDestroy(() => {
		cancelPendingToggles();
	});
</script>

<Seo
	title="Izin Akses"
	description="Kelola izin peran dan akses fitur portal kelas XI RPL."
	noindex
/>

<div class="flex flex-col gap-8">
	<PageHero
		pill="Permissions"
		title="Manajemen Izin Akses"
		desc="Pengaturan izin akses fitur per anggota kelas yang tersimpan langsung ke server"
	>
		<XiRplMascot
			pose="study"
			tool="clipboard"
			showBubble={false}
			size={136}
			class="hidden h-auto w-24 shrink-0 sm:block sm:w-32"
		/>
	</PageHero>

	{#if error}
		<Alert.Root variant="destructive">
			<Alert.Description
				class="flex flex-wrap items-center justify-between gap-2"
			>
				<span>{error}</span>
				<Button variant="outline" size="sm" onclick={load}>Coba lagi</Button>
			</Alert.Description>
		</Alert.Root>
	{:else if loading && members.length === 0}
		<div class="grid gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
			<Skeleton class="h-80 w-full rounded-2xl" />
			<Skeleton class="h-80 w-full rounded-2xl" />
		</div>
	{:else}
		<div class="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
			<aside
				class="flex h-fit flex-col gap-3 rounded-2xl border border-border bg-card p-3"
			>
				<Input
					type="search"
					bind:value={search}
					placeholder="Cari anggota..."
				/>
				<div class="flex max-h-[60svh] flex-col gap-0.5 overflow-y-auto">
					{#if filteredMembers.length === 0}
						<p
							class="text-muted-foreground py-6 text-center text-xs font-medium"
						>
							Anggota tidak ditemukan.
						</p>
					{:else}
						{#each filteredMembers as member (member.id)}
							<button
								type="button"
								onclick={() => selectUser(member)}
								class={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm transition-colors ${
									selected?.id === member.id
										? 'bg-brand-soft text-brand-ink'
										: 'hover:bg-muted/60'
								}`}
							>
								<UserAvatar
									name={member.displayName}
									src={member.avatarUrl}
									size="sm"
								/>
								<div class="min-w-0 flex-1">
									<p class="truncate font-semibold">{member.displayName}</p>
									<p class="text-muted-foreground truncate text-xs">
										{member.role}
										{#if member.positions[0]}
											· {member.positions[0].title}
										{/if}
									</p>
								</div>
							</button>
						{/each}
					{/if}
				</div>
			</aside>

			{#if !selected}
				<Empty.Root class="rounded-2xl border border-border bg-card py-16">
					<Empty.Header>
						<Empty.Media variant="icon"><IconShieldLock /></Empty.Media>
						<Empty.Title>Pilih anggota</Empty.Title>
						<Empty.Description>
							Pilih siswa atau guru di sebelah kiri untuk mengatur izin
							aksesnya.
						</Empty.Description>
					</Empty.Header>
				</Empty.Root>
			{:else}
				<section
					bind:this={detailPanel}
					class="flex scroll-mt-20 flex-col overflow-hidden rounded-2xl border border-border bg-card"
				>
					<header
						class="flex flex-wrap items-center justify-between gap-3 px-6 pt-5 pb-4"
					>
						<div>
							<h2
								class="font-display text-xl font-semibold tracking-tight text-foreground md:text-2xl"
							>
								{selected.displayName}
							</h2>
							<p class="mt-0.5 text-sm text-muted-foreground">
								@{selected.username} · {selected.role} ·
								{PERMISSION_SCOPES.length}
								izin
							</p>
						</div>
						<Input
							type="search"
							bind:value={scopeSearch}
							placeholder="Filter izin..."
							class="w-full sm:w-56"
						/>
					</header>
					<div class="divide-y divide-border/70 border-t border-border">
						{#if filteredGroups.length === 0}
							<p class="text-muted-foreground px-6 py-10 text-center text-sm">
								Izin tidak ditemukan.
							</p>
						{:else}
							{#each filteredGroups as group (group.key)}
								<div class="flex flex-col gap-2.5 px-6 py-4">
									<div class="flex items-center justify-between gap-2">
										<h3 class="text-sm font-semibold text-foreground">
											{group.label}
										</h3>
										<span class="text-muted-foreground text-xs">
											{group.scopes.length}
										</span>
									</div>
									<div class="grid gap-1 sm:grid-cols-2">
										{#each group.scopes as scope (scope)}
											<label
												for={`scope-${scope}`}
												class="flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-2 text-xs font-medium transition-colors hover:bg-muted/50 sm:py-1.5"
											>
												<Checkbox
													id={`scope-${scope}`}
													checked={effective.includes(scope) ||
														effective.includes('*')}
													disabled={busyScope === scope ||
														effective.includes('*')}
													onCheckedChange={(checked) =>
														toggleScope(scope, Boolean(checked))}
												/>
												<span class="truncate">{scope}</span>
											</label>
										{/each}
									</div>
								</div>
							{/each}
						{/if}
					</div>
				</section>
			{/if}
		</div>
	{/if}
</div>
