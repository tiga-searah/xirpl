<script lang="ts">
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
	let summary = $state.raw<UserJournalSummary | null>(null);
	let checkinToday = $state.raw<CheckinTodayData | null>(null);
	let loading = $state(true);
	let error = $state<string | null>(null);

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

	let renderedDays = $derived.by(() => {
		const map = new Map<string, number>();
		for (const day of summary?.days ?? []) {
			map.set(day.date, day.totalPoints);
		}
		return calendar.days.map((cell) => {
			const score = map.get(cell.date) ?? 0;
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
			summary = unwrapApi(response).data as UserJournalSummary;
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) return;
			error =
				err instanceof ApiError ? err.message : 'Kalender belum bisa dimuat.';
		} finally {
			loading = false;
		}
	}

	function stepMonth(delta: number) {
		const next = shiftMonth(activeYear, activeMonth, delta);
		activeYear = next.year;
		activeMonth = next.month;
	}

	$effect(() => {
		void refreshKey;
		void load(activeYear, activeMonth);
	});
</script>

<div class="flex flex-col gap-6">
	<section class="elevation-1 rounded-2xl border-border bg-card p-5">
		<header class="mb-4 flex items-center justify-between gap-2">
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

		<div class="flex flex-col gap-3">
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
												? 'cursor-not-allowed text-muted-foreground/40'
												: cn('cursor-pointer', HEAT_BG[cell.level]),
											cell.isToday &&
												'ring-2 ring-orange-400 ring-offset-2 ring-offset-card',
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
	</section>

	<section class="elevation-1 rounded-2xl border-border bg-card p-5">
		<header class="mb-5 flex items-center justify-between gap-3">
			<h2 class="font-display text-lg font-semibold text-foreground">
				Statistik
			</h2>
			<Select.Root
				type="single"
				value={String(activeMonth)}
				onValueChange={(value) => {
					const next = Number(value);
					if (next >= 1 && next <= 12) activeMonth = next;
				}}
			>
				<Select.Trigger
					aria-label="Filter bulan"
					size="sm"
					class="min-w-28 font-medium"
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
					<Skeleton class="h-[68px] rounded-xl" />
					<Skeleton class="h-[68px] rounded-xl" />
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

				<div class="border-t border-dashed border-border/70 pt-5">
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
								class="h-full w-full origin-left rounded-full bg-emerald-500 transition-transform duration-500 ease-out"
							></div>
						</div>
						<span class="text-sm font-semibold text-foreground tabular-nums">
							{consistencyPct}%
						</span>
					</div>
				</div>

				<div class="border-t border-dashed border-border/70 pt-5">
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
	</section>
</div>
