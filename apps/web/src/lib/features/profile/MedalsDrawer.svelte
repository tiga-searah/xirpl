<script lang="ts">
	import IconAward from '@tabler/icons-svelte-runes/icons/award';
	import IconCheck from '@tabler/icons-svelte-runes/icons/check';
	import IconLock from '@tabler/icons-svelte-runes/icons/lock';
	import IconX from '@tabler/icons-svelte-runes/icons/x';
	import { toast } from 'svelte-sonner';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import { Progress } from '#lib/components/ui/progress/index.js';
	import * as Sheet from '#lib/components/ui/sheet/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import { IsMobile } from '#lib/hooks/is-mobile.svelte.js';
	import { cn } from '#lib/utils/cn.js';
	import { formatWibShortDate } from '#lib/utils/format.js';
	import {
		getAchievementIcon,
		getAchievementTierStyle,
	} from './decorations.js';
	import type { AchievementItem } from './types.js';

	type MedalFilter = 'all' | 'unlocked' | 'locked';

	const MAX_FEATURED = 9;
	const TIER_PRIORITY: Record<string, number> = {
		gold: 0,
		silver: 1,
		bronze: 2,
	};

	let {
		open = $bindable(false),
		achievements,
		isSelf,
		featuredSlugs = null,
		onFeaturedSaved,
	}: {
		open?: boolean;
		achievements: AchievementItem[];
		isSelf: boolean;
		featuredSlugs?: readonly (string | null)[] | null;
		onFeaturedSaved?: (slugs: (string | null)[]) => void;
	} = $props();

	const isMobile = new IsMobile();
	let filter = $state<MedalFilter>('all');
	let selectedSlots = $state<(string | null)[]>(
		Array.from({ length: MAX_FEATURED }, () => null),
	);
	let savingFeatured = $state(false);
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

	$effect(() => {
		if (open && !lastOpenedState) {
			selectedSlots = computeInitialSlots();
			resetDragState();
		}
		lastOpenedState = open;
	});

	$effect(() => {
		return () => {
			if (dropTimer) clearTimeout(dropTimer);
		};
	});

	let visibleAchievements = $derived(
		isSelf ? achievements : achievements.filter((item) => item.unlocked),
	);

	let unlockedCount = $derived(
		visibleAchievements.filter((item) => item.unlocked).length,
	);
	let lockedCount = $derived(visibleAchievements.length - unlockedCount);

	let achievementsBySlug = $derived(
		new Map(achievements.map((item) => [item.slug, item])),
	);

	let previewSlots = $derived(
		Array.from({ length: MAX_FEATURED }, (_, index) => {
			const slug = selectedSlots[index];
			const item = slug ? (achievementsBySlug.get(slug) ?? null) : null;
			return {
				index,
				item,
				Icon: item ? getAchievementIcon(item.family) : null,
				tier: item ? getAchievementTierStyle(item.tier) : null,
			};
		}),
	);

	let selectedCount = $derived(selectedSlots.filter(Boolean).length);
	let selectedSet = $derived(
		new Set(selectedSlots.filter((slug): slug is string => slug !== null)),
	);

	let filteredRows = $derived(
		visibleAchievements
			.filter((item) => {
				if (filter === 'unlocked') return item.unlocked;
				if (filter === 'locked') return isSelf && !item.unlocked;
				return true;
			})
			.map((item) => ({
				item,
				isSelected: selectedSet.has(item.slug),
				Icon: getAchievementIcon(item.family),
				tier: getAchievementTierStyle(item.tier),
				percent:
					item.target > 0
						? Math.min(100, Math.round((item.progress / item.target) * 100))
						: 0,
			})),
	);

	function toggleFeatured(slug: string) {
		const existingIndex = selectedSlots.indexOf(slug);
		if (existingIndex !== -1) {
			const next = [...selectedSlots];
			next[existingIndex] = null;
			selectedSlots = next;
			return;
		}
		const emptyIndex = selectedSlots.indexOf(null);
		if (emptyIndex === -1) {
			toast.error(`Maksimal ${MAX_FEATURED} medali unggulan.`);
			return;
		}
		const next = [...selectedSlots];
		next[emptyIndex] = slug;
		selectedSlots = next;
		triggerDropFeedback(emptyIndex);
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
		if (savingFeatured || !selectedSlots[index]) return;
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
		queueMicrotask(() => {
			const nextEl = document.querySelector<HTMLElement>(
				`[data-slot-index="${targetIndex}"]`,
			);
			nextEl?.focus();
		});
	}

	async function saveFeaturedMedals() {
		if (savingFeatured) return;
		savingFeatured = true;
		try {
			const payload = [...selectedSlots];
			unwrapApi(
				await api.users.me.patch({
					featuredAchievements: payload,
				} as Parameters<typeof api.users.me.patch>[0]),
			);
			toast.success('Pilihan medali unggulan disimpan.');
			onFeaturedSaved?.(payload);
		} catch (err) {
			toast.error(
				err instanceof ApiError
					? err.message
					: 'Gagal menyimpan pilihan medali unggulan.',
			);
		} finally {
			savingFeatured = false;
		}
	}
</script>

{#snippet medalsBody()}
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
						<h3 class="text-xs font-semibold text-foreground">
							Medali Unggulan
						</h3>
						<p class="text-xs text-muted-foreground tabular-nums">
							{selectedCount}/{MAX_FEATURED} dipilih
						</p>
					</div>
					<Button
						type="button"
						size="sm"
						disabled={savingFeatured}
						onclick={() => void saveFeaturedMedals()}
					>
						{#if savingFeatured}
							<Spinner data-icon="inline-start" />
							Menyimpan...
						{:else}
							Simpan Pilihan
						{/if}
					</Button>
				</div>

				<p class="text-xs text-muted-foreground">
					Seret medali untuk mengatur urutan di grid 3×3 (mouse atau sentuh).
				</p>

				<ol
					class="grid grid-cols-3 gap-2.5"
					aria-label="Pratinjau grid 3×3 medali unggulan"
				>
					{#each previewSlots as slot (slot.index)}
						{#if slot.item && slot.Icon && slot.tier}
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
									class="absolute top-1.5 left-1.5 text-[10px] font-semibold text-muted-foreground/75 tabular-nums"
									aria-hidden="true"
								>
									{slot.index + 1}
								</span>

								<button
									type="button"
									data-remove
									aria-label={`Hapus ${slot.item.name} dari medali unggulan`}
									disabled={savingFeatured}
									onclick={() => {
										if (slot.item) toggleFeatured(slot.item.slug);
									}}
									class="absolute top-1 right-1 flex size-5 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
								>
									<IconX class="size-3" stroke={2.25} />
								</button>

								<span
									class={cn(
										'flex size-11 items-center justify-center rounded-2xl border',
										slot.tier.surfaceClass,
										slot.tier.ringClass,
									)}
								>
									<slot.Icon
										class={cn('size-6', slot.tier.iconClass)}
										stroke={1.9}
									/>
								</span>

								<span
									class="line-clamp-2 w-full text-[11px] leading-tight font-medium text-foreground"
								>
									{slot.item.name}
								</span>
							</li>
						{:else}
							<li
								data-slot-index={slot.index}
								aria-label={`Slot kosong ${slot.index + 1}`}
								class={cn(
									'flex aspect-square flex-col items-center justify-center rounded-2xl border border-dashed border-border/80 text-xs font-medium text-muted-foreground/60 tabular-nums transition-colors',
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
				aria-label="Filter medali"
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
						<Empty.Title>Belum ada medali untuk ditampilkan</Empty.Title>
					</Empty.Header>
				</Empty.Root>
			{:else}
				<ul
					class="divide-y divide-dashed divide-border/70 rounded-2xl border border-border bg-card"
				>
					{#each filteredRows as row (row.item.slug)}
						<li
							class={cn(
								'flex items-start gap-3 px-4 py-3.5',
								!row.item.unlocked && 'opacity-75',
							)}
						>
							<div
								class={cn(
									'flex size-10 shrink-0 items-center justify-center rounded-xl border',
									row.item.unlocked
										? [row.tier.surfaceClass, row.tier.ringClass]
										: 'border-border bg-muted/60',
								)}
							>
								{#if row.item.unlocked}
									<row.Icon
										class={cn('size-5', row.tier.iconClass)}
										stroke={2}
									/>
								{:else}
									<IconLock class="size-4 text-muted-foreground" stroke={2} />
								{/if}
							</div>

							<div class="min-w-0 flex-1 space-y-1">
								<div class="flex flex-wrap items-center justify-between gap-2">
									<div class="flex flex-wrap items-center gap-1.5">
										<p class="text-sm font-semibold text-foreground">
											{row.item.name}
										</p>
										<span
											class={cn(
												'rounded-full border px-2 py-0.5 text-[11px] font-medium',
												row.tier.badgeClass,
											)}
										>
											{row.tier.label}
										</span>
									</div>
									<span
										class="text-xs font-semibold text-muted-foreground tabular-nums"
									>
										+{row.item.xpReward} XP
									</span>
								</div>

								<p class="text-xs leading-relaxed text-muted-foreground">
									{row.item.description}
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
{/snippet}

{#if isMobile.current}
	<Sheet.Root bind:open>
		<Sheet.Content
			side="bottom"
			class="max-h-[90dvh] overflow-y-auto rounded-t-2xl px-4 pt-4 pb-6"
		>
			<Sheet.Header class="pb-3">
				<Sheet.Title>Medali</Sheet.Title>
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
		<Dialog.Content
			class="max-h-[90dvh] overflow-y-auto sm:max-w-2xl md:max-w-3xl lg:max-w-4xl"
		>
			<Dialog.Header>
				<Dialog.Title>Medali</Dialog.Title>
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
