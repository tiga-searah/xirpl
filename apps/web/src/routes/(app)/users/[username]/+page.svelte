<script lang="ts">
	import IconArrowLeft from '@tabler/icons-svelte-runes/icons/arrow-left';
	import IconAward from '@tabler/icons-svelte-runes/icons/award';
	import IconFlame from '@tabler/icons-svelte-runes/icons/flame';
	import IconPencil from '@tabler/icons-svelte-runes/icons/pencil';
	import IconSparkles from '@tabler/icons-svelte-runes/icons/sparkles';
	import { toast } from 'svelte-sonner';
	import { api, fetchWithRefresh } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import UserAvatar from '#lib/components/shared/UserAvatar.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import * as Tabs from '#lib/components/ui/tabs/index.js';
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { formatRupiah } from '#lib/utils/format.js';
	import { page } from '$app/state';

	interface ProfileData {
		id: string;
		username: string;
		displayName: string;
		role: string;
		avatarUrl: string | null;
		bio: string | null;
		position: string | null;
		xp: number;
		level: number;
		streakCount: number;
		longestStreak: number;
		equippedBadge: { slug: string; name: string; icon: string } | null;
	}

	interface UserSummary {
		journals?: { avgPoints: number; perfectDays: number };
		assignments?: {
			total: number;
			done: number;
			pending: number;
			completionRate: number;
		};
		treasury?: {
			unpaidWeeks: number;
			totalOwed: number;
			creditBalance: number;
		};
	}

	const auth = getAuthContext();

	let profile = $state<ProfileData | null>(null);
	let summaries = $state<UserSummary>({});
	let loading = $state(true);
	let error = $state<string | null>(null);
	let editOpen = $state(false);
	let bio = $state('');
	let saving = $state(false);

	let targetUsername = $derived(page.params.username ?? '');
	let isSelf = $derived(
		Boolean(auth.user && profile && auth.user.id === profile.id),
	);

	async function safeGetJson<T>(url: string): Promise<T | null> {
		try {
			const res = await fetchWithRefresh(url);
			if (!res.ok) return null;
			const body = await res.json();
			return body?.data as T;
		} catch {
			return null;
		}
	}

	async function load(username: string) {
		if (!username) return;
		loading = true;
		error = null;
		summaries = {};
		try {
			const data = await safeGetJson<ProfileData>(
				`/api/users/${encodeURIComponent(username)}`,
			);
			if (!data) {
				error = 'Profil pengguna tidak ditemukan.';
				profile = null;
				return;
			}
			profile = data;
			const [journals, assignments, treasury] = await Promise.all([
				safeGetJson<UserSummary['journals']>(
					`/api/users/${encodeURIComponent(username)}/journals/summary`,
				),
				safeGetJson<UserSummary['assignments']>(
					`/api/users/${encodeURIComponent(username)}/assignments/summary`,
				),
				safeGetJson<UserSummary['treasury']>(
					`/api/users/${encodeURIComponent(username)}/treasury/dues`,
				),
			]);
			summaries = {
				...(journals ? { journals } : {}),
				...(assignments ? { assignments } : {}),
				...(treasury ? { treasury } : {}),
			};
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) return;
			error = 'Profil belum bisa dimuat.';
		} finally {
			loading = false;
		}
	}

	function openEdit() {
		if (!profile) return;
		bio = profile.bio ?? '';
		editOpen = true;
	}

	async function saveProfile(event: SubmitEvent) {
		event.preventDefault();
		saving = true;
		try {
			unwrapApi(
				await api.users.me.patch({
					bio: bio.trim() || null,
				}),
			);
			toast.success('Profil diperbarui.');
			editOpen = false;
			await Promise.all([load(targetUsername), auth.load({ force: true })]);
		} catch (err) {
			toast.error(
				err instanceof ApiError ? err.message : 'Profil gagal diperbarui.',
			);
		} finally {
			saving = false;
		}
	}

	$effect(() => {
		void load(targetUsername);
	});
</script>

<svelte:head>
	<title>{profile?.displayName ?? 'Profil'} · XI RPL</title>
</svelte:head>

<div class="flex flex-col gap-6">
	<div class="flex flex-wrap items-center justify-between gap-2">
		<Button variant="ghost" size="sm" href="/members">
			<IconArrowLeft data-icon="inline-start" />
			Semua Anggota
		</Button>
		{#if isSelf}
			<Button variant="outline" size="sm" onclick={openEdit}>
				<IconPencil data-icon="inline-start" />
				Edit Profil
			</Button>
		{/if}
	</div>

	{#if loading && !profile}
		<Skeleton class="h-44 w-full rounded-3xl" />
	{:else if error}
		<Alert.Root variant="destructive">
			<Alert.Description>{error}</Alert.Description>
		</Alert.Root>
	{:else if profile}
		<Card.Root>
			<Card.Header class="flex flex-col gap-4 sm:flex-row sm:items-center">
				<UserAvatar
					name={profile.displayName}
					src={profile.avatarUrl}
					size="lg"
				/>
				<div class="min-w-0 flex-1">
					<div class="flex flex-wrap items-center gap-2">
						<Card.Title class="font-display text-2xl sm:text-3xl">
							{profile.displayName}
						</Card.Title>
						{#if profile.position}
							<Badge>{profile.position}</Badge>
						{/if}
						<Badge variant="outline">{profile.role}</Badge>
					</div>
					<Card.Description>@{profile.username}</Card.Description>
					{#if profile.bio}
						<p class="mt-2 text-sm text-foreground">{profile.bio}</p>
					{/if}
				</div>
			</Card.Header>
			<Card.Content class="flex flex-wrap gap-3">
				<Badge variant="secondary" class="tabular-nums">
					<IconSparkles data-icon="inline-start" />
					Level {profile.level} · {profile.xp} XP
				</Badge>
				<Badge variant="warning" class="tabular-nums">
					<IconFlame data-icon="inline-start" />
					Streak {profile.streakCount} (maks {profile.longestStreak})
				</Badge>
				{#if profile.equippedBadge}
					<Badge variant="success">
						<IconAward data-icon="inline-start" />
						{profile.equippedBadge.name}
					</Badge>
				{/if}
			</Card.Content>
		</Card.Root>

		<Tabs.Root value="summary" class="gap-4">
			<Tabs.List>
				<Tabs.Trigger value="summary">Ringkasan</Tabs.Trigger>
				{#if summaries.treasury}
					<Tabs.Trigger value="treasury">Kas</Tabs.Trigger>
				{/if}
			</Tabs.List>

			<Tabs.Content value="summary">
				<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
					<Card.Root>
						<Card.Header class="pb-1">
							<Card.Description>Rata-rata Jurnal</Card.Description>
							<Card.Title class="font-display text-2xl tabular-nums">
								{summaries.journals
									? `${Math.round(summaries.journals.avgPoints)} poin`
									: '—'}
							</Card.Title>
						</Card.Header>
					</Card.Root>
					<Card.Root>
						<Card.Header class="pb-1">
							<Card.Description>Hari Sempurna</Card.Description>
							<Card.Title class="font-display text-2xl tabular-nums">
								{summaries.journals?.perfectDays ?? '—'}
							</Card.Title>
						</Card.Header>
					</Card.Root>
					<Card.Root>
						<Card.Header class="pb-1">
							<Card.Description>Tugas Selesai</Card.Description>
							<Card.Title class="font-display text-2xl tabular-nums">
								{summaries.assignments
									? `${summaries.assignments.done}/${summaries.assignments.total}`
									: '—'}
							</Card.Title>
						</Card.Header>
					</Card.Root>
				</div>
			</Tabs.Content>

			{#if summaries.treasury}
				<Tabs.Content value="treasury">
					<div class="grid gap-4 sm:grid-cols-3">
						<Card.Root>
							<Card.Header class="pb-1">
								<Card.Description>Minggu Tunggakan</Card.Description>
								<Card.Title class="font-display text-2xl tabular-nums">
									{summaries.treasury.unpaidWeeks} minggu
								</Card.Title>
							</Card.Header>
						</Card.Root>
						<Card.Root>
							<Card.Header class="pb-1">
								<Card.Description>Total Tunggakan</Card.Description>
								<Card.Title
									class="font-display text-2xl text-danger-ink tabular-nums"
								>
									{formatRupiah(summaries.treasury.totalOwed)}
								</Card.Title>
							</Card.Header>
						</Card.Root>
						<Card.Root>
							<Card.Header class="pb-1">
								<Card.Description>Saldo Lebih</Card.Description>
								<Card.Title
									class="font-display text-2xl text-success-ink tabular-nums"
								>
									{formatRupiah(summaries.treasury.creditBalance)}
								</Card.Title>
							</Card.Header>
						</Card.Root>
					</div>
				</Tabs.Content>
			{/if}
		</Tabs.Root>
	{/if}
</div>

<Dialog.Root bind:open={editOpen}>
	<Dialog.Content class="sm:max-w-md">
		<Dialog.Header>
			<Dialog.Title>Edit Profil</Dialog.Title>
			<Dialog.Description>Perbarui bio singkat profilmu.</Dialog.Description>
		</Dialog.Header>
		<form class="flex flex-col gap-4" onsubmit={saveProfile}>
			<Field.FieldGroup>
				<Field.Field>
					<Field.FieldLabel for="prof-bio">Bio</Field.FieldLabel>
					<Textarea id="prof-bio" bind:value={bio} rows={3} />
				</Field.Field>
			</Field.FieldGroup>
			<Dialog.Footer>
				<Button
					type="button"
					variant="outline"
					disabled={saving}
					onclick={() => (editOpen = false)}
				>
					Batal
				</Button>
				<Button type="submit" disabled={saving}>
					{#if saving}
						<Spinner data-icon="inline-start" />
					{/if}
					Simpan
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
