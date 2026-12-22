<script lang="ts">
	import IconShieldLock from '@tabler/icons-svelte-runes/icons/shield-lock';
	import { onMount } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { api, fetchWithRefresh } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import PageHero from '#lib/components/shared/PageHero.svelte';
	import UserAvatar from '#lib/components/shared/UserAvatar.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Checkbox } from '#lib/components/ui/checkbox/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';

	interface MemberItem {
		id: string;
		username: string;
		displayName: string;
		role: string;
		avatarUrl: string | null;
		positions: { id: string; title: string }[];
	}

	const SCOPE_GROUPS = [
		{
			label: 'Jurnal',
			scopes: [
				'journals.view',
				'journals.others.view',
				'journals.class.summary',
			],
		},
		{
			label: 'Tugas',
			scopes: [
				'assignments.create',
				'assignments.update',
				'assignments.delete',
				'assignments.submissions.view',
			],
		},
		{
			label: 'Jadwal & Libur',
			scopes: [
				'schedules.lessons.update',
				'schedules.duty.update',
				'holidays.manage',
			],
		},
		{
			label: 'Pengumuman & Album',
			scopes: [
				'announcements.create',
				'announcements.update',
				'announcements.delete',
				'albums.create',
				'albums.delete',
			],
		},
		{
			label: 'Kas & Aktivitas',
			scopes: [
				'treasury.create',
				'treasury.update',
				'treasury.delete',
				'treasury.settings.update',
				'activities.create',
				'activities.update',
				'activities.delete',
			],
		},
		{
			label: 'Event & Izin',
			scopes: ['events.create', 'events.delete', 'users.permissions.update'],
		},
	];

	let members = $state<MemberItem[]>([]);
	let selected = $state<MemberItem | null>(null);
	let effective = $state<string[]>([]);
	let search = $state('');
	let loading = $state(true);
	let busyScope = $state<string | null>(null);
	let error = $state<string | null>(null);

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
		selected = member;
		try {
			const response = await fetchWithRefresh(
				`/api/users/${encodeURIComponent(member.id)}/permissions`,
			);
			const body = await response.json();
			effective = Array.isArray(body?.data?.effectivePermissions)
				? [...body.data.effectivePermissions]
				: [];
		} catch {
			effective = [];
		}
	}

	async function toggleScope(scope: string, allowed: boolean) {
		if (!selected) return;
		busyScope = scope;
		try {
			const response = await fetchWithRefresh(
				`/api/users/${encodeURIComponent(selected.id)}/permissions/${encodeURIComponent(scope)}`,
				{
					method: 'PUT',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ allowed }),
				},
			);
			const body = await response.json().catch(() => null);
			const result = unwrapApi({
				data: response.ok ? body : null,
				error: response.ok ? null : { status: response.status, value: body },
				status: response.status,
			}).data as { effectivePermissions?: string[] };
			if (Array.isArray(result.effectivePermissions)) {
				effective = result.effectivePermissions;
			}
			toast.success(`${scope} diperbarui.`);
		} catch (err) {
			toast.error(
				err instanceof ApiError ? err.message : 'Gagal memperbarui izin.',
			);
		} finally {
			busyScope = null;
		}
	}

	onMount(() => {
		void load();
	});
</script>

<svelte:head>
	<title>Izin Akses · XI RPL</title>
</svelte:head>

<div class="flex flex-col gap-8">
	<PageHero
		pill="Izin"
		title="Manajemen Izin Akses"
		desc="Atur permission scope per pengguna. Perubahan langsung disimpan ke server."
	/>

	{#if error}
		<Alert.Root variant="destructive">
			<Alert.Description>{error}</Alert.Description>
		</Alert.Root>
	{:else if loading && members.length === 0}
		<Skeleton class="h-72 w-full rounded-2xl" />
	{:else}
		<div class="grid gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">
			<Card.Root class="h-fit">
				<Card.Header class="pb-3">
					<Input
						type="search"
						bind:value={search}
						placeholder="Cari anggota..."
					/>
				</Card.Header>
				<Card.Content
					class="flex max-h-[60svh] flex-col gap-1.5 overflow-y-auto"
				>
					{#each filteredMembers as member (member.id)}
						<button
							type="button"
							onclick={() => selectUser(member)}
							class={`flex items-center gap-2.5 rounded-xl border-2 px-3 py-2 text-left text-sm transition-colors ${
								selected?.id === member.id
									? 'border-brand bg-brand-soft text-brand-ink'
									: 'border-transparent hover:bg-muted'
							}`}
						>
							<UserAvatar
								name={member.displayName}
								src={member.avatarUrl}
								size="sm"
							/>
							<div class="min-w-0 flex-1">
								<p class="truncate font-bold">{member.displayName}</p>
								<p class="text-muted-foreground truncate text-xs">
									{member.role}
									{#if member.positions[0]}
										· {member.positions[0].title}
									{/if}
								</p>
							</div>
						</button>
					{/each}
				</Card.Content>
			</Card.Root>

			{#if !selected}
				<Empty.Root
					class="rounded-2xl border-2 border-dashed border-border py-16"
				>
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
				<Card.Root>
					<Card.Header>
						<Card.Title class="font-display text-xl">
							{selected.displayName}
						</Card.Title>
						<Card.Description>
							@{selected.username} ·
							<Badge variant="outline">{selected.role}</Badge>
						</Card.Description>
					</Card.Header>
					<Card.Content class="flex flex-col gap-5">
						{#each SCOPE_GROUPS as group (group.label)}
							<div class="flex flex-col gap-2">
								<h3 class="text-sm font-bold text-foreground">{group.label}</h3>
								<div class="grid gap-2 sm:grid-cols-2">
									{#each group.scopes as scope (scope)}
										<label
											for={`scope-${scope}`}
											class="flex cursor-pointer items-center gap-2.5 rounded-xl border-2 border-border px-3 py-2 text-xs font-semibold"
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
					</Card.Content>
				</Card.Root>
			{/if}
		</div>
	{/if}
</div>
