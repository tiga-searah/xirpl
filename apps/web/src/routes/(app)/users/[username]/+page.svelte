<script lang="ts">
	import IconAlertCircle from '@tabler/icons-svelte-runes/icons/alert-circle';
	import IconArrowLeft from '@tabler/icons-svelte-runes/icons/arrow-left';
	import IconAward from '@tabler/icons-svelte-runes/icons/award';
	import IconCheck from '@tabler/icons-svelte-runes/icons/check';
	import IconClipboardCheck from '@tabler/icons-svelte-runes/icons/clipboard-check';
	import IconClock from '@tabler/icons-svelte-runes/icons/clock';
	import IconHistory from '@tabler/icons-svelte-runes/icons/history';
	import IconPalette from '@tabler/icons-svelte-runes/icons/palette';
	import IconPencil from '@tabler/icons-svelte-runes/icons/pencil';
	import IconSparkles from '@tabler/icons-svelte-runes/icons/sparkles';
	import IconTrendingUp from '@tabler/icons-svelte-runes/icons/trending-up';
	import IconWallet from '@tabler/icons-svelte-runes/icons/wallet';
	import { toast } from 'svelte-sonner';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import StreakIcon from '#lib/components/shared/StreakIcon.svelte';
	import UserAvatar from '#lib/components/shared/UserAvatar.svelte';
	import XiRplMascot from '#lib/components/shared/XiRplMascot.svelte';
	import XpIcon from '#lib/components/shared/XpIcon.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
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
	let decorationNames = $derived(
		new Map(decorations.map((item) => [item.slug, item.name])),
	);

	function formatDecorationLabel(slug: string): string {
		const loadedName = decorationNames.get(slug);
		if (loadedName) return loadedName;
		return slug
			.split(/[-_]+/)
			.filter(Boolean)
			.map((word) => word.charAt(0).toUpperCase() + word.slice(1))
			.join(' ');
	}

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
	<title>{profile?.displayName ?? 'Profil'} | XI RPL</title>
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
		<div
			class="flex flex-col gap-6"
			role="status"
			aria-label="Memuat profil pengguna"
		>
			<Skeleton class="h-56 w-full rounded-3xl" />
			<Skeleton class="h-26 w-full rounded-2xl" />
		</div>
	{:else if error}
		<Alert.Root variant="destructive">
			<Alert.Description>{error}</Alert.Description>
		</Alert.Root>
	{:else if profile}
		<section
			class="anim-enter elevation-1 overflow-hidden rounded-2xl border-border bg-card"
		>
			<div
				class="h-24 w-full sm:h-28"
				style:background-color={profile.profileColor ?? 'var(--brand-soft)'}
				aria-hidden="true"
			></div>
			<div
				class="-mt-11 flex flex-col gap-4 px-5 sm:flex-row sm:items-end sm:px-6"
			>
				<UserAvatar
					name={profile.displayName}
					src={profile.avatarUrl}
					color={profile.profileColor}
					size="lg"
					class="ring-4 ring-card"
				/>
				<div class="min-w-0 flex-1 space-y-1 pb-1">
					<div class="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
						<h1
							class="font-display text-2xl font-semibold text-foreground sm:text-3xl"
						>
							{profile.displayName}
						</h1>
						<span class="text-sm font-medium text-muted-foreground">
							@{profile.username}
						</span>
					</div>
					<p class="text-xs font-medium text-muted-foreground tabular-nums">
						{profile.role}
						{#if profile.nis}
							· NIS {profile.nis}
						{/if}
					</p>
				</div>
			</div>

			{#if profile.bio}
				<p
					class="mt-4 max-w-2xl px-4 text-sm leading-relaxed whitespace-pre-line text-foreground/90 sm:px-5"
				>
					{profile.bio}
				</p>
			{/if}

			<div
				class="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-dashed border-border/70 px-5 py-3.5 text-sm sm:px-6"
			>
				<span
					class="inline-flex items-center gap-1.5 font-semibold text-foreground tabular-nums"
				>
					<XpIcon class="size-4" />
					{profile.xp} XP
				</span>
				<span
					class="inline-flex items-center gap-1.5 font-semibold text-foreground tabular-nums"
				>
					<StreakIcon state="active" class="size-4" />
					Streak {profile.streakCount} hari
				</span>
				{#each profile.equippedDecorations as dec (dec.decorationSlug)}
					<span
						class="inline-flex items-center gap-1.5 text-xs font-medium text-success-ink"
					>
						<IconAward class="size-3.5" aria-hidden="true" />
						{formatDecorationLabel(dec.decorationSlug)}
					</span>
				{/each}
			</div>
		</section>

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
				<div class="grid gap-3 sm:grid-cols-3">
					<div
						class="elevation-1 flex items-start justify-between gap-3 rounded-2xl border-border bg-card px-5 py-4 [--duo-depth:3px]"
					>
						<div class="min-w-0">
							<p class="text-xs font-medium text-muted-foreground">
								Rata-rata Jurnal
							</p>
							<p
								class="font-display mt-1 truncate text-2xl font-semibold text-foreground tabular-nums"
							>
								{summaries.journals
									? `${Math.round(summaries.journals.averageScore)} poin`
									: '—'}
							</p>
						</div>
						<IconTrendingUp
							class="size-5 shrink-0 text-brand-ink/80"
							stroke={2}
							aria-hidden="true"
						/>
					</div>
					<div
						class="elevation-1 flex items-start justify-between gap-3 rounded-2xl border-border bg-card px-5 py-4 [--duo-depth:3px]"
					>
						<div class="min-w-0">
							<p class="text-xs font-medium text-muted-foreground">
								Hari Sempurna
							</p>
							<p
								class="font-display mt-1 truncate text-2xl font-semibold text-foreground tabular-nums"
							>
								{summaries.journals?.perfectDays ?? '—'}
							</p>
						</div>
						<IconSparkles
							class="size-5 shrink-0 text-warning-ink/80"
							stroke={2}
							aria-hidden="true"
						/>
					</div>
					<div
						class="elevation-1 flex items-start justify-between gap-3 rounded-2xl border-border bg-card px-5 py-4 [--duo-depth:3px]"
					>
						<div class="min-w-0">
							<p class="text-xs font-medium text-muted-foreground">
								Tugas Selesai
							</p>
							<p
								class="font-display mt-1 truncate text-2xl font-semibold text-foreground tabular-nums"
							>
								{summaries.assignments
									? `${summaries.assignments.done}/${summaries.assignments.total}`
									: '—'}
							</p>
							{#if summaries.assignments}
								<p class="mt-0.5 text-xs text-muted-foreground tabular-nums">
									{Math.round(summaries.assignments.completionRate)}% selesai
								</p>
							{/if}
						</div>
						<IconClipboardCheck
							class="size-5 shrink-0 text-success-ink/80"
							stroke={2}
							aria-hidden="true"
						/>
					</div>
				</div>
			</Tabs.Content>

			<Tabs.Content value="achievements">
				{#if achievements.length === 0}
					<Empty.Root
						class="rounded-2xl border border-dashed border-border py-10"
					>
						<Empty.Header>
							<XiRplMascot pose="cozy" size={120} class="h-auto w-30" />
							<Empty.Title>Belum ada pencapaian terbuka</Empty.Title>
						</Empty.Header>
					</Empty.Root>
				{:else}
					<div
						class="elevation-1 divide-y divide-dashed divide-border/70 overflow-hidden rounded-2xl border-border bg-card"
					>
						{#each achievements as item (item.slug)}
							<div
								class={`flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between ${item.unlocked ? '' : 'opacity-70'}`}
							>
								<div class="min-w-0 flex-1 space-y-0.5">
									<div class="flex flex-wrap items-center gap-2">
										<p
											class="font-display text-base font-semibold text-foreground"
										>
											{item.name}
										</p>
										<span class="text-xs font-medium text-muted-foreground">
											{item.tier}
										</span>
									</div>
									<p class="text-sm text-muted-foreground">
										{item.description}
									</p>
								</div>

								<div
									class="flex shrink-0 flex-col items-start gap-1.5 sm:items-end"
								>
									{#if item.unlocked}
										<span
											class="inline-flex items-center gap-1 text-xs font-semibold text-success-ink"
										>
											<IconCheck class="size-3.5" aria-hidden="true" />
											Terbuka
										</span>
									{:else}
										<span
											class="text-xs font-semibold text-muted-foreground tabular-nums"
										>
											+{item.xpReward} XP
										</span>
									{/if}

									{#if isSelf}
										<div class="flex items-center gap-2.5">
											<Progress
												class="w-28"
												value={item.target > 0
													? Math.min(
															100,
															Math.round((item.progress / item.target) * 100),
														)
													: 0}
											/>
											<span
												class="text-muted-foreground text-xs font-medium tabular-nums"
											>
												{item.progress}/{item.target}
											</span>
										</div>
									{:else if item.unlockedAt}
										<span
											class="text-muted-foreground text-xs font-medium tabular-nums"
										>
											Diraih {formatWibShortDate(item.unlockedAt)}
										</span>
									{/if}
								</div>
							</div>
						{/each}
					</div>
				{/if}
			</Tabs.Content>

			{#if xpLogs !== null}
				<Tabs.Content value="xp-logs">
					{#if xpLogs.length === 0}
						<Empty.Root class="border-y border-dashed border-border py-10">
							<Empty.Header>
								<Empty.Media variant="icon"><IconHistory /></Empty.Media>
								<Empty.Title>Belum ada riwayat XP</Empty.Title>
							</Empty.Header>
						</Empty.Root>
					{:else}
						<Table.Root>
							<Table.Header>
								<Table.Row
									class="border-b border-dashed border-border bg-muted/40 hover:bg-muted/40"
								>
									<Table.Head>Sumber</Table.Head>
									<Table.Head>Keterangan</Table.Head>
									<Table.Head>Waktu</Table.Head>
									<Table.Head class="text-right">XP</Table.Head>
								</Table.Row>
							</Table.Header>
							<Table.Body class="divide-y divide-dashed divide-border/60">
								{#each xpLogs as log (log.id)}
									<Table.Row class="transition-colors hover:bg-muted/35">
										<Table.Cell
											class="text-xs font-medium text-muted-foreground"
										>
											{log.sourceType}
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
										<Table.Cell
											class={`text-right text-sm font-semibold tabular-nums ${
												log.amount >= 0 ? 'text-success-ink' : 'text-danger-ink'
											}`}
										>
											{log.amount >= 0 ? `+${log.amount}` : log.amount} XP
										</Table.Cell>
									</Table.Row>
								{/each}
							</Table.Body>
						</Table.Root>
					{/if}
				</Tabs.Content>
			{/if}

			{#if isSelf}
				<Tabs.Content value="decorations">
					{#if decorations.length === 0}
						<Empty.Root
							class="rounded-2xl border border-dashed border-border py-10"
						>
							<Empty.Header>
								<Empty.Media variant="icon"><IconPalette /></Empty.Media>
								<Empty.Title>Belum ada dekorasi</Empty.Title>
							</Empty.Header>
						</Empty.Root>
					{:else}
						<div
							class="elevation-1 grid overflow-hidden rounded-2xl border-border bg-card sm:grid-cols-2"
						>
							{#each decorations as item (item.slug)}
								<div
									class={`flex items-center justify-between gap-4 border-b border-dashed border-border/70 px-5 py-4 sm:odd:border-r sm:odd:border-border/70 ${item.owned ? '' : 'opacity-65'}`}
								>
									<div class="min-w-0 flex-1 space-y-0.5">
										<p class="text-xs font-medium text-muted-foreground">
											{DECORATION_TYPE_LABEL[item.type]}
											{#if item.isEquipped}
												·
												<span class="text-success-ink font-semibold"
													>Dipakai</span
												>
											{:else if item.owned}
												· Dimiliki
											{:else}
												· Terkunci
											{/if}
										</p>
										<p
											class="font-display text-base font-semibold text-foreground"
										>
											{item.name}
										</p>
										<p class="text-xs text-muted-foreground">
											{item.owned ? item.description : item.unlockHint}
										</p>
									</div>
									<Button
										variant={item.isEquipped ? 'outline' : 'default'}
										size="sm"
										class="shrink-0"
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
								</div>
							{/each}
						</div>
					{/if}
				</Tabs.Content>
			{/if}

			{#if summaries.treasury}
				<Tabs.Content value="treasury">
					<div class="grid gap-3 sm:grid-cols-3">
						<div
							class="elevation-1 flex items-start justify-between gap-3 rounded-2xl border-border bg-card px-5 py-4 [--duo-depth:3px]"
						>
							<div class="min-w-0">
								<p class="text-xs font-medium text-muted-foreground">
									Minggu Tunggakan
								</p>
								<p
									class="font-display mt-1 truncate text-2xl font-semibold text-foreground tabular-nums"
								>
									{summaries.treasury.unpaidWeeks} minggu
								</p>
							</div>
							<IconClock
								class="size-5 shrink-0 text-muted-foreground"
								stroke={2}
								aria-hidden="true"
							/>
						</div>
						<div
							class="elevation-1 flex items-start justify-between gap-3 rounded-2xl border-border bg-card px-5 py-4 [--duo-depth:3px]"
						>
							<div class="min-w-0">
								<p class="text-xs font-medium text-muted-foreground">
									Total Tunggakan
								</p>
								<p
									class="font-display mt-1 truncate text-2xl font-semibold text-danger-ink tabular-nums"
								>
									{formatRupiah(summaries.treasury.totalOwed)}
								</p>
							</div>
							<IconAlertCircle
								class="size-5 shrink-0 text-danger-ink/80"
								stroke={2}
								aria-hidden="true"
							/>
						</div>
						<div
							class="elevation-1 flex items-start justify-between gap-3 rounded-2xl border-border bg-card px-5 py-4 [--duo-depth:3px]"
						>
							<div class="min-w-0">
								<p class="text-xs font-medium text-muted-foreground">
									Saldo Lebih
								</p>
								<p
									class="font-display mt-1 truncate text-2xl font-semibold text-success-ink tabular-nums"
								>
									{formatRupiah(summaries.treasury.creditBalance)}
								</p>
							</div>
							<IconWallet
								class="size-5 shrink-0 text-success-ink/80"
								stroke={2}
								aria-hidden="true"
							/>
						</div>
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
