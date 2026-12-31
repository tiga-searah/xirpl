<script lang="ts">
	import type { Treaty } from '@elysia/eden';
	import IconDeviceDesktop from '@tabler/icons-svelte-runes/icons/device-desktop';
	import IconShieldLock from '@tabler/icons-svelte-runes/icons/shield-lock';
	import IconUserEdit from '@tabler/icons-svelte-runes/icons/user-edit';
	import {
		PERMISSION_SCOPES,
		type PermissionScope,
	} from '@xirpl/shared/permissions';
	import { onDestroy, onMount } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import PageHero from '#lib/components/shared/PageHero.svelte';
	import PasswordInput from '#lib/components/shared/PasswordInput.svelte';
	import Seo from '#lib/components/shared/Seo.svelte';
	import UserAvatar from '#lib/components/shared/UserAvatar.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import { Checkbox } from '#lib/components/ui/checkbox/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import * as Select from '#lib/components/ui/select/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import * as Tabs from '#lib/components/ui/tabs/index.js';
	import ActiveSessionsList, {
		type SessionRow,
	} from '#lib/features/account/ActiveSessionsList.svelte';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { type DebouncedFunction, debounce } from '#lib/utils/debounce.js';
	import { can } from '#lib/utils/permissions.js';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';

	type ManageTab = 'account' | 'permissions' | 'sessions';
	type MemberItem = Treaty.Data<typeof api.users.get>['data'][number];

	const VALID_TABS = new Set<ManageTab>(['account', 'permissions', 'sessions']);
	const ROLE_OPTIONS = [
		{ value: 'student', label: 'Siswa' },
		{ value: 'teacher', label: 'Guru' },
		{ value: 'admin', label: 'Admin' },
	] as const;
	const GENDER_OPTIONS = [
		{ value: '', label: 'Tidak diatur' },
		{ value: 'male', label: 'Laki-laki' },
		{ value: 'female', label: 'Perempuan' },
	] as const;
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

	const auth = getAuthContext();
	let targetUsername = $derived(page.params.username ?? '');

	let canUpdateUser = $derived(
		can(auth.user?.role, auth.user?.effectivePermissions, 'users.update'),
	);
	let canUpdatePermissions = $derived(
		can(
			auth.user?.role,
			auth.user?.effectivePermissions,
			'users.permissions.update',
		),
	);
	let canManageSessions = $derived(
		can(
			auth.user?.role,
			auth.user?.effectivePermissions,
			'users.sessions.manage',
		),
	);
	let availableTabs = $derived.by<ManageTab[]>(() => {
		const tabs: ManageTab[] = [];
		if (canUpdateUser) tabs.push('account');
		if (canUpdatePermissions) tabs.push('permissions');
		if (canManageSessions) tabs.push('sessions');
		return tabs;
	});

	const rawTab = page.url.searchParams.get('tab');
	let activeTab = $state<ManageTab>(
		rawTab && VALID_TABS.has(rawTab as ManageTab)
			? (rawTab as ManageTab)
			: 'account',
	);

	let member = $state<MemberItem | null>(null);
	let loading = $state(true);
	let loadError = $state<string | null>(null);

	// Account form state
	let email = $state('');
	let username = $state('');
	let displayName = $state('');
	let nis = $state('');
	let role = $state<'student' | 'teacher' | 'admin'>('student');
	let gender = $state<'' | 'male' | 'female'>('');
	let password = $state('');
	let rfidUid = $state('');
	let savingAccount = $state(false);
	let accountError = $state<string | null>(null);

	let roleLabel = $derived(
		ROLE_OPTIONS.find((item) => item.value === role)?.label ?? role,
	);
	let genderLabel = $derived(
		GENDER_OPTIONS.find((item) => item.value === gender)?.label ??
			'Tidak diatur',
	);

	// Permissions state
	let permsLoadedFor = $state<string | null>(null);
	let permsLoading = $state(false);
	let permsError = $state<string | null>(null);
	let effective = $state<string[]>([]);
	let scopeSearch = $state('');
	let busyScope = $state<string | null>(null);
	const scopeToggleTimers = new Map<
		string,
		DebouncedFunction<[userId: string, scope: string, allowed: boolean]>
	>();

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

	// Sessions state
	let sessionsLoadedFor = $state<string | null>(null);
	let sessions = $state<SessionRow[]>([]);
	let sessionsLoading = $state(false);
	let sessionsError = $state<string | null>(null);
	let busySessionId = $state<string | null>(null);
	let revokingAll = $state(false);

	function cancelPendingToggles() {
		for (const fn of scopeToggleTimers.values()) fn.cancel();
		scopeToggleTimers.clear();
	}

	function syncAccountFields(target: MemberItem) {
		email = target.email ?? '';
		username = target.username;
		displayName = target.displayName;
		nis = target.nis ?? '';
		role = target.role;
		gender = target.gender ?? '';
		password = '';
		rfidUid = target.rfidUid ?? '';
	}

	async function loadMember(slug: string) {
		if (!slug) return;
		loading = true;
		loadError = null;
		try {
			const res = await api.users.get({
				query: { search: slug, limit: 20, includeDeleted: 'true' },
			});
			const list = unwrapApi(res).data as MemberItem[];
			const found =
				list.find(
					(item) => item.username.toLowerCase() === slug.toLowerCase(),
				) ?? null;
			if (!found) {
				member = null;
				loadError = 'Pengguna tidak ditemukan.';
				return;
			}
			member = found;
			syncAccountFields(found);
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) return;
			loadError =
				err instanceof ApiError
					? err.message
					: 'Data pengguna belum bisa dimuat.';
		} finally {
			loading = false;
		}
	}

	async function loadPermissions(userId: string) {
		permsLoading = true;
		permsError = null;
		try {
			const result = unwrapApi(
				await api.users({ id: userId }).permissions.get(),
			);
			effective = [...result.data.effectivePermissions];
			permsLoadedFor = userId;
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) return;
			permsError =
				err instanceof ApiError ? err.message : 'Izin akses belum bisa dimuat.';
		} finally {
			permsLoading = false;
		}
	}

	async function loadSessions(userId: string) {
		sessionsLoading = true;
		sessionsError = null;
		try {
			const result = unwrapApi(await api.users({ id: userId }).sessions.get());
			sessions = result.data;
			sessionsLoadedFor = userId;
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) return;
			sessionsError =
				err instanceof ApiError ? err.message : 'Sesi aktif belum bisa dimuat.';
		} finally {
			sessionsLoading = false;
		}
	}

	function handleTabChange(next: string) {
		if (!VALID_TABS.has(next as ManageTab)) return;
		const nextTab = next as ManageTab;
		if (!availableTabs.includes(nextTab)) return;
		activeTab = nextTab;
		const url = new URL(page.url);
		const defaultTab = availableTabs[0];
		if (nextTab === defaultTab) url.searchParams.delete('tab');
		else url.searchParams.set('tab', nextTab);
		void goto(`${url.pathname}${url.search}`, {
			replace: true,
			shallow: true,
			reset: false,
		});
	}

	async function handleSaveAccount(event: SubmitEvent) {
		event.preventDefault();
		if (!member || savingAccount) return;
		savingAccount = true;
		accountError = null;
		const nextUsername = username.trim().toLowerCase();
		try {
			const body: {
				email?: string;
				username?: string;
				displayName?: string;
				nis?: string | null;
				role?: 'student' | 'teacher' | 'admin';
				gender?: 'male' | 'female' | null;
				password?: string;
				rfidUid?: string | null;
			} = {
				username: nextUsername,
				displayName: displayName.trim(),
				nis: nis.trim() || null,
				role,
				gender: gender || null,
				rfidUid: rfidUid.trim() || null,
			};
			if (email.trim()) body.email = email.trim();
			if (password.trim()) body.password = password;
			unwrapApi(await api.users({ id: member.id }).patch(body));
			toast.success('Data pengguna diperbarui.');
			password = '';
			if (nextUsername !== member.username.toLowerCase()) {
				const query = page.url.search;
				await goto(`/u/${encodeURIComponent(nextUsername)}/manage${query}`, {
					replaceState: true,
				});
			} else {
				await loadMember(nextUsername);
			}
		} catch (err) {
			accountError =
				err instanceof ApiError
					? err.message
					: 'Gagal menyimpan data pengguna.';
			toast.error(accountError);
		} finally {
			savingAccount = false;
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
			if (member?.id === targetUserId) {
				effective = [...result.data.effectivePermissions];
			}
			toast.success(`${scope} diperbarui.`);
		} catch (err) {
			if (member?.id === targetUserId) {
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
		if (!member) return;
		const targetUserId = member.id;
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

	async function handleRevokeSession(sessionId: string) {
		if (!member || busySessionId) return;
		busySessionId = sessionId;
		try {
			unwrapApi(
				await api.users({ id: member.id }).sessions({ sessionId }).delete(),
			);
			sessions = sessions.filter((item) => item.id !== sessionId);
			toast.success('Sesi berhasil dicabut.');
		} catch (err) {
			toast.error(
				err instanceof ApiError ? err.message : 'Gagal mencabut sesi.',
			);
		} finally {
			busySessionId = null;
		}
	}

	async function handleRevokeAllSessions() {
		if (!member || revokingAll) return;
		revokingAll = true;
		try {
			const res = unwrapApi(
				await api.users({ id: member.id }).sessions.delete(),
			);
			sessions = [];
			toast.success(`${res.data.revokedCount} sesi berhasil dicabut.`);
		} catch (err) {
			toast.error(
				err instanceof ApiError ? err.message : 'Gagal mencabut semua sesi.',
			);
		} finally {
			revokingAll = false;
		}
	}

	$effect(() => {
		if (availableTabs.length > 0 && !availableTabs.includes(activeTab)) {
			activeTab = availableTabs[0] ?? 'account';
		}
	});

	$effect(() => {
		if (!member) return;
		if (
			activeTab === 'permissions' &&
			canUpdatePermissions &&
			permsLoadedFor !== member.id &&
			!permsLoading
		) {
			void loadPermissions(member.id);
		}
		if (
			activeTab === 'sessions' &&
			canManageSessions &&
			sessionsLoadedFor !== member.id &&
			!sessionsLoading
		) {
			void loadSessions(member.id);
		}
	});

	onMount(() => {
		void loadMember(targetUsername);
	});

	onDestroy(() => {
		cancelPendingToggles();
	});
</script>

<Seo
	title={member ? `Kelola ${member.displayName}` : 'Kelola Pengguna'}
	description="Kelola akun, izin akses, dan sesi aktif anggota XI RPL."
	noindex
/>

<div
	class="mx-auto flex w-full max-w-360 flex-col gap-6 px-4 pt-6 pb-8 sm:px-6 lg:px-8"
>
	<PageHero
		pill="Manage"
		title={member ? `Kelola ${member.displayName}` : 'Kelola Pengguna'}
		desc={member
			? `@${member.username} · ${member.role}`
			: 'Kelola data akun, izin akses, dan sesi aktif anggota'}
	/>

	{#if !auth.loading && availableTabs.length === 0}
		<Empty.Root class="rounded-2xl border border-border bg-card py-16">
			<Empty.Header>
				<Empty.Media variant="icon"><IconShieldLock /></Empty.Media>
				<Empty.Title>Akses ditolak</Empty.Title>
				<Empty.Description>
					Kamu tidak memiliki izin untuk mengelola pengguna ini.
				</Empty.Description>
			</Empty.Header>
		</Empty.Root>
	{:else if loadError}
		<Alert.Root variant="destructive">
			<Alert.Description
				class="flex flex-wrap items-center justify-between gap-2"
			>
				<span>{loadError}</span>
				<Button
					variant="outline"
					size="sm"
					onclick={() => void loadMember(targetUsername)}
				>
					Coba lagi
				</Button>
			</Alert.Description>
		</Alert.Root>
	{:else if loading && !member}
		<div class="flex flex-col gap-4">
			<Skeleton class="h-12 w-72 rounded-xl" />
			<Skeleton class="h-80 w-full rounded-2xl" />
		</div>
	{:else if member}
		<div
			class="flex items-center gap-3 rounded-2xl border border-border bg-card p-4"
		>
			<UserAvatar name={member.displayName} src={member.avatarUrl} size="md" />
			<div class="min-w-0 flex-1">
				<div class="flex flex-wrap items-center gap-2">
					<p class="truncate text-base font-semibold text-foreground">
						{member.displayName}
					</p>
					<Badge variant="secondary">{member.role}</Badge>
					{#if member.deletedAt}
						<Badge variant="destructive">Nonaktif</Badge>
					{/if}
				</div>
				<p class="truncate text-xs text-muted-foreground">
					@{member.username}
					{#if member.email}
						· {member.email}
					{/if}
				</p>
			</div>
		</div>

		<Tabs.Root
			value={activeTab}
			onValueChange={handleTabChange}
			class="flex flex-col gap-6"
		>
			<div class="no-scrollbar w-full overflow-x-auto">
				<Tabs.List>
					{#if canUpdateUser}
						<Tabs.Trigger value="account">
							<IconUserEdit data-icon="inline-start" stroke={2} />
							Akun
						</Tabs.Trigger>
					{/if}
					{#if canUpdatePermissions}
						<Tabs.Trigger value="permissions">
							<IconShieldLock data-icon="inline-start" stroke={2} />
							Izin
						</Tabs.Trigger>
					{/if}
					{#if canManageSessions}
						<Tabs.Trigger value="sessions">
							<IconDeviceDesktop data-icon="inline-start" stroke={2} />
							Sesi
						</Tabs.Trigger>
					{/if}
				</Tabs.List>
			</div>

			{#if canUpdateUser}
				<Tabs.Content value="account">
					<Card.Root>
						<Card.Header>
							<Card.Title>Data akun</Card.Title>
							<Card.Description>
								Perbarui informasi akun, peran, NIS, RFID, atau atur ulang kata
								sandi.
							</Card.Description>
						</Card.Header>
						<Card.Content>
							<form class="flex flex-col gap-4" onsubmit={handleSaveAccount}>
								{#if accountError}
									<Alert.Root variant="destructive">
										<Alert.Description>{accountError}</Alert.Description>
									</Alert.Root>
								{/if}

								<Field.FieldGroup class="grid gap-4 sm:grid-cols-2">
									<Field.Field>
										<Field.FieldLabel for="manage-display-name">
											Nama lengkap
										</Field.FieldLabel>
										<Input
											id="manage-display-name"
											bind:value={displayName}
											required
											disabled={savingAccount}
										/>
									</Field.Field>

									<Field.Field>
										<Field.FieldLabel for="manage-username">
											Username
										</Field.FieldLabel>
										<Input
											id="manage-username"
											bind:value={username}
											required
											disabled={savingAccount}
										/>
									</Field.Field>

									<Field.Field>
										<Field.FieldLabel for="manage-email">
											Email
										</Field.FieldLabel>
										<Input
											id="manage-email"
											type="email"
											bind:value={email}
											required
											disabled={savingAccount}
										/>
									</Field.Field>

									<Field.Field>
										<Field.FieldLabel for="manage-nis"> NIS </Field.FieldLabel>
										<Input
											id="manage-nis"
											bind:value={nis}
											placeholder="Opsional"
											disabled={savingAccount}
										/>
									</Field.Field>

									<Field.Field>
										<Field.FieldLabel for="manage-role">
											Peran
										</Field.FieldLabel>
										<Select.Root type="single" bind:value={role}>
											<Select.Trigger id="manage-role" class="w-full">
												{roleLabel}
											</Select.Trigger>
											<Select.Content>
												{#each ROLE_OPTIONS as item (item.value)}
													<Select.Item value={item.value}>
														{item.label}
													</Select.Item>
												{/each}
											</Select.Content>
										</Select.Root>
									</Field.Field>

									<Field.Field>
										<Field.FieldLabel for="manage-gender">
											Jenis kelamin
										</Field.FieldLabel>
										<Select.Root type="single" bind:value={gender}>
											<Select.Trigger id="manage-gender" class="w-full">
												{genderLabel}
											</Select.Trigger>
											<Select.Content>
												{#each GENDER_OPTIONS as item (item.value)}
													<Select.Item value={item.value}>
														{item.label}
													</Select.Item>
												{/each}
											</Select.Content>
										</Select.Root>
									</Field.Field>

									<Field.Field>
										<Field.FieldLabel for="manage-rfid">
											RFID UID
										</Field.FieldLabel>
										<Input
											id="manage-rfid"
											bind:value={rfidUid}
											placeholder="Opsional"
											disabled={savingAccount}
										/>
									</Field.Field>

									<Field.Field>
										<Field.FieldLabel for="manage-password">
											Atur ulang kata sandi
										</Field.FieldLabel>
										<PasswordInput
											id="manage-password"
											bind:value={password}
											placeholder="Kosongkan jika tidak diubah"
											disabled={savingAccount}
										/>
									</Field.Field>
								</Field.FieldGroup>

								<div class="flex justify-end pt-2">
									<Button type="submit" disabled={savingAccount}>
										{#if savingAccount}
											<Spinner data-icon="inline-start" />
											Menyimpan...
										{:else}
											Simpan perubahan
										{/if}
									</Button>
								</div>
							</form>
						</Card.Content>
					</Card.Root>
				</Tabs.Content>
			{/if}

			{#if canUpdatePermissions}
				<Tabs.Content value="permissions">
					<Card.Root class="overflow-hidden">
						<Card.Header
							class="flex flex-wrap items-center justify-between gap-3"
						>
							<div>
								<Card.Title>Izin akses</Card.Title>
								<Card.Description>
									Perubahan izin tersimpan otomatis ke server ({PERMISSION_SCOPES.length}
									izin).
								</Card.Description>
							</div>
							<Input
								type="search"
								bind:value={scopeSearch}
								placeholder="Filter izin..."
								class="w-full sm:w-56"
							/>
						</Card.Header>

						{#if permsError}
							<Card.Content>
								<Alert.Root variant="destructive">
									<Alert.Description
										class="flex flex-wrap items-center justify-between gap-2"
									>
										<span>{permsError}</span>
										<Button
											variant="outline"
											size="sm"
											onclick={() => member && void loadPermissions(member.id)}
										>
											Coba lagi
										</Button>
									</Alert.Description>
								</Alert.Root>
							</Card.Content>
						{:else if permsLoading && permsLoadedFor !== member.id}
							<Card.Content class="flex flex-col gap-3">
								{#each [1, 2, 3, 4] as row (row)}
									<Skeleton class="h-18 w-full rounded-xl" />
								{/each}
							</Card.Content>
						{:else}
							<div
								class="anim-stagger divide-y divide-border/70 border-t border-border"
							>
								{#if filteredGroups.length === 0}
									<p
										class="text-muted-foreground px-6 py-10 text-center text-sm"
									>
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
						{/if}
					</Card.Root>
				</Tabs.Content>
			{/if}

			{#if canManageSessions}
				<Tabs.Content value="sessions">
					<Card.Root>
						<Card.Header>
							<Card.Title>Sesi aktif</Card.Title>
							<Card.Description>
								Lihat dan cabut perangkat yang sedang masuk ke akun ini.
							</Card.Description>
						</Card.Header>
						<Card.Content>
							<ActiveSessionsList
								{sessions}
								loading={sessionsLoading && sessionsLoadedFor !== member.id}
								error={sessionsError}
								busyId={busySessionId}
								{revokingAll}
								allowRevokeCurrent={true}
								onRevoke={(id) => void handleRevokeSession(id)}
								onRevokeAll={() => void handleRevokeAllSessions()}
								onRetry={() => member && void loadSessions(member.id)}
							/>
						</Card.Content>
					</Card.Root>
				</Tabs.Content>
			{/if}
		</Tabs.Root>
	{/if}
</div>
