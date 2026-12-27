<script lang="ts">
	import IconAward from '@tabler/icons-svelte-runes/icons/award';
	import IconCheck from '@tabler/icons-svelte-runes/icons/check';
	import IconChevronLeft from '@tabler/icons-svelte-runes/icons/chevron-left';
	import IconChevronRight from '@tabler/icons-svelte-runes/icons/chevron-right';
	import IconX from '@tabler/icons-svelte-runes/icons/x';
	import { toast } from 'svelte-sonner';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import CatalogBadge from '#lib/components/shared/CatalogBadge.svelte';
	import LencanaBadge from '#lib/components/shared/LencanaBadge.svelte';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import { Progress } from '#lib/components/ui/progress/index.js';
	import * as Sheet from '#lib/components/ui/sheet/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import { IsMobile } from '#lib/hooks/is-mobile.svelte.js';
	import { cn } from '#lib/utils/cn.js';
	import { formatWibShortDate } from '#lib/utils/format.js';
	import {
		deriveAchievementFamily,
		groupAchievementsByFamily,
	} from './achievement-groups.js';
	import { getAchievementTierStyle } from './decorations.js';
	import type { AchievementItem, BadgeItem } from './types.js';

	type MedalFilter = 'all' | 'unlocked' | 'locked';
	type DrawerSection = 'achievements' | 'badges';

	const MAX_FEATURED = 9;
	const MAX_FEATURED_BADGES = 6;
	const TIER_PRIORITY: Record<string, number> = {
		gold: 0,
		silver: 1,
		bronze: 2,
	};

	let {
		open = $bindable(false),
		achievements,
		badges = [],
		isSelf,
		featuredSlugs = null,
		featuredBadgeSlugs = null,
		onFeaturedSaved,
		onFeaturedBadgesSaved,
	}: {
		open?: boolean;
		achievements: AchievementItem[];
		badges?: readonly BadgeItem[];
		isSelf: boolean;
		featuredSlugs?: readonly (string | null)[] | null;
		featuredBadgeSlugs?: readonly (string | null)[] | null;
		onFeaturedSaved?: (slugs: (string | null)[]) => void;
		onFeaturedBadgesSaved?: (slugs: (string | null)[]) => void;
	} = $props();

	const isMobile = new IsMobile();
	let activeSection = $state<DrawerSection>('achievements');
	let filter = $state<MedalFilter>('all');
	let selectedSlots = $state<(string | null)[]>(
		Array.from({ length: MAX_FEATURED }, () => null),
	);
	let selectedBadgeSlots = $state<(string | null)[]>(
		Array.from({ length: MAX_FEATURED_BADGES }, () => null),
	);
	let savingFeatured = $state(false);
	let savingFeaturedBadges = $state(false);
	let featuredSaveSeq = 0;
	let badgeSaveSeq = 0;
	let featuredSaveTimer: ReturnType<typeof setTimeout> | null = null;
	let badgeSaveTimer: ReturnType<typeof setTimeout> | null = null;
	let lastOpenedState = $state(false);

	// Pointer Events drag-and-drop state (mouse + touch)
	let dragIndex = $state<number | null>(null);
	let hoverIndex = $state<number | null>(null);
	let dragStartX = $state(0);
	let dragStartY = $state(0);
	let dragOffsetX = $state(0);
	let dragOffsetY = $state(0);
	let lastDroppedIndex = $state<number | null>(null);
	let dropTimer: ReturnType<typeof setTimeout> | null = null;

	function computeInitialSlots(): (string | null)[] {
		const unlockedSet = new Set(
			achievements.filter((a) => a.unlocked).map((a) => a.slug),
		);
		const slots: (string | null)[] = Array.from(
			{ length: MAX_FEATURED },
			() => null,
		);
		if (featuredSlugs !== null && featuredSlugs !== undefined) {
			const seen = new Set<string>();
			for (let i = 0; i < Math.min(MAX_FEATURED, featuredSlugs.length); i++) {
				const slug = featuredSlugs[i];
				if (!slug || !unlockedSet.has(slug) || seen.has(slug)) continue;
				seen.add(slug);
				slots[i] = slug;
			}
			return slots;
		}
		const defaults = achievements
			.filter((a) => a.unlocked)
			.sort((a, b) => {
				const tierA = TIER_PRIORITY[a.tier.toLowerCase()] ?? 3;
				const tierB = TIER_PRIORITY[b.tier.toLowerCase()] ?? 3;
				if (tierA !== tierB) return tierA - tierB;
				const timeA = a.unlockedAt ? new Date(a.unlockedAt).getTime() : 0;
				const timeB = b.unlockedAt ? new Date(b.unlockedAt).getTime() : 0;
				if (timeB !== timeA) return timeB - timeA;
				return a.name.localeCompare(b.name);
			})
			.slice(0, MAX_FEATURED);
		for (let i = 0; i < defaults.length; i++) {
			slots[i] = defaults[i].slug;
		}
		return slots;
	}

	function computeInitialBadgeSlots(): (string | null)[] {
		const awardedSet = new Set(
			badges.filter((b) => b.awarded).map((b) => b.slug),
		);
		const slots: (string | null)[] = Array.from(
			{ length: MAX_FEATURED_BADGES },
			() => null,
		);
		if (featuredBadgeSlugs !== null && featuredBadgeSlugs !== undefined) {
			const seen = new Set<string>();
			for (
				let i = 0;
				i < Math.min(MAX_FEATURED_BADGES, featuredBadgeSlugs.length);
				i++
			) {
				const slug = featuredBadgeSlugs[i];
				if (!slug || !awardedSet.has(slug) || seen.has(slug)) continue;
				seen.add(slug);
				slots[i] = slug;
			}
			return slots;
		}
		const defaults = badges
			.filter((b) => b.awarded)
			.slice(0, MAX_FEATURED_BADGES);
		for (let i = 0; i < defaults.length; i++) {
			slots[i] = defaults[i].slug;
		}
		return slots;
	}

	$effect(() => {
		if (open && !lastOpenedState) {
			selectedSlots = computeInitialSlots();
			selectedBadgeSlots = computeInitialBadgeSlots();
			resetDragState();
		}
		lastOpenedState = open;
	});

	$effect(() => {
		return () => {
			if (dropTimer) clearTimeout(dropTimer);
			if (featuredSaveTimer) clearTimeout(featuredSaveTimer);
			if (badgeSaveTimer) clearTimeout(badgeSaveTimer);
		};
	});

	let achievementGroups = $derived(groupAchievementsByFamily(achievements));
	let visibleGroups = $derived(
		isSelf
			? achievementGroups
			: achievementGroups.filter((group) => group.highestUnlockedTier !== null),
	);
	let unlockedCount = $derived(
		visibleGroups.filter((group) => group.highestUnlockedTier !== null).length,
	);
	let lockedCount = $derived(visibleGroups.length - unlockedCount);
	let visibleAchievements = $derived(
		visibleGroups.map((group) => group.highestUnlockedTier ?? group.tiers[0]),
	);

	let achievementsBySlug = $derived(
		new Map(achievements.map((item) => [item.slug, item])),
	);
	let groupByFamily = $derived(
		new Map(achievementGroups.map((group) => [group.family, group])),
	);

	let previewSlots = $derived.by(() => {
		const seenFamilies = new Set<string>();
		return Array.from({ length: MAX_FEATURED }, (_, index) => {
			const slug = selectedSlots[index];
			const rawItem = slug ? (achievementsBySlug.get(slug) ?? null) : null;
			if (!rawItem) {
				return { index, item: null, tier: null };
			}
			const family = deriveAchievementFamily(rawItem);
			if (seenFamilies.has(family)) {
				return { index, item: null, tier: null };
			}
			seenFamilies.add(family);
			const group = groupByFamily.get(family);
			const item = group?.highestUnlockedTier ?? rawItem;
			return {
				index,
				item,
				tier: getAchievementTierStyle(item.tier),
			};
		});
	});

	let selectedCount = $derived(selectedSlots.filter(Boolean).length);
	let selectedSet = $derived(
		new Set(selectedSlots.filter((slug): slug is string => slug !== null)),
	);

	let visibleBadges = $derived(
		isSelf ? badges : badges.filter((item) => item.awarded),
	);
	let badgesBySlug = $derived(new Map(badges.map((item) => [item.slug, item])));
	let previewBadgeSlots = $derived(
		Array.from({ length: MAX_FEATURED_BADGES }, (_, index) => {
			const slug = selectedBadgeSlots[index];
			return {
				index,
				item: slug ? (badgesBySlug.get(slug) ?? null) : null,
			};
		}),
	);
	let selectedBadgeCount = $derived(selectedBadgeSlots.filter(Boolean).length);
	let selectedBadgeSet = $derived(
		new Set(selectedBadgeSlots.filter((slug): slug is string => slug !== null)),
	);
	let awardedBadgeCount = $derived(
		visibleBadges.filter((item) => item.awarded).length,
	);
	let lockedBadgeCount = $derived(visibleBadges.length - awardedBadgeCount);
	let filteredBadges = $derived(
		visibleBadges.filter((item) => {
			if (filter === 'unlocked') return item.awarded;
			if (filter === 'locked') return isSelf && !item.awarded;
			return true;
		}),
	);

	let filteredRows = $derived(
		visibleGroups
			.filter((group) => {
				const isUnlocked = group.highestUnlockedTier !== null;
				if (filter === 'unlocked') return isUnlocked;
				if (filter === 'locked') return isSelf && !isUnlocked;
				return true;
			})
			.map((group) => {
				const item = group.highestUnlockedTier ?? group.tiers[0];
				const isSelected = group.tiers.some((t) => selectedSet.has(t.slug));
				const progressItem = group.nextLockedTier ?? item;
				return {
					item,
					group,
					isSelected,
					tier: getAchievementTierStyle(item.tier),
					familyProgress: group.totalCount > 1 ? group.progressLabel : null,
					percent:
						progressItem.target > 0
							? Math.min(
									100,
									Math.round(
										(progressItem.progress / progressItem.target) * 100,
									),
								)
							: 0,
				};
			}),
	);

	function toggleFeatured(slug: string) {
		const targetItem = achievementsBySlug.get(slug);
		const targetFamily = targetItem
			? deriveAchievementFamily(targetItem)
			: null;
		const existingIndex = selectedSlots.findIndex((slotSlug) => {
			if (!slotSlug) return false;
			if (slotSlug === slug) return true;
			if (!targetFamily) return false;
			const slotItem = achievementsBySlug.get(slotSlug);
			return slotItem
				? deriveAchievementFamily(slotItem) === targetFamily
				: false;
		});
		if (existingIndex !== -1) {
			const next = [...selectedSlots];
			next[existingIndex] = null;
			selectedSlots = next;
			scheduleSaveFeaturedMedals();
			return;
		}
		const emptyIndex = selectedSlots.indexOf(null);
		if (emptyIndex === -1) {
			toast.error(`Maksimal ${MAX_FEATURED} pencapaian.`);
			return;
		}
		const next = [...selectedSlots];
		next[emptyIndex] = slug;
		selectedSlots = next;
		triggerDropFeedback(emptyIndex);
		scheduleSaveFeaturedMedals();
	}

	function triggerDropFeedback(index: number) {
		if (dropTimer) clearTimeout(dropTimer);
		lastDroppedIndex = index;
		dropTimer = setTimeout(() => {
			lastDroppedIndex = null;
			dropTimer = null;
		}, 320);
	}

	function resetDragState() {
		dragIndex = null;
		hoverIndex = null;
		dragOffsetX = 0;
		dragOffsetY = 0;
	}

	function handleSlotPointerDown(event: PointerEvent, index: number) {
		if (savingFeatured) return;
		if (!selectedSlots[index]) return;
		if (event.button !== 0 && event.pointerType === 'mouse') return;
		if ((event.target as HTMLElement | null)?.closest('button[data-remove]')) {
			return;
		}
		const target = event.currentTarget as HTMLElement;
		target.setPointerCapture?.(event.pointerId);
		dragIndex = index;
		hoverIndex = index;
		dragStartX = event.clientX;
		dragStartY = event.clientY;
		dragOffsetX = 0;
		dragOffsetY = 0;
	}

	function handleSlotPointerMove(event: PointerEvent) {
		if (dragIndex === null) return;
		dragOffsetX = event.clientX - dragStartX;
		dragOffsetY = event.clientY - dragStartY;

		const hit = document
			.elementFromPoint(event.clientX, event.clientY)
			?.closest('[data-slot-index]') as HTMLElement | null;
		const parsed = hit?.dataset.slotIndex;
		if (parsed !== undefined) {
			const nextIndex = Number.parseInt(parsed, 10);
			if (
				Number.isInteger(nextIndex) &&
				nextIndex >= 0 &&
				nextIndex < MAX_FEATURED
			) {
				hoverIndex = nextIndex;
			}
		} else {
			hoverIndex = null;
		}
	}

	function handleSlotPointerUp(event: PointerEvent) {
		if (dragIndex === null) return;
		const target = event.currentTarget as HTMLElement;
		if (target.hasPointerCapture?.(event.pointerId)) {
			target.releasePointerCapture(event.pointerId);
		}

		const from = dragIndex;
		const to = hoverIndex;
		resetDragState();

		if (to === null || to === from) return;
		const next = [...selectedSlots];
		const temp = next[from];
		next[from] = next[to];
		next[to] = temp;
		selectedSlots = next;
		triggerDropFeedback(to);
		scheduleSaveFeaturedMedals();
	}

	function handleSlotPointerCancel(event: PointerEvent) {
		if (dragIndex === null) return;
		const target = event.currentTarget as HTMLElement;
		if (target.hasPointerCapture?.(event.pointerId)) {
			target.releasePointerCapture(event.pointerId);
		}
		resetDragState();
	}

	function handleSlotKeyDown(event: KeyboardEvent, index: number) {
		if (!selectedSlots[index]) return;
		let targetIndex = -1;
		if (event.key === 'ArrowLeft') targetIndex = index - 1;
		else if (event.key === 'ArrowRight') targetIndex = index + 1;
		else if (event.key === 'ArrowUp') targetIndex = index - 3;
		else if (event.key === 'ArrowDown') targetIndex = index + 3;
		else return;

		if (targetIndex < 0 || targetIndex >= MAX_FEATURED) return;
		event.preventDefault();
		const next = [...selectedSlots];
		const temp = next[index];
		next[index] = next[targetIndex];
		next[targetIndex] = temp;
		selectedSlots = next;
		triggerDropFeedback(targetIndex);
		scheduleSaveFeaturedMedals();
		queueMicrotask(() => {
			const nextEl = document.querySelector<HTMLElement>(
				`[data-slot-index="${targetIndex}"]`,
			);
			nextEl?.focus();
		});
	}

	function scheduleSaveFeaturedMedals() {
		if (featuredSaveTimer) clearTimeout(featuredSaveTimer);
		featuredSaveTimer = setTimeout(() => {
			featuredSaveTimer = null;
			void saveFeaturedMedals();
		}, 200);
	}

	async function saveFeaturedMedals() {
		const seq = ++featuredSaveSeq;
		const payload = [...selectedSlots];
		savingFeatured = true;
		try {
			unwrapApi(
				await api.users.me.patch({
					featuredAchievements: payload,
				} as Parameters<typeof api.users.me.patch>[0]),
			);
			if (seq === featuredSaveSeq) {
				onFeaturedSaved?.(payload);
			}
		} catch (err) {
			if (seq === featuredSaveSeq) {
				toast.error(
					err instanceof ApiError
						? err.message
						: 'Gagal menyimpan pilihan pencapaian.',
				);
			}
		} finally {
			if (seq === featuredSaveSeq) {
				savingFeatured = false;
			}
		}
	}

	function toggleFeaturedBadge(slug: string) {
		const existingIndex = selectedBadgeSlots.indexOf(slug);
		if (existingIndex !== -1) {
			const next = [...selectedBadgeSlots];
			next[existingIndex] = null;
			selectedBadgeSlots = next;
			scheduleSaveFeaturedBadges();
			return;
		}
		const emptyIndex = selectedBadgeSlots.indexOf(null);
		if (emptyIndex === -1) {
			toast.error(`Maksimal ${MAX_FEATURED_BADGES} lencana ditampilkan.`);
			return;
		}
		const next = [...selectedBadgeSlots];
		next[emptyIndex] = slug;
		selectedBadgeSlots = next;
		scheduleSaveFeaturedBadges();
	}

	function moveFeaturedBadge(index: number, direction: -1 | 1) {
		const target = index + direction;
		if (target < 0 || target >= MAX_FEATURED_BADGES) return;
		const next = [...selectedBadgeSlots];
		const temp = next[index];
		next[index] = next[target];
		next[target] = temp;
		selectedBadgeSlots = next;
		scheduleSaveFeaturedBadges();
	}

	function scheduleSaveFeaturedBadges() {
		if (badgeSaveTimer) clearTimeout(badgeSaveTimer);
		badgeSaveTimer = setTimeout(() => {
			badgeSaveTimer = null;
			void saveFeaturedBadges();
		}, 200);
	}

	async function saveFeaturedBadges() {
		const seq = ++badgeSaveSeq;
		const payload = [...selectedBadgeSlots];
		savingFeaturedBadges = true;
		try {
			unwrapApi(
				await api.users.me.patch({
					featuredBadges: payload,
				} as Parameters<typeof api.users.me.patch>[0]),
			);
			if (seq === badgeSaveSeq) {
				onFeaturedBadgesSaved?.(payload);
			}
		} catch (err) {
			if (seq === badgeSaveSeq) {
				toast.error(
					err instanceof ApiError
						? err.message
						: 'Gagal menyimpan pilihan lencana.',
				);
			}
		} finally {
			if (seq === badgeSaveSeq) {
				savingFeaturedBadges = false;
			}
		}
	}
</script>

{#snippet medalsBody()}
	<div class="mb-4 flex items-center gap-2">
		<button
			type="button"
			onclick={() => {
				activeSection = 'achievements';
				filter = 'all';
			}}
			aria-pressed={activeSection === 'achievements'}
			class={cn(
				'rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
				activeSection === 'achievements'
					? 'border-brand bg-brand-soft/60 text-brand-ink'
					: 'border-border text-muted-foreground hover:border-foreground/30',
			)}
		>
			Pencapaian ({unlockedCount}/{visibleAchievements.length})
		</button>
		<button
			type="button"
			onclick={() => {
				activeSection = 'badges';
				filter = 'all';
			}}
			aria-pressed={activeSection === 'badges'}
			class={cn(
				'rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
				activeSection === 'badges'
					? 'border-brand bg-brand-soft/60 text-brand-ink'
					: 'border-border text-muted-foreground hover:border-foreground/30',
			)}
		>
			Lencana ({awardedBadgeCount}/{visibleBadges.length})
		</button>
	</div>

	{#if activeSection === 'badges'}
		<div class="flex flex-col gap-4">
			{#if isSelf}
				<div
					class="flex flex-col gap-3 rounded-2xl border border-border bg-muted/30 p-3.5"
				>
					<div class="flex items-center justify-between gap-2">
						<div>
							<p class="text-xs font-semibold text-foreground">
								Lencana Pilihan
							</p>
							<p class="text-xs text-muted-foreground tabular-nums">
								{selectedBadgeCount}/{MAX_FEATURED_BADGES} dipilih
							</p>
						</div>
						{#if savingFeaturedBadges}
							<span
								class="inline-flex items-center gap-1.5 text-xs text-muted-foreground"
							>
								<Spinner class="size-3.5" />
								Menyimpan...
							</span>
						{/if}
					</div>

					<ol
						class="grid grid-cols-3 gap-2.5"
						aria-label={`Pratinjau ${MAX_FEATURED_BADGES} lencana pilihan`}
					>
						{#each previewBadgeSlots as slot (slot.index)}
							{#if slot.item}
								<li
									class="relative flex flex-col items-center gap-1.5 rounded-2xl border border-border bg-card p-2.5 text-center"
								>
									<span
										class="absolute top-1.5 left-2 text-xs font-semibold tabular-nums text-muted-foreground/75"
										aria-hidden="true"
									>
										{slot.index + 1}
									</span>
									<button
										type="button"
										aria-label={`Hapus ${slot.item.name} dari lencana pilihan`}
										disabled={savingFeaturedBadges}
										onclick={() => {
											if (slot.item) toggleFeaturedBadge(slot.item.slug);
										}}
										class="absolute top-1 right-1 flex size-5 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
									>
										<IconX class="size-3" stroke={2.25} />
									</button>
									<CatalogBadge
										slug={slot.item.slug}
										category={slot.item.category}
										class="mt-1 size-12"
									/>
									<span
										class="line-clamp-1 w-full text-xs font-medium text-foreground"
									>
										{slot.item.name}
									</span>
									<div class="flex items-center gap-1">
										<button
											type="button"
											disabled={savingFeaturedBadges || slot.index === 0}
											aria-label={`Geser ${slot.item.name} ke kiri`}
											onclick={() => moveFeaturedBadge(slot.index, -1)}
											class="inline-flex size-6 items-center justify-center rounded-md border border-border text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-40"
										>
											<IconChevronLeft class="size-3.5" />
										</button>
										<button
											type="button"
											disabled={savingFeaturedBadges ||
												slot.index === MAX_FEATURED_BADGES - 1}
											aria-label={`Geser ${slot.item.name} ke kanan`}
											onclick={() => moveFeaturedBadge(slot.index, 1)}
											class="inline-flex size-6 items-center justify-center rounded-md border border-border text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-40"
										>
											<IconChevronRight class="size-3.5" />
										</button>
									</div>
								</li>
							{:else}
								<li
									aria-label={`Slot lencana kosong ${slot.index + 1}`}
									class="flex min-h-30 flex-col items-center justify-center rounded-2xl border border-dashed border-border/80 text-xs font-medium tabular-nums text-muted-foreground"
								>
									{slot.index + 1}
								</li>
							{/if}
						{/each}
					</ol>
				</div>
			{/if}

			<fieldset
				class="flex flex-wrap items-center gap-2"
				aria-label="Filter lencana"
			>
				<button
					type="button"
					onclick={() => (filter = 'all')}
					aria-pressed={filter === 'all'}
					class={cn(
						'rounded-full border px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
						filter === 'all'
							? 'border-brand bg-brand-soft/50 text-brand-ink'
							: 'border-border text-muted-foreground hover:border-foreground/30',
					)}
				>
					Semua ({visibleBadges.length})
				</button>
				<button
					type="button"
					onclick={() => (filter = 'unlocked')}
					aria-pressed={filter === 'unlocked'}
					class={cn(
						'rounded-full border px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
						filter === 'unlocked'
							? 'border-brand bg-brand-soft/50 text-brand-ink'
							: 'border-border text-muted-foreground hover:border-foreground/30',
					)}
				>
					Terbuka ({awardedBadgeCount})
				</button>
				{#if isSelf}
					<button
						type="button"
						onclick={() => (filter = 'locked')}
						aria-pressed={filter === 'locked'}
						class={cn(
							'rounded-full border px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
							filter === 'locked'
								? 'border-brand bg-brand-soft/50 text-brand-ink'
								: 'border-border text-muted-foreground hover:border-foreground/30',
						)}
					>
						Terkunci ({lockedBadgeCount})
					</button>
				{/if}
			</fieldset>

			{#if filteredBadges.length === 0}
				<Empty.Root
					class="rounded-2xl border border-dashed border-border py-10"
				>
					<Empty.Header>
						<Empty.Media variant="icon"><IconAward /></Empty.Media>
						<Empty.Title>Belum ada lencana untuk ditampilkan</Empty.Title>
					</Empty.Header>
				</Empty.Root>
			{:else}
				<ul class="grid gap-3 sm:grid-cols-2">
					{#each filteredBadges as badge (badge.slug)}
						{const isBadgeSelected = $derived(selectedBadgeSet.has(badge.slug))}
						<li
							class={cn(
								'flex items-center gap-3 rounded-2xl border border-border bg-card p-3.5',
								!badge.awarded && 'opacity-75',
							)}
						>
							<CatalogBadge
								slug={badge.slug}
								category={badge.category}
								locked={!badge.awarded}
								class="size-13 shrink-0"
							/>
							<div class="min-w-0 flex-1 space-y-0.5">
								<div class="flex items-center justify-between gap-2">
									<p class="truncate text-sm font-semibold text-foreground">
										{badge.name}
									</p>
									<span
										class={badge.awarded
											? 'shrink-0 text-xs font-semibold tabular-nums text-success-ink'
											: 'shrink-0 text-xs font-medium text-muted-foreground'}
									>
										{badge.awarded ? `×${badge.awardCount}` : 'Terkunci'}
									</span>
								</div>
								<p class="text-xs capitalize text-muted-foreground">
									{badge.category}
								</p>
								<p class="line-clamp-2 text-xs text-muted-foreground">
									{badge.description}
								</p>
								{#if isSelf && badge.awarded}
									<div class="pt-1.5">
										<button
											type="button"
											disabled={savingFeaturedBadges ||
												(!isBadgeSelected &&
													selectedBadgeCount >= MAX_FEATURED_BADGES)}
											aria-pressed={isBadgeSelected}
											onclick={() => toggleFeaturedBadge(badge.slug)}
											class={cn(
												'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50',
												isBadgeSelected
													? 'border-brand bg-brand-soft/50 text-brand-ink'
													: 'border-border text-muted-foreground hover:border-foreground/30 hover:text-foreground',
											)}
										>
											{#if isBadgeSelected}
												<IconCheck class="size-3" stroke={2.5} />
												Ditampilkan
											{:else}
												Tampilkan
											{/if}
										</button>
									</div>
								{/if}
							</div>
						</li>
					{/each}
				</ul>
			{/if}
		</div>
	{:else}
		<div
			class={cn(
				'flex flex-col gap-4',
				isSelf && 'lg:grid lg:grid-cols-12 lg:items-start lg:gap-6',
			)}
		>
			{#if isSelf}
				<div
					class="flex flex-col gap-2.5 rounded-2xl border border-border bg-muted/30 p-3 lg:sticky lg:top-0 lg:col-span-5"
				>
					<div class="flex items-center justify-between gap-2">
						<div>
							<p class="text-xs font-medium text-muted-foreground tabular-nums">
								{selectedCount}/{MAX_FEATURED} dipilih
							</p>
						</div>
						{#if savingFeatured}
							<span
								class="inline-flex items-center gap-1.5 text-xs text-muted-foreground"
							>
								<Spinner class="size-3.5" />
								Menyimpan...
							</span>
						{/if}
					</div>

					<p class="text-xs text-muted-foreground">
						Seret pencapaian untuk mengatur urutan di grid 3×3 (mouse atau
						sentuh).
					</p>

					<ol
						class="grid grid-cols-3 gap-2.5"
						aria-label="Pratinjau grid 3×3 pencapaian"
					>
						{#each previewSlots as slot (slot.index)}
							{#if slot.item && slot.tier}
								<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
								<li
									data-slot-index={slot.index}
									tabindex={0}
									aria-label={`Slot ${slot.index + 1}: ${slot.item.name}. Gunakan tombol panah atau seret untuk memindahkan.`}
									onpointerdown={(event) =>
										handleSlotPointerDown(event, slot.index)}
									onpointermove={handleSlotPointerMove}
									onpointerup={handleSlotPointerUp}
									onpointercancel={handleSlotPointerCancel}
									onkeydown={(event) => handleSlotKeyDown(event, slot.index)}
									style={dragIndex === slot.index
										? `transform: translate3d(${dragOffsetX}px, ${dragOffsetY}px, 0) scale(1.06);`
										: undefined}
									class={cn(
										'group relative flex aspect-square touch-none flex-col items-center justify-center gap-1.5 rounded-2xl p-2 text-center select-none outline-none focus-visible:ring-2 focus-visible:ring-ring',
										dragIndex === slot.index
											? 'pointer-events-none z-30 cursor-grabbing bg-card shadow-lg ring-2 ring-primary/50'
											: 'cursor-grab transition-transform duration-150 hover:bg-background/70',
										hoverIndex === slot.index &&
											dragIndex !== null &&
											dragIndex !== slot.index &&
											'bg-primary/5 ring-2 ring-primary/60',
										lastDroppedIndex === slot.index &&
											'motion-safe:scale-105 motion-safe:transition-transform motion-safe:duration-300',
									)}
								>
									<span
										class="absolute top-1.5 left-1.5 text-xs font-semibold text-muted-foreground/75 tabular-nums"
										aria-hidden="true"
									>
										{slot.index + 1}
									</span>

									<button
										type="button"
										data-remove
										aria-label={`Hapus ${slot.item.name} dari pencapaian`}
										disabled={savingFeatured}
										onclick={() => {
											if (slot.item) toggleFeatured(slot.item.slug);
										}}
										class="absolute top-1 right-1 flex size-5 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
									>
										<IconX class="size-3" stroke={2.25} />
									</button>

									<LencanaBadge
										family={slot.item.family}
										tier={slot.item.tier}
										label={String(slot.item.target)}
										class="size-12"
									/>

									<span
										class="line-clamp-2 w-full text-xs leading-tight font-medium text-foreground"
									>
										{slot.item.name}
									</span>
								</li>
							{:else}
								<li
									data-slot-index={slot.index}
									aria-label={`Slot kosong ${slot.index + 1}`}
									class={cn(
										'flex aspect-square flex-col items-center justify-center rounded-2xl border border-dashed border-border/80 text-xs font-medium text-muted-foreground tabular-nums transition-colors',
										hoverIndex === slot.index &&
											dragIndex !== null &&
											'border-primary/60 bg-primary/5 ring-2 ring-primary/60',
									)}
								>
									{slot.index + 1}
								</li>
							{/if}
						{/each}
					</ol>
				</div>
			{/if}

			<div class={cn('flex flex-col gap-4', isSelf && 'lg:col-span-7')}>
				<fieldset
					class="flex flex-wrap items-center gap-2"
					aria-label="Filter pencapaian"
				>
					<button
						type="button"
						onclick={() => (filter = 'all')}
						aria-pressed={filter === 'all'}
						class={cn(
							'rounded-full border px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
							filter === 'all'
								? 'border-brand bg-brand-soft/50 text-brand-ink'
								: 'border-border text-muted-foreground hover:border-foreground/30',
						)}
					>
						Semua ({visibleAchievements.length})
					</button>
					<button
						type="button"
						onclick={() => (filter = 'unlocked')}
						aria-pressed={filter === 'unlocked'}
						class={cn(
							'rounded-full border px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
							filter === 'unlocked'
								? 'border-brand bg-brand-soft/50 text-brand-ink'
								: 'border-border text-muted-foreground hover:border-foreground/30',
						)}
					>
						Terbuka ({unlockedCount})
					</button>
					{#if isSelf}
						<button
							type="button"
							onclick={() => (filter = 'locked')}
							aria-pressed={filter === 'locked'}
							class={cn(
								'rounded-full border px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
								filter === 'locked'
									? 'border-brand bg-brand-soft/50 text-brand-ink'
									: 'border-border text-muted-foreground hover:border-foreground/30',
							)}
						>
							Terkunci ({lockedCount})
						</button>
					{/if}
				</fieldset>

				{#if filteredRows.length === 0}
					<Empty.Root
						class="rounded-2xl border border-dashed border-border py-10"
					>
						<Empty.Header>
							<Empty.Media variant="icon"><IconAward /></Empty.Media>
							<Empty.Title>Belum ada pencapaian untuk ditampilkan</Empty.Title>
						</Empty.Header>
					</Empty.Root>
				{:else}
					<ul
						class="divide-y divide-border/70 rounded-2xl border border-border bg-card"
					>
						{#each filteredRows as row (row.item.slug)}
							<li
								class={cn(
									'flex items-start gap-3 px-4 py-3.5',
									!row.item.unlocked && 'opacity-75',
								)}
							>
								<LencanaBadge
									family={row.item.family}
									tier={row.item.tier}
									locked={!row.item.unlocked}
									label={String(row.item.target)}
									class="size-12 shrink-0"
								/>

								<div class="min-w-0 flex-1 space-y-1">
									<div
										class="flex flex-wrap items-center justify-between gap-2"
									>
										<div class="flex flex-wrap items-center gap-1.5">
											<p class="text-sm font-semibold text-foreground">
												{row.item.name}
											</p>
											{#if row.familyProgress}
												<span
													class="rounded-full bg-muted px-2 py-0.5 text-xs font-medium tabular-nums text-muted-foreground"
												>
													{row.familyProgress}
												</span>
											{/if}
										</div>
										<span
											class="text-xs font-semibold text-muted-foreground tabular-nums"
										>
											+{row.item.xpReward} XP
										</span>
									</div>

									<p class="text-xs leading-relaxed text-muted-foreground">
										{row.group.description}
									</p>

									<p class="text-xs font-medium text-foreground/80">
										{row.group.hintLabel}
									</p>

									{#if row.item.unlocked}
										<div
											class="flex flex-wrap items-center justify-between gap-2 pt-0.5"
										>
											<p
												class="inline-flex items-center gap-1 text-xs font-medium text-success-ink tabular-nums"
											>
												<IconCheck
													class="size-3.5"
													stroke={2.5}
													aria-hidden="true"
												/>
												Terbuka
												{#if row.item.unlockedAt}
													· {formatWibShortDate(row.item.unlockedAt)}
												{/if}
											</p>
											{#if isSelf}
												<button
													type="button"
													disabled={savingFeatured ||
														(!row.isSelected && selectedCount >= MAX_FEATURED)}
													aria-pressed={row.isSelected}
													onclick={() => toggleFeatured(row.item.slug)}
													class={cn(
														'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50',
														row.isSelected
															? 'border-brand bg-brand-soft/50 text-brand-ink'
															: 'border-border text-muted-foreground hover:border-foreground/30 hover:text-foreground',
													)}
												>
													{#if row.isSelected}
														<IconCheck class="size-3" stroke={2.5} />
														Ditampilkan
													{:else}
														Tampilkan
													{/if}
												</button>
											{/if}
										</div>
									{:else if isSelf}
										<div class="flex items-center gap-2.5 pt-1">
											<Progress
												value={row.percent}
												max={100}
												class="h-1.5 flex-1"
											/>
											<span
												class="text-xs font-medium text-muted-foreground tabular-nums"
											>
												{row.item.progress} / {row.item.target}
											</span>
										</div>
									{/if}
								</div>
							</li>
						{/each}
					</ul>
				{/if}
			</div>
		</div>
	{/if}
{/snippet}

{#if isMobile.current}
	<Sheet.Root bind:open>
		<Sheet.Content side="bottom" class="max-h-[90dvh]">
			<Sheet.Header class="pb-3">
				<Sheet.Title>Lencana &amp; Pencapaian</Sheet.Title>
				<Sheet.Description>
					{unlockedCount} terbuka{isSelf
						? ` dari ${visibleAchievements.length}`
						: ''}
				</Sheet.Description>
			</Sheet.Header>
			{@render medalsBody()}
		</Sheet.Content>
	</Sheet.Root>
{:else}
	<Dialog.Root bind:open>
		<Dialog.Content class="sm:max-w-3xl md:max-w-4xl lg:max-w-5xl xl:max-w-6xl">
			<Dialog.Header>
				<Dialog.Title>Lencana &amp; Pencapaian</Dialog.Title>
				<Dialog.Description>
					{unlockedCount} terbuka{isSelf
						? ` dari ${visibleAchievements.length}`
						: ''}
				</Dialog.Description>
			</Dialog.Header>
			{@render medalsBody()}
		</Dialog.Content>
	</Dialog.Root>
{/if}
