<script lang="ts">
	import IconChevronDown from '@tabler/icons-svelte-runes/icons/chevron-down';
	import IconChevronLeft from '@tabler/icons-svelte-runes/icons/chevron-left';
	import IconChevronRight from '@tabler/icons-svelte-runes/icons/chevron-right';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import InfoHint from '#lib/components/shared/InfoHint.svelte';
	import StreakIcon, {
		type StreakIconState,
	} from '#lib/components/shared/StreakIcon.svelte';
	import TrendArea from '#lib/components/shared/TrendArea.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import * as Select from '#lib/components/ui/select/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import type { CheckinTodayData } from '#lib/features/home/types.js';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { cn } from '#lib/utils/cn.js';
	import {
		getHeatmapLevel,
		getMonthCalendarCells,
		getMonthRange,
		parseYearMonth,
		shiftDateString,
		shiftMonth,
		toWibDateString,
		WEEKDAY_INITIALS,
		WEEKDAY_NAMES,
	} from './journal-dates.js';
	import type { UserJournalSummary } from './types.js';

	const MONTHS_ID = [
		'Januari',
		'Februari',
		'Maret',
		'April',
		'Mei',
		'Juni',
		'Juli',
		'Agustus',
		'September',
		'Oktober',
		'November',
		'Desember',
	] as const;

	const HEAT_BG = [
		'bg-sky-500/10 text-foreground/80',
		'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200',
		'bg-emerald-200 text-emerald-950 dark:bg-emerald-900/70 dark:text-emerald-100',
		'bg-emerald-400 text-white dark:bg-emerald-600 dark:text-white',
		'bg-emerald-500 text-white dark:bg-emerald-500 dark:text-white',
	] as const;

	const MODULE_ROWS = [
		{ key: 'checkin', label: 'Kehadiran', dot: 'bg-sky-500', max: 30 },
		{ key: 'worship', label: 'Ibadah', dot: 'bg-violet-500', max: 20 },
		{ key: 'exercise', label: 'Olahraga', dot: 'bg-emerald-500', max: 25 },
		{ key: 'study', label: 'Belajar', dot: 'bg-amber-500', max: 25 },
	] as const;

	let {
		selectedDate,
		refreshKey = 0,
		onSelectDate,
	}: {
		selectedDate: string;
		refreshKey?: number;
		onSelectDate: (date: string) => void;
	} = $props();

	const auth = getAuthContext();
	const todayWib = toWibDateString();

	let activeYear = $state(parseYearMonth(toWibDateString()).year);
	let activeMonth = $state(parseYearMonth(toWibDateString()).month);
	let mobileExpanded = $state(false);
	let weekStripEl = $state<HTMLDivElement | null>(null);
	let summary = $state.raw<UserJournalSummary | null>(null);
	let scoreCache = $state<Record<string, number>>({});
	let checkinToday = $state.raw<CheckinTodayData | null>(null);
	let loading = $state(true);
	let error = $state<string | null>(null);
	let scrollRafId: number | null = null;
	let isProgrammaticScroll = false;

	$effect(() => {
		let alive = true;
		void refreshKey;
		api.checkins.today
			.get()
			.then((res) => {
				if (alive) checkinToday = unwrapApi(res).data as CheckinTodayData;
			})
			.catch(() => {});
		return () => {
			alive = false;
		};
	});

	$effect(() => {
		const parsed = parseYearMonth(selectedDate);
		activeYear = parsed.year;
		activeMonth = parsed.month;
	});

	let calendar = $derived(getMonthCalendarCells(activeYear, activeMonth));
	let monthName = $derived(MONTHS_ID[activeMonth - 1] ?? '');

	function toDateKey(value: Date | string): string {
		if (typeof value === 'string') return value.slice(0, 10);
		return new Date(value.getTime() + 7 * 60 * 60 * 1000)
			.toISOString()
			.slice(0, 10);
	}

	let scoreByDate = $derived.by(() => {
		const map = new Map<string, number>(Object.entries(scoreCache));
		for (const day of summary?.days ?? []) {
			map.set(toDateKey(day.date), day.totalPoints);
		}
		return map;
	});

	const stripStartDate = (() => {
		const [y, m, d] = todayWib.split('-').map(Number);
		const utc = new Date(Date.UTC(y, m - 1, d));
		const offsetToMonday = (utc.getUTCDay() + 6) % 7;
		return shiftDateString(todayWib, -(offsetToMonday + 52 * 7));
	})();
	const TOTAL_STRIP_WEEKS = 57;

	let stripDays = $derived.by(() => {
		const totalStrip = TOTAL_STRIP_WEEKS * 7;
		return Array.from({ length: totalStrip }, (_, idx) => {
			const dateStr = shiftDateString(stripStartDate, idx);
			const parsed = parseYearMonth(dateStr);
			const [, , d] = dateStr.split('-').map(Number);
			const score = scoreByDate.get(dateStr) ?? 0;
			const dow = idx % 7;
			return {
				date: dateStr,
				day: d,
				isOutsideMonth:
					parsed.year !== activeYear || parsed.month !== activeMonth,
				weekdayInitial: WEEKDAY_INITIALS[dow] ?? '',
				weekdayName: WEEKDAY_NAMES[dow] ?? '',
				score,
				isFuture: dateStr > todayWib,
				isToday: dateStr === todayWib,
				level: getHeatmapLevel(score),
				isSelected: dateStr === selectedDate,
			};
		});
	});

	let weekChunks = $derived.by(() => {
		const chunks: (typeof stripDays)[] = [];
		for (let i = 0; i < stripDays.length; i += 7) {
			chunks.push(stripDays.slice(i, i + 7));
		}
		return chunks;
	});

	function scrollSelectedIntoView(behavior: ScrollBehavior = 'instant') {
		if (!weekStripEl) return;
		const target = weekStripEl
			.querySelector<HTMLElement>(`[data-strip-date="${selectedDate}"]`)
			?.closest<HTMLElement>('[data-strip-week]');
		if (!target) return;
		const left =
			target.offsetLeft - (weekStripEl.clientWidth - target.offsetWidth) / 2;
		isProgrammaticScroll = true;
		weekStripEl.scrollTo({ left: Math.max(0, left), behavior });
		requestAnimationFrame(() => {
			isProgrammaticScroll = false;
		});
	}

	function handleStripScroll() {
		if (isProgrammaticScroll || !weekStripEl || scrollRafId !== null) return;
		scrollRafId = requestAnimationFrame(() => {
			scrollRafId = null;
			if (!weekStripEl) return;
			const center = weekStripEl.scrollLeft + weekStripEl.clientWidth / 2;
			const weeks =
				weekStripEl.querySelectorAll<HTMLElement>('[data-strip-week]');
			let closestEl: HTMLElement | null = null;
			let closestDist = Number.POSITIVE_INFINITY;
			for (const el of weeks) {
				const elCenter = el.offsetLeft + el.offsetWidth / 2;
				const dist = Math.abs(elCenter - center);
				if (dist < closestDist) {
					closestDist = dist;
					closestEl = el;
				}
			}
			const midDate = closestEl?.dataset.weekMid;
			if (!midDate) return;
			const parsed = parseYearMonth(midDate);
			if (parsed.year !== activeYear || parsed.month !== activeMonth) {
				activeYear = parsed.year;
				activeMonth = parsed.month;
			}
		});
	}

	let lastScrolledDate = '';

	$effect(() => {
		const targetDate = selectedDate;
		if (!weekStripEl || targetDate === lastScrolledDate) return;
		lastScrolledDate = targetDate;
		requestAnimationFrame(() => {
			scrollSelectedIntoView('instant');
		});
	});

	let renderedDays = $derived.by(() => {
		return calendar.days.map((cell) => {
			const score = scoreByDate.get(cell.date) ?? 0;
			return {
				...cell,
				score,
				isFuture: cell.date > todayWib,
				isToday: cell.date === todayWib,
				level: getHeatmapLevel(score),
				isSelected: cell.date === selectedDate,
			};
		});
	});

	let trendSeries = $derived(
		renderedDays
			.filter((d) => !d.isFuture)
			.map((d) => ({ day: d.day, value: Math.min(100, Math.max(0, d.score)) })),
	);

	let streakCount = $derived(auth.user?.streakCount ?? summary?.maxStreak ?? 0);
	let streakState = $derived.by<StreakIconState>(() => {
		const alertKind = checkinToday?.streakAlert.kind;
		if (alertKind === 'frozen') return 'frozen';
		if (alertKind === 'lost' || streakCount <= 0) return 'dead';
		return 'active';
	});
	let consistencyPct = $derived.by(() => {
		if (!summary || summary.daysCount === 0) return 0;
		return Math.round((summary.perfectDays / summary.daysCount) * 100);
	});
	let moduleRows = $derived.by(() => {
		const days = Math.max(1, summary?.daysCount ?? 0);
		return MODULE_ROWS.map((mod) => {
			const target = days * mod.max;
			const collected = summary?.totalModules[mod.key] ?? 0;
			const pct =
				target > 0 ? Math.min(100, Math.round((collected / target) * 100)) : 0;
			return { ...mod, target, collected, pct };
		});
	});

	async function load(year: number, month: number) {
		loading = true;
		error = null;
		try {
			const response = await api.users({ id: 'me' }).journals.summary.get({
				query: getMonthRange(year, month),
			});
			const next = unwrapApi(response).data as UserJournalSummary;
			summary = next;
			const updates: Record<string, number> = {};
			for (const day of next.days) {
				updates[toDateKey(day.date)] = day.totalPoints;
			}
			scoreCache = { ...scoreCache, ...updates };
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) return;
			error =
				err instanceof ApiError ? err.message : 'Kalender belum bisa dimuat.';
		} finally {
			loading = false;
		}
	}

	function scrollMonthIntoView(
		year: number,
		month: number,
		behavior: ScrollBehavior = 'instant',
	) {
		if (!weekStripEl) return;
		const prefix = `${year}-${String(month).padStart(2, '0')}`;
		const weeks =
			weekStripEl.querySelectorAll<HTMLElement>('[data-strip-week]');
		let target: HTMLElement | null = null;
		for (const el of weeks) {
			if (el.dataset.weekMid?.startsWith(prefix)) {
				target = el;
				break;
			}
		}
		if (!target) return;
		const left =
			target.offsetLeft - (weekStripEl.clientWidth - target.offsetWidth) / 2;
		isProgrammaticScroll = true;
		weekStripEl.scrollTo({ left: Math.max(0, left), behavior });
		requestAnimationFrame(() => {
			isProgrammaticScroll = false;
		});
	}

	function stepMonth(delta: number) {
		const next = shiftMonth(activeYear, activeMonth, delta);
		activeYear = next.year;
		activeMonth = next.month;
		requestAnimationFrame(() => {
			scrollMonthIntoView(next.year, next.month, 'instant');
		});
	}

	function stepWeek(delta: number) {
		if (!weekStripEl) {
			stepMonth(delta);
			return;
		}
		const weekEl = weekStripEl.querySelector<HTMLElement>('[data-strip-week]');
		const stepWidth = weekEl
			? weekEl.offsetWidth + 6
			: weekStripEl.clientWidth * 0.875;
		weekStripEl.scrollBy({
			left: delta * stepWidth,
			behavior: 'smooth',
		});
	}

	$effect(() => {
		void refreshKey;
		void load(activeYear, activeMonth);
	});
</script>

<div class="contents lg:flex lg:flex-col lg:gap-6">
	<Card.Root class="order-1 overflow-hidden py-3 lg:order-none lg:p-5">
		<!-- Mobile compact continuous strip header -->
		<header class="mb-2 flex items-center justify-between gap-2 px-3 lg:hidden">
			<button
				type="button"
				aria-label={mobileExpanded ? 'Bulan sebelumnya' : 'Minggu sebelumnya'}
				onclick={() => (mobileExpanded ? stepMonth(-1) : stepWeek(-1))}
				class="flex size-7 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
			>
				<IconChevronLeft class="size-4" stroke={2} />
			</button>

			<button
				type="button"
				aria-expanded={mobileExpanded}
				onclick={() => (mobileExpanded = !mobileExpanded)}
				class="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-0.5 font-display text-sm font-semibold text-foreground transition-colors hover:bg-secondary"
			>
				<span>
					{monthName}
					<span class="font-normal text-muted-foreground">{activeYear}</span>
				</span>
				<IconChevronDown
					class={cn(
						'size-3.5 text-muted-foreground transition-transform duration-200',
						mobileExpanded && 'rotate-180',
					)}
					stroke={2}
				/>
			</button>

			<button
				type="button"
				aria-label={mobileExpanded ? 'Bulan berikutnya' : 'Minggu berikutnya'}
				onclick={() => (mobileExpanded ? stepMonth(1) : stepWeek(1))}
				class="flex size-7 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
			>
				<IconChevronRight class="size-4" stroke={2} />
			</button>
		</header>

		<!-- Desktop header (always shown on lg+) -->
		<header class="mb-4 hidden items-center justify-between gap-2 lg:flex">
			<div class="flex items-center gap-1.5">
				<h2 class="font-display text-lg font-semibold text-foreground">
					{monthName}
					<span class="font-normal text-muted-foreground">{activeYear}</span>
				</h2>
				<InfoHint
					label="Kalender"
					text="Tiap kotak adalah satu hari, makin hijau berarti makin tinggi perolehan poin dari total 100 poin. Klik satu tanggal untuk melihat catatannya."
				/>
			</div>
			<div class="flex gap-1">
				<button
					type="button"
					aria-label="Bulan sebelumnya"
					onclick={() => stepMonth(-1)}
					class="flex size-8 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
				>
					<IconChevronLeft class="size-4.5" stroke={2} />
				</button>
				<button
					type="button"
					aria-label="Bulan berikutnya"
					onclick={() => stepMonth(1)}
					class="flex size-8 cursor-pointer items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
				>
					<IconChevronRight class="size-4.5" stroke={2} />
				</button>
			</div>
		</header>

		<!-- Mobile collapsed strip & full monthly calendar share the same top line -->
		<div class="relative">
			<!-- Mobile collapsed continuous week-snap strip with peeking adjacent weeks -->
			<div
				class={cn(
					'inset-x-0 top-0 transition-opacity duration-200 ease-out lg:hidden',
					mobileExpanded
						? 'pointer-events-none absolute opacity-0'
						: 'relative opacity-100',
				)}
			>
				<div
					bind:this={weekStripEl}
					onscroll={handleStripScroll}
					class="flex snap-x snap-mandatory gap-1.5 overflow-x-auto py-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
				>
					{#each weekChunks as week, weekIdx (week[0]?.date ?? weekIdx)}
						<div
							data-strip-week={weekIdx}
							data-week-mid={week[3]?.date}
							class="grid w-[87.5%] shrink-0 snap-center grid-cols-7 gap-1.5"
						>
							{#each week as cell (cell.date)}
								<button
									type="button"
									data-strip-date={cell.date}
									disabled={cell.isFuture}
									aria-label={`${cell.weekdayName}, ${cell.date}: ${cell.score} poin`}
									aria-current={cell.isToday ? 'date' : undefined}
									onclick={() => onSelectDate(cell.date)}
									class="flex flex-col items-center gap-1 outline-none"
								>
									<span
										class={cn(
											'text-[11px] leading-none font-medium',
											cell.isSelected || cell.isToday
												? 'font-semibold text-foreground'
												: cell.isOutsideMonth
													? 'text-muted-foreground/60'
													: 'text-muted-foreground',
										)}
									>
										{cell.weekdayInitial}
									</span>
									<span
										class={cn(
											'flex aspect-square w-full items-center justify-center rounded-lg text-sm font-semibold tabular-nums transition-colors',
											cell.isFuture
												? 'cursor-not-allowed bg-muted/40 text-muted-foreground/60'
												: cn('cursor-pointer', HEAT_BG[cell.level]),
											cell.isToday &&
												'ring-2 ring-streak ring-offset-1 ring-offset-card',
											cell.isSelected &&
												!cell.isToday &&
												'ring-2 ring-brand ring-offset-1 ring-offset-card',
										)}
									>
										{cell.day}
									</span>
								</button>
							{/each}
						</div>
					{/each}
				</div>
			</div>

			<!-- Full monthly calendar grid (always visible on lg+, grows downward on mobile) -->
			<div
				class={cn(
					'grid transition-[grid-template-rows,opacity] duration-250 ease-out lg:grid-rows-[1fr] lg:opacity-100',
					mobileExpanded
						? 'grid-rows-[1fr] opacity-100'
						: 'pointer-events-none grid-rows-[0fr] opacity-0 lg:pointer-events-auto',
				)}
			>
				<div class="overflow-hidden lg:overflow-visible">
					<div class="flex flex-col gap-3 px-3 lg:px-0">
						<div class="grid grid-cols-7 gap-2.5">
							{#each WEEKDAY_INITIALS as letter, idx (idx)}
								<Tooltip.Root>
									<Tooltip.Trigger>
										{#snippet child({ props })}
											<span
												{...props}
												class="cursor-default text-center text-xs font-medium text-muted-foreground"
											>
												{letter}
											</span>
										{/snippet}
									</Tooltip.Trigger>
									<Tooltip.Content>{WEEKDAY_NAMES[idx]}</Tooltip.Content>
								</Tooltip.Root>
							{/each}
						</div>

						{#if loading}
							<div class="grid grid-cols-7 gap-2.5">
								{#each Array.from({ length: 35 }, (_, i) => i) as i (i)}
									<Skeleton class="aspect-square rounded-lg" />
								{/each}
							</div>
						{:else if error}
							<div class="flex flex-col items-center gap-2 py-6 text-center">
								<p class="text-xs text-muted-foreground">{error}</p>
								<Button
									variant="outline"
									size="xs"
									onclick={() => void load(activeYear, activeMonth)}
								>
									Coba lagi
								</Button>
							</div>
						{:else}
							<div class="grid grid-cols-7 gap-2.5">
								{#each Array.from(
									{ length: calendar.leadingBlanks },
									(_, i) => i,
								) as i (`blank-${i}`)}
									<span aria-hidden="true"></span>
								{/each}

								{#each renderedDays as cell (cell.date)}
									<Tooltip.Root>
										<Tooltip.Trigger>
											{#snippet child({ props })}
												<button
													{...props}
													type="button"
													disabled={cell.isFuture}
													aria-label={`${cell.date}: ${cell.score} poin`}
													aria-current={cell.isToday ? 'date' : undefined}
													onclick={() => onSelectDate(cell.date)}
													class={cn(
														'flex aspect-square items-center justify-center rounded-lg text-sm font-medium tabular-nums transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/50',
														cell.isFuture
															? 'cursor-not-allowed text-muted-foreground/70'
															: cn('cursor-pointer', HEAT_BG[cell.level]),
														cell.isToday &&
															'ring-2 ring-streak ring-offset-2 ring-offset-card',
														cell.isSelected &&
															!cell.isToday &&
															'ring-2 ring-brand ring-offset-2 ring-offset-card',
													)}
												>
													{cell.day}
												</button>
											{/snippet}
										</Tooltip.Trigger>
										<Tooltip.Content>
											{cell.isFuture
												? 'Belum tiba'
												: `${cell.date} · ${cell.score} poin`}
										</Tooltip.Content>
									</Tooltip.Root>
								{/each}
							</div>

							<div
								class="mt-1 flex items-center justify-end gap-1.5 text-xs text-muted-foreground"
							>
								<span>Sedikit</span>
								{#each HEAT_BG as swatch, idx (idx)}
									<span class={cn('size-3 rounded-sm', swatch)}></span>
								{/each}
								<span>Banyak</span>
							</div>
						{/if}
					</div>
				</div>
			</div>
		</div>
	</Card.Root>

	<Card.Root class="order-3 p-5 lg:order-none">
		<header class="mb-5 flex items-center justify-between gap-3">
			<h2 class="font-display text-lg font-semibold text-foreground">
				Statistik
			</h2>
			<Select.Root
				type="single"
				value={String(activeMonth)}
				onValueChange={(value) => {
					const next = Number(value);
					if (next >= 1 && next <= 12) {
						activeMonth = next;
						requestAnimationFrame(() => {
							scrollMonthIntoView(activeYear, next, 'instant');
						});
					}
				}}
			>
				<Select.Trigger
					aria-label="Filter bulan"
					class="min-w-28 text-sm font-medium"
				>
					{monthName}
				</Select.Trigger>
				<Select.Content align="end">
					{#each MONTHS_ID as label, idx (label)}
						<Select.Item value={String(idx + 1)} {label}>
							{label}
						</Select.Item>
					{/each}
				</Select.Content>
			</Select.Root>
		</header>

		<div class="flex flex-col gap-5">
			{#if loading}
				<div class="grid grid-cols-2 gap-2.5">
					<Skeleton class="h-17 rounded-xl" />
					<Skeleton class="h-17 rounded-xl" />
				</div>
				<Skeleton class="h-28 w-full rounded-xl" />
				<Skeleton class="h-14 w-full rounded-xl" />
			{:else if summary}
				<div class="grid grid-cols-2 gap-2.5">
					<div class="rounded-xl border-2 border-border px-3.5 py-2.5">
						<span class="text-2xl font-semibold text-foreground tabular-nums">
							{summary.totalScore}
							<span class="text-sm font-medium text-muted-foreground">
								poin
							</span>
						</span>
						<p
							class="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground"
						>
							Total poin bulan ini
							<InfoHint
								label="Total poin bulan ini"
								text="Total akumulasi seluruh poin yang kamu kumpulkan di bulan ini. Maksimal 100 poin per hari."
							/>
						</p>
					</div>
					<div class="rounded-xl border-2 border-border px-3.5 py-2.5">
						<span class="text-2xl font-semibold text-foreground tabular-nums">
							{summary.averageScore}%
						</span>
						<p
							class="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground"
						>
							Rata-rata harian
							<InfoHint
								label="Rata-rata harian"
								text="Rata-rata ketuntasan per hari di bulan ini. Hari sempurna bernilai 100% (100 poin)."
							/>
						</p>
					</div>
				</div>

				<TrendArea series={trendSeries} height={150} name="Poin harian" />

				<div class="border-t border-border/70 pt-5">
					<div
						class="flex items-center gap-3 rounded-xl bg-muted/30 px-3.5 py-3"
					>
						<Tooltip.Root>
							<Tooltip.Trigger>
								{#snippet child({ props })}
									<span
										{...props}
										class="flex size-10 shrink-0 cursor-default items-center justify-center"
									>
										<StreakIcon state={streakState} class="size-9" />
									</span>
								{/snippet}
							</Tooltip.Trigger>
							<Tooltip.Content>
								{#if streakState === 'frozen'}
									Streak {streakCount} hari (beku · sisa
									{checkinToday?.streakAlert.freezesRemaining ?? 0} freeze)
								{:else if streakState === 'active'}
									Streak {streakCount} hari
								{:else}
									Belum ada streak
								{/if}
							</Tooltip.Content>
						</Tooltip.Root>
						<div class="min-w-0">
							<p
								class="flex items-center gap-2 text-xl leading-none font-semibold text-foreground tabular-nums"
							>
								{streakCount}
								<span class="text-sm font-medium text-muted-foreground">
									hari beruntun
								</span>
								<InfoHint
									label="Hari beruntun"
									text="Jumlah hari berturut-turut kamu mencatat kehadiran tepat waktu. Satu hari terlewat memutus hitungan kecuali terlindungi freeze."
								/>
							</p>
							<p class="mt-1 text-xs leading-snug text-muted-foreground">
								{#if streakState === 'frozen'}
									Freeze aktif ({checkinToday?.streakAlert.freezesRemaining ??
										0}
									sisa). Absen hari ini untuk mempertahankan streak
								{:else if streakState === 'active'}
									Pertahankan kehadiran hari ini agar streak tetap aman
								{:else}
									Catat kehadiran tepat waktu untuk memulai streak
								{/if}
							</p>
						</div>
					</div>

					<div class="mt-5 mb-2.5 flex items-baseline justify-between gap-2">
						<span
							class="flex items-center gap-2 text-sm font-semibold text-foreground"
						>
							Konsistensi
							<InfoHint
								label="Konsistensi"
								text="Porsi hari di bulan ini yang keempat modulnya selesai semua."
							/>
						</span>
						<span class="text-xs text-muted-foreground tabular-nums">
							{summary.perfectDays} dari {summary.daysCount} hari penuh
						</span>
					</div>

					<div class="flex items-center gap-3">
						<div class="h-1.5 flex-1 overflow-hidden rounded-full bg-secondary">
							<div
								style:transform={`scaleX(${consistencyPct / 100})`}
								class="h-full w-full origin-left rounded-full bg-success transition-transform duration-500 ease-out"
							></div>
						</div>
						<span class="text-sm font-semibold text-foreground tabular-nums">
							{consistencyPct}%
						</span>
					</div>
				</div>

				<div class="border-t border-border/70 pt-5">
					<div class="mb-3 flex items-center gap-1.5">
						<span class="text-sm font-semibold text-foreground">Per modul</span>
						<InfoHint
							label="Per modul"
							text="Total perolehan poin tiap modul dibanding target maksimal bulan ini."
						/>
					</div>
					<div class="grid grid-cols-2 gap-x-4 gap-y-2.5">
						{#each moduleRows as mod (mod.key)}
							<div class="flex items-center gap-2 text-sm">
								<span
									class={cn('size-2 shrink-0 rounded-full', mod.dot)}
								></span>
								<span class="text-muted-foreground">{mod.label}</span>
								<span
									class="ml-auto font-semibold text-foreground tabular-nums"
								>
									{mod.collected}/{mod.target}
									<span class="text-xs font-normal text-muted-foreground">
										({mod.pct}%)
									</span>
								</span>
							</div>
						{/each}
					</div>
				</div>
			{/if}
		</div>
	</Card.Root>
</div>
