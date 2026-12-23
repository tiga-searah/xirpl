<script lang="ts">
	import IconArrowLeft from '@tabler/icons-svelte-runes/icons/arrow-left';
	import IconAward from '@tabler/icons-svelte-runes/icons/award';
	import IconCheck from '@tabler/icons-svelte-runes/icons/check';
	import IconFlame from '@tabler/icons-svelte-runes/icons/flame';
	import IconHistory from '@tabler/icons-svelte-runes/icons/history';
	import IconPalette from '@tabler/icons-svelte-runes/icons/palette';
	import IconPencil from '@tabler/icons-svelte-runes/icons/pencil';
	import IconSparkles from '@tabler/icons-svelte-runes/icons/sparkles';
	import { toast } from 'svelte-sonner';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import UserAvatar from '#lib/components/shared/UserAvatar.svelte';
	import XiRplMascot from '#lib/components/shared/XiRplMascot.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Progress } from '#lib/components/ui/progress/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import * as Table from '#lib/components/ui/table/index.js';
	import * as Tabs from '#lib/components/ui/tabs/index.js';
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import {
		formatRupiah,
		formatWibShortDate,
		formatWibTime,
	} from '#lib/utils/format.js';
	import { page } from '$app/state';

	const DECORATION_TYPE_LABEL = {
		frame: 'Bingkai',
		banner: 'Banner',
		title: 'Gelar',
		color: 'Warna',
	} as const;

	const auth = getAuthContext();

	let profile = $state<ProfileData | null>(null);
	let summaries = $state<UserSummary>({});
	let achievements = $state<AchievementItem[]>([]);
	let xpLogs = $state<XpLogItem[] | null>(null);
	let decorations = $state<DecorationItem[]>([]);
	let loading = $state(true);
	let error = $state<string | null>(null);
	let editOpen = $state(false);
	let bio = $state('');
	let saving = $state(false);
	let busySlug = $state<string | null>(null);

	let targetUsername = $derived(page.params.username ?? '');
	let isSelf = $derived(
		Boolean(auth.user && profile && auth.user.id === profile.id),
	);

	async function load(username: string) {
		if (!username) return;
		loading = true;
		error = null;
		summaries = {};
		achievements = [];
		xpLogs = null;
		decorations = [];
		try {
			const profileRes = await api.users({ id: username }).get();
			profile = unwrapApi(profileRes).data;

			const [journalsRes, assignmentsRes, treasuryRes, achievementsRes, xpRes] =
				await Promise.allSettled([
					api.users({ id: username }).journals.summary.get(),
					api.users({ id: username }).assignments.summary.get(),
					api.users({ id: username }).treasury.dues.get(),
					api.users({ id: username }).gamification.achievements.get(),
					api.users({ id: username }).gamification['xp-logs'].get({
						query: { page: 1, limit: 20 },
					}),
				]);

			const nextSummary: UserSummary = {};
			if (journalsRes.status === 'fulfilled') {
				try {
					nextSummary.journals = unwrapApi(journalsRes.value).data;
				} catch {
					// Hidden for unauthorized scope.
				}
			}
			if (assignmentsRes.status === 'fulfilled') {
				try {
					nextSummary.assignments = unwrapApi(assignmentsRes.value).data;
				} catch {
					// Hidden for unauthorized scope.
				}
			}
			if (treasuryRes.status === 'fulfilled') {
				try {
					nextSummary.treasury = unwrapApi(treasuryRes.value).data;
				} catch {
					// Hidden for unauthorized scope.
				}
			}
			summaries = nextSummary;

			if (achievementsRes.status === 'fulfilled') {
				try {
					achievements = unwrapApi(achievementsRes.value).data;
				} catch {
					achievements = [];
				}
			}
			if (xpRes.status === 'fulfilled') {
				try {
					xpLogs = unwrapApi(xpRes.value).data;
				} catch {
					xpLogs = null;
				}
			}

			if (auth.user && profile.id === auth.user.id) {
				try {
					decorations = unwrapApi(
						await api.gamification.decorations.get(),
					).data;
				} catch {
					decorations = [];
				}
			}
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) return;
			profile = null;
			error =
				err instanceof ApiError && err.status === 404
					? 'Profil pengguna tidak ditemukan.'
					: 'Profil belum bisa dimuat.';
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

	async function toggleDecoration(item: DecorationItem) {
		if (!item.owned) return;
		busySlug = item.slug;
		try {
			const result = unwrapApi(
				await api.gamification
					.decorations({ slug: item.slug })
					.equip.patch({ isEquipped: !item.isEquipped }),
			);
			decorations = decorations.map((entry) => {
				if (entry.slug === item.slug) {
					return { ...entry, isEquipped: result.data.decoration.isEquipped };
				}
				if (result.data.decoration.isEquipped && entry.type === item.type) {
					return { ...entry, isEquipped: false };
				}
				return entry;
			});
			await auth.load({ force: true });
			if (profile) {
				profile = {
					...profile,
					equippedDecorations: result.data.equippedDecorations.map((dec) => ({
						decorationSlug: dec.decorationSlug,
						decorationType: dec.decorationType,
						unlockedAt: dec.unlockedAt,
					})),
				};
			}
			toast.success(
				result.data.decoration.isEquipped
					? `${item.name} dipasang.`
					: `${item.name} dilepas.`,
			);
		} catch (err) {
			toast.error(
				err instanceof ApiError ? err.message : 'Gagal memperbarui dekorasi.',
			);
		} finally {
			busySlug = null;
		}
	}

	$effect(() => {
		void load(targetUsername);
	});

	interface ProfileData {
		id: string;
		username: string;
		displayName: string;
		nis: string | null;
		role: string;
		avatarUrl: string | null;
		bio: string | null;
		profileColor: string | null;
		xp: number;
		streakCount: number;
		equippedDecorations: {
			decorationSlug: string;
			decorationType: 'frame' | 'banner' | 'title' | 'color';
			unlockedAt: string | Date;
		}[];
	}

	interface UserSummary {
		journals?: { averageScore: number; perfectDays: number };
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

	interface AchievementItem {
		slug: string;
		name: string;
		description: string;
		tier: string;
		target: number;
		xpReward: number;
		progress: number;
		unlocked: boolean;
		unlockedAt: string | Date | null;
	}

	interface XpLogItem {
		id: string;
		sourceType: string;
		amount: number;
		description: string | null;
		createdAt: string | Date;
	}

	interface DecorationItem {
		slug: string;
		name: string;
		type: 'frame' | 'banner' | 'title' | 'color';
		description: string;
		unlockHint: string;
		owned: boolean;
		isEquipped: boolean;
		unlockedAt: string | Date | null;
	}
</script>

<svelte:head>
	<title>{profile?.displayName ?? 'Profil'} · XI RPL</title>
</svelte:head>

<div class="flex flex-col gap-6">
	<div class="flex flex-wrap items-center justify-between gap-2">
		<Tooltip.Root>
			<Tooltip.Trigger>
				{#snippet child({ props })}
					<Button
						{...props}
						variant="ghost"
						size="icon-sm"
						href="/members"
						aria-label="Kembali ke daftar anggota"
					>
						<IconArrowLeft stroke={2.25} />
					</Button>
				{/snippet}
			</Tooltip.Trigger>
			<Tooltip.Content>Anggota</Tooltip.Content>
		</Tooltip.Root>
		{#if isSelf}
			<Button variant="outline" size="sm" onclick={openEdit}>
				<IconPencil data-icon="inline-start" />
				Edit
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
						<Badge variant="outline">{profile.role}</Badge>
						{#if profile.nis}
							<Badge variant="secondary" class="tabular-nums">
								NIS {profile.nis}
							</Badge>
						{/if}
					</div>
					<Card.Description>@{profile.username}</Card.Description>
					{#if profile.bio}
						<p class="mt-2 text-sm text-foreground">{profile.bio}</p>
					{/if}
				</div>
			</Card.Header>
			<Card.Content class="flex flex-wrap gap-2">
				<Badge variant="secondary" class="tabular-nums">
					<IconSparkles data-icon="inline-start" />
					{profile.xp} XP
				</Badge>
				<Badge variant="warning" class="tabular-nums">
					<IconFlame data-icon="inline-start" />
					Streak {profile.streakCount} hari
				</Badge>
				{#each profile.equippedDecorations as dec (dec.decorationSlug)}
					<Badge variant="success">
						<IconAward data-icon="inline-start" />
						{dec.decorationSlug}
					</Badge>
				{/each}
			</Card.Content>
		</Card.Root>

		<Tabs.Root value="summary" class="gap-4">
			<Tabs.List>
				<Tabs.Trigger value="summary">Ringkasan</Tabs.Trigger>
				<Tabs.Trigger value="achievements">Pencapaian</Tabs.Trigger>
				{#if xpLogs !== null}
					<Tabs.Trigger value="xp-logs">Log XP</Tabs.Trigger>
				{/if}
				{#if isSelf}
					<Tabs.Trigger value="decorations">Dekorasi</Tabs.Trigger>
				{/if}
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
									? `${Math.round(summaries.journals.averageScore)} poin`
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

			<Tabs.Content value="achievements">
				{#if achievements.length === 0}
					<Empty.Root
						class="rounded-2xl border-2 border-dashed border-border py-10"
					>
						<Empty.Header>
							<XiRplMascot pose="cozy" size={120} class="h-auto w-30" />
							<Empty.Title>Belum ada pencapaian terbuka</Empty.Title>
						</Empty.Header>
					</Empty.Root>
				{:else}
					<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
						{#each achievements as item (item.slug)}
							<Card.Root class={item.unlocked ? '' : 'opacity-75'}>
								<Card.Header>
									<div class="flex items-center justify-between gap-2">
										<Badge variant="outline">{item.tier}</Badge>
										{#if item.unlocked}
											<Badge variant="success">
												<IconCheck data-icon="inline-start" />
												Terbuka
											</Badge>
										{:else}
											<Badge variant="secondary" class="tabular-nums">
												+{item.xpReward} XP
											</Badge>
										{/if}
									</div>
									<Card.Title class="font-display mt-2 text-base">
										{item.name}
									</Card.Title>
									<Card.Description>{item.description}</Card.Description>
								</Card.Header>
								{#if isSelf}
									<Card.Content class="flex flex-col gap-2">
										<Progress
											value={item.target > 0
												? Math.min(
														100,
														Math.round((item.progress / item.target) * 100),
													)
												: 0}
										/>
										<span
											class="text-muted-foreground text-xs font-semibold tabular-nums"
										>
											{item.progress} / {item.target}
										</span>
									</Card.Content>
								{:else if item.unlockedAt}
									<Card.Content>
										<span
											class="text-muted-foreground text-xs font-semibold tabular-nums"
										>
											Diraih {formatWibShortDate(item.unlockedAt)}
										</span>
									</Card.Content>
								{/if}
							</Card.Root>
						{/each}
					</div>
				{/if}
			</Tabs.Content>

			{#if xpLogs !== null}
				<Tabs.Content value="xp-logs">
					{#if xpLogs.length === 0}
						<Empty.Root
							class="rounded-2xl border-2 border-dashed border-border py-10"
						>
							<Empty.Header>
								<Empty.Media variant="icon"><IconHistory /></Empty.Media>
								<Empty.Title>Belum ada riwayat XP</Empty.Title>
							</Empty.Header>
						</Empty.Root>
					{:else}
						<div
							class="overflow-x-auto rounded-2xl border-2 border-border bg-card"
						>
							<Table.Root>
								<Table.Header>
									<Table.Row>
										<Table.Head>Sumber</Table.Head>
										<Table.Head>Keterangan</Table.Head>
										<Table.Head>Waktu</Table.Head>
										<Table.Head class="text-right">XP</Table.Head>
									</Table.Row>
								</Table.Header>
								<Table.Body>
									{#each xpLogs as log (log.id)}
										<Table.Row>
											<Table.Cell>
												<Badge variant="outline">{log.sourceType}</Badge>
											</Table.Cell>
											<Table.Cell class="text-sm text-foreground">
												{log.description ?? '—'}
											</Table.Cell>
											<Table.Cell
												class="text-muted-foreground text-xs whitespace-nowrap tabular-nums"
											>
												{formatWibShortDate(log.createdAt)} ·
												{formatWibTime(log.createdAt)}
											</Table.Cell>
											<Table.Cell class="text-right tabular-nums">
												<Badge
													variant={log.amount >= 0 ? 'success' : 'destructive'}
												>
													{log.amount >= 0 ? `+${log.amount}` : log.amount} XP
												</Badge>
											</Table.Cell>
										</Table.Row>
									{/each}
								</Table.Body>
							</Table.Root>
						</div>
					{/if}
				</Tabs.Content>
			{/if}

			{#if isSelf}
				<Tabs.Content value="decorations">
					{#if decorations.length === 0}
						<Empty.Root
							class="rounded-2xl border-2 border-dashed border-border py-10"
						>
							<Empty.Header>
								<Empty.Media variant="icon"><IconPalette /></Empty.Media>
								<Empty.Title>Belum ada dekorasi</Empty.Title>
							</Empty.Header>
						</Empty.Root>
					{:else}
						<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
							{#each decorations as item (item.slug)}
								<Card.Root class={item.owned ? '' : 'opacity-65'}>
									<Card.Header>
										<div class="flex items-center justify-between gap-2">
											<Badge variant="outline">
												{DECORATION_TYPE_LABEL[item.type]}
											</Badge>
											{#if item.isEquipped}
												<Badge variant="success">Dipakai</Badge>
											{:else if item.owned}
												<Badge variant="secondary">Dimiliki</Badge>
											{:else}
												<Badge variant="outline">Terkunci</Badge>
											{/if}
										</div>
										<Card.Title class="font-display mt-2 text-base">
											{item.name}
										</Card.Title>
										<Card.Description>
											{item.owned ? item.description : item.unlockHint}
										</Card.Description>
									</Card.Header>
									<Card.Footer>
										<Button
											variant={item.isEquipped ? 'outline' : 'default'}
											size="sm"
											disabled={!item.owned || busySlug === item.slug}
											onclick={() => toggleDecoration(item)}
										>
											{#if busySlug === item.slug}
												<Spinner data-icon="inline-start" />
											{/if}
											{item.isEquipped
												? 'Lepas'
												: item.owned
													? 'Pasang'
													: 'Terkunci'}
										</Button>
									</Card.Footer>
								</Card.Root>
							{/each}
						</div>
					{/if}
				</Tabs.Content>
			{/if}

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
