<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import Seo from '#lib/components/shared/Seo.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import FeaturedMedals from '#lib/features/profile/FeaturedMedals.svelte';
	import MedalsDrawer from '#lib/features/profile/MedalsDrawer.svelte';
	import ProfileHeader from '#lib/features/profile/ProfileHeader.svelte';
	import ProfileStats from '#lib/features/profile/ProfileStats.svelte';
	import ProfileSummary from '#lib/features/profile/ProfileSummary.svelte';
	import RecentlyEarned from '#lib/features/profile/RecentlyEarned.svelte';
	import type {
		AchievementItem,
		BadgeItem,
		UserProfile,
		UserSummary,
		XpLogItem,
	} from '#lib/features/profile/types.js';
	import XpHistoryDrawer from '#lib/features/profile/XpHistoryDrawer.svelte';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { can } from '#lib/utils/permissions.js';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';

	type VisibilityKey =
		| 'featuredMedals'
		| 'featuredBadges'
		| 'recentlyEarned'
		| 'journals'
		| 'assignments';

	type VisibilityMap = Record<VisibilityKey, boolean>;

	const XP_PAGE_LIMIT = 20;

	const DEFAULT_VISIBILITY: VisibilityMap = {
		featuredMedals: true,
		featuredBadges: true,
		recentlyEarned: true,
		journals: true,
		assignments: true,
	};

	const auth = getAuthContext();

	let profile = $state<UserProfile | null>(null);
	let summaries = $state<UserSummary>({});
	let achievements = $state<AchievementItem[]>([]);
	let badges = $state<BadgeItem[]>([]);
	let xpLogs = $state<XpLogItem[] | null>(null);
	let xpPage = $state(1);
	let xpHasMore = $state(false);
	let xpLoadingMore = $state(false);
	let loading = $state(true);
	let error = $state<string | null>(null);

	let medalsDrawerOpen = $state(false);
	let xpDrawerOpen = $state(false);

	let targetUsername = $derived(page.params.username ?? '');
	let isSelf = $derived(
		Boolean(auth.user && profile && auth.user.id === profile.id),
	);
	let isStudentProfile = $derived(profile?.role === 'student');
	let canManageUser = $derived(
		can(auth.user?.role, auth.user?.effectivePermissions, 'users.update') ||
			can(
				auth.user?.role,
				auth.user?.effectivePermissions,
				'users.permissions.update',
			) ||
			can(
				auth.user?.role,
				auth.user?.effectivePermissions,
				'users.sessions.manage',
			),
	);
	let unlockedMedalCount = $derived(
		achievements.filter((item) => item.unlocked).length,
	);
	let visibility = $derived<VisibilityMap>({
		...DEFAULT_VISIBILITY,
		...(profile?.profileVisibility ?? {}),
	});

	function handleBack() {
		if (typeof window !== 'undefined' && window.history.length > 1) {
			window.history.back();
			return;
		}
		void goto('/members');
	}

	async function load(username: string) {
		if (!username) return;
		loading = true;
		error = null;
		summaries = {};
		achievements = [];
		badges = [];
		xpLogs = null;
		xpPage = 1;
		xpHasMore = false;
		try {
			const profileRes = await api.users({ id: username }).get();
			profile = unwrapApi(profileRes).data;
			const isStudent = profile.role === 'student';

			const [
				journalsRes,
				assignmentsRes,
				treasuryRes,
				achievementsRes,
				badgesRes,
				xpRes,
			] = await Promise.allSettled([
				isStudent
					? api.users({ id: username }).journals.summary.get()
					: Promise.reject('skip'),
				isStudent
					? api.users({ id: username }).works.summary.get()
					: Promise.reject('skip'),
				isStudent
					? api.users({ id: username }).treasury.dues.get()
					: Promise.reject('skip'),
				api.users({ id: username }).gamification.achievements.get(),
				api.users({ id: username }).gamification.badges.get(),
				api.users({ id: username }).gamification['xp-logs'].get({
					query: { page: 1, limit: XP_PAGE_LIMIT },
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
			if (badgesRes.status === 'fulfilled') {
				try {
					badges = unwrapApi(badgesRes.value).data;
				} catch {
					badges = [];
				}
			}
			if (xpRes.status === 'fulfilled') {
				try {
					const payload = unwrapApi(xpRes.value);
					xpLogs = payload.data;
					xpPage = payload.meta?.page ?? 1;
					xpHasMore = payload.meta
						? payload.meta.page < payload.meta.totalPages
						: false;
				} catch {
					xpLogs = null;
					xpHasMore = false;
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

	async function loadMoreXpLogs() {
		if (!targetUsername || xpLoadingMore || !xpHasMore) return;
		xpLoadingMore = true;
		try {
			const nextPage = xpPage + 1;
			const payload = unwrapApi(
				await api.users({ id: targetUsername }).gamification['xp-logs'].get({
					query: { page: nextPage, limit: XP_PAGE_LIMIT },
				}),
			);
			const existing = xpLogs ?? [];
			const seen = new Set(existing.map((entry) => entry.id));
			const appended = payload.data.filter((entry) => !seen.has(entry.id));
			xpLogs = [...existing, ...appended];
			xpPage = payload.meta?.page ?? nextPage;
			xpHasMore = payload.meta
				? payload.meta.page < payload.meta.totalPages
				: false;
		} catch (err) {
			if (err instanceof ApiError && err.status === 403) {
				xpHasMore = false;
				return;
			}
			toast.error(
				err instanceof ApiError
					? err.message
					: 'Gagal memuat riwayat XP lainnya.',
			);
		} finally {
			xpLoadingMore = false;
		}
	}

	async function handleToggleVisibility(key: VisibilityKey) {
		if (!profile || !isSelf) return;
		const previous = { ...visibility };
		const next: VisibilityMap = {
			...previous,
			[key]: !previous[key],
		};

		profile = {
			...profile,
			profileVisibility: next,
		};

		try {
			unwrapApi(
				await api.users.me.patch({
					profileVisibility: next,
				}),
			);
			toast.success(
				next[key]
					? 'Bagian ini kini tampil ke publik.'
					: 'Bagian ini disembunyikan dari publik.',
			);
		} catch (err) {
			if (profile) {
				profile = {
					...profile,
					profileVisibility: previous,
				};
			}
			toast.error(
				err instanceof ApiError
					? err.message
					: 'Gagal memperbarui visibilitas profil.',
			);
		}
	}

	function handleFeaturedSaved(slugs: (string | null)[]) {
		if (!profile) return;
		profile = {
			...profile,
			featuredAchievements: slugs,
		};
	}

	function handleFeaturedBadgesSaved(slugs: (string | null)[]) {
		if (!profile) return;
		profile = {
			...profile,
			featuredBadges: slugs,
		};
	}

	function openEditor(section: 'profile' | 'avatar' | 'banner' | 'frame') {
		void goto(
			section === 'profile'
				? '/settings/profile'
				: `/settings/profile?section=${section}`,
		);
	}

	$effect(() => {
		void load(targetUsername);
	});
</script>

<Seo
	title={profile?.displayName ?? 'Profil'}
	description={profile?.bio?.trim() ||
		'Profil anggota kelas XI RPL SMK N 1 Kandeman.'}
	image={profile?.avatarUrl ?? undefined}
	type="profile"
	noindex
/>

<div class="flex w-full flex-col gap-6 pb-8">
	{#if loading && !profile}
		<div
			class="flex flex-col gap-6"
			role="status"
			aria-label="Memuat profil pengguna"
		>
			<div>
				<Skeleton
					class="h-28 w-full rounded-none sm:h-36 md:h-44 lg:h-52 xl:h-60"
				/>
				<div class="mx-auto w-full max-w-360 px-4 sm:px-6 lg:px-8">
					<Skeleton
						class="-mt-12 size-24 rounded-full border-4 border-background sm:-mt-14 sm:size-28"
					/>
					<div class="mt-3 space-y-2">
						<Skeleton class="h-7 w-48 rounded-lg" />
						<Skeleton class="h-4 w-36 rounded-lg" />
						<Skeleton class="h-4 w-72 max-w-full rounded-lg" />
					</div>
				</div>
			</div>
			<div
				class="mx-auto flex w-full max-w-360 flex-col gap-6 px-4 sm:px-6 lg:px-8"
			>
				<Skeleton class="h-16 w-full rounded-xl" />
				<div
					class="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start lg:gap-10"
				>
					<div class="grid grid-cols-3 gap-4 py-2 lg:col-span-5 xl:col-span-5">
						{#each [1, 2, 3, 4, 5, 6] as slot (slot)}
							<div class="flex flex-col items-center gap-2">
								<Skeleton class="size-12 rounded-full sm:size-14" />
								<Skeleton class="h-3 w-16 rounded" />
							</div>
						{/each}
					</div>
					<div class="space-y-3 lg:col-span-7 xl:col-span-7">
						<Skeleton class="h-5 w-36 rounded" />
						<Skeleton class="h-12 w-full rounded-lg" />
						<Skeleton class="h-12 w-full rounded-lg" />
						<Skeleton class="mt-4 h-5 w-28 rounded" />
						<Skeleton class="h-16 w-full rounded-lg" />
					</div>
				</div>
			</div>
		</div>
	{:else if error}
		<div class="mx-auto w-full max-w-360 px-4 pt-6 sm:px-6 lg:px-8">
			<Alert.Root variant="destructive">
				<Alert.Description>{error}</Alert.Description>
			</Alert.Root>
		</div>
	{:else if profile}
		<ProfileHeader
			{profile}
			{isSelf}
			onBack={handleBack}
			onEdit={isSelf ? () => openEditor('profile') : undefined}
			onEditPhoto={isSelf ? () => openEditor('avatar') : undefined}
			manageHref={canManageUser
				? `/u/${encodeURIComponent(profile.username)}/manage`
				: undefined}
		/>

		<div
			class="mx-auto flex w-full max-w-360 flex-col gap-6 px-4 sm:px-6 lg:px-8"
		>
			{#if isStudentProfile}
				<ProfileStats
					{profile}
					assignmentSummary={summaries.assignments ?? null}
					{unlockedMedalCount}
				/>
			{/if}

			<div
				class="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch lg:gap-10"
			>
				<div class="lg:col-span-5 xl:col-span-5">
					<FeaturedMedals
						{achievements}
						{badges}
						featuredSlugs={profile.featuredAchievements ?? null}
						featuredBadgeSlugs={profile.featuredBadges ?? null}
						{isSelf}
						isVisible={visibility.featuredMedals}
						isBadgesVisible={visibility.featuredBadges}
						onToggleVisibility={isSelf
							? () => handleToggleVisibility('featuredMedals')
							: undefined}
						onToggleBadgesVisibility={isSelf
							? () => handleToggleVisibility('featuredBadges')
							: undefined}
						onViewAll={() => (medalsDrawerOpen = true)}
					/>
				</div>

				<div class="flex flex-col gap-8 lg:col-span-7 xl:col-span-7">
					<RecentlyEarned
						{xpLogs}
						{achievements}
						{isSelf}
						xpLogsAvailable={xpLogs !== null}
						isVisible={visibility.recentlyEarned}
						onToggleVisibility={isSelf
							? () => handleToggleVisibility('recentlyEarned')
							: undefined}
						onViewXpHistory={isSelf && xpLogs !== null
							? () => (xpDrawerOpen = true)
							: undefined}
					/>

					{#if isStudentProfile}
						<ProfileSummary
							journalSummary={summaries.journals ?? null}
							assignmentSummary={summaries.assignments ?? null}
							treasurySummary={summaries.treasury ?? null}
							{isSelf}
							journalsVisible={visibility.journals}
							assignmentsVisible={visibility.assignments}
							onToggleVisibility={isSelf ? handleToggleVisibility : undefined}
						/>
					{/if}
				</div>
			</div>
		</div>

		<MedalsDrawer
			bind:open={medalsDrawerOpen}
			{achievements}
			{badges}
			{isSelf}
			featuredSlugs={profile.featuredAchievements ?? null}
			featuredBadgeSlugs={profile.featuredBadges ?? null}
			onFeaturedSaved={isSelf ? handleFeaturedSaved : undefined}
			onFeaturedBadgesSaved={isSelf ? handleFeaturedBadgesSaved : undefined}
		/>

		{#if xpLogs !== null}
			<XpHistoryDrawer
				bind:open={xpDrawerOpen}
				{xpLogs}
				loading={xpLoadingMore}
				hasMore={xpHasMore}
				onLoadMore={loadMoreXpLogs}
			/>
		{/if}
	{/if}
</div>
