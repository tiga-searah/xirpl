<script lang="ts">
	import IconArrowLeft from '@tabler/icons-svelte-runes/icons/arrow-left';
	import IconPrinter from '@tabler/icons-svelte-runes/icons/printer';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import {
		formatIndonesianMonth,
		getMonthRange,
		INDONESIAN_MONTHS,
		isValidDateString,
		parseYearMonth,
		toWibDateString,
	} from '#lib/features/journals/journal-dates.js';
	import type {
		ClassJournalStudent,
		ClassJournalSummary,
	} from '#lib/features/journals/types.js';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';

	const SCHOOL_LABEL = 'XI RPL SMK N 1 Kandeman';
	const STUDENTS_PER_PAGE = 6;

	const MODULES = [
		{ key: 'checkin', label: 'Kehadiran', color: '#0ea5e9', maxPoints: 30 },
		{ key: 'worship', label: 'Ibadah', color: '#8b5cf6', maxPoints: 20 },
		{ key: 'exercise', label: 'Olahraga', color: '#10b981', maxPoints: 25 },
		{ key: 'study', label: 'Belajar', color: '#f59e0b', maxPoints: 25 },
	] as const;

	const AVATAR_COLORS = [
		'#ef4444',
		'#0ea5e9',
		'#8b5cf6',
		'#10b981',
		'#1e88e5',
		'#ec4899',
		'#f59e0b',
		'#14b8a6',
		'#6366f1',
		'#f97316',
	] as const;

	const SCORE_BUCKETS = [
		{ key: '0-20', label: '0–20', color: '#ef4444' },
		{ key: '21-40', label: '21–40', color: '#f59e0b' },
		{ key: '41-60', label: '41–60', color: '#eab308' },
		{ key: '61-80', label: '61–80', color: '#a3e635' },
		{ key: '81-100', label: '81–100', color: '#10b981' },
	] as const;

	const todayWib = toWibDateString();
	const currentMonth = parseYearMonth(todayWib);
	const defaultFrom = getMonthRange(currentMonth.year, currentMonth.month).from;

	let from = $derived.by(() => {
		const raw = page.url.searchParams.get('from');
		return isValidDateString(raw) ? raw : defaultFrom;
	});
	let to = $derived.by(() => {
		const raw = page.url.searchParams.get('to');
		return isValidDateString(raw) ? raw : todayWib;
	});

	let data = $state.raw<ClassJournalSummary | null>(null);
	let loading = $state(true);
	let error = $state<string | null>(null);

	function toDateKey(value: Date | string): string {
		if (typeof value === 'string') return value.slice(0, 10);
		return new Date(value.getTime() + 7 * 60 * 60 * 1000)
			.toISOString()
			.slice(0, 10);
	}

	function handleBack() {
		if (typeof window !== 'undefined' && window.history.length > 1) {
			window.history.back();
		} else {
			void goto(`/journals/habit/summary?from=${from}&to=${to}`);
		}
	}

	function avatarColor(seed: string) {
		let hash = 0;
		for (let i = 0; i < seed.length; i += 1) {
			hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
		}
		return AVATAR_COLORS[hash % AVATAR_COLORS.length];
	}

	function initialLetter(name: string) {
		return name.trim().charAt(0).toUpperCase() || '?';
	}

	function formatPeriodLabel(rangeFrom: string, rangeTo: string) {
		const ym = parseYearMonth(rangeFrom);
		const bounds = getMonthRange(ym.year, ym.month);
		if (rangeFrom === bounds.from && rangeTo === bounds.to) {
			return formatIndonesianMonth(ym.year, ym.month);
		}
		const [fy, fm, fd] = rangeFrom.split('-').map(Number);
		const [ty, tm, td] = rangeTo.split('-').map(Number);
		const fromMonth = INDONESIAN_MONTHS[fm - 1]?.slice(0, 3) ?? '';
		const toMonth = INDONESIAN_MONTHS[tm - 1]?.slice(0, 3) ?? '';
		if (fy === ty) return `${fd} ${fromMonth} – ${td} ${toMonth} ${ty}`;
		return `${fd} ${fromMonth} ${fy} – ${td} ${toMonth} ${ty}`;
	}

	let periodLabel = $derived(
		data
			? formatPeriodLabel(
					toDateKey(data.from as Date | string),
					toDateKey(data.to as Date | string),
				)
			: formatPeriodLabel(from, to),
	);

	// ── Daily trend series (line + dots only, no area fill, 0–100 step 20) ──
	let dailyTrend = $derived.by(() => {
		if (!data || data.students.length === 0) return [];
		const dateSet = new Set<string>();
		for (const s of data.students) {
			for (const d of s.days) dateSet.add(toDateKey(d.date as Date | string));
		}
		const dates = [...dateSet].sort((a, b) => a.localeCompare(b));
		return dates.map((date) => {
			let sum = 0;
			let count = 0;
			for (const s of data.students) {
				const entry = s.days.find(
					(d) => toDateKey(d.date as Date | string) === date,
				);
				if (entry) {
					sum += entry.totalPoints;
					count += 1;
				}
			}
			const dayNum = Number(date.slice(8, 10));
			return {
				date,
				dayLabel: String(dayNum),
				value: count > 0 ? Math.round((sum / count) * 10) / 10 : 0,
			};
		});
	});

	let trendSvg = $derived.by(() => {
		const W = 680;
		const H = 225;
		const padL = 34;
		const padR = 12;
		const padT = 12;
		const padB = 26;
		const plotW = W - padL - padR;
		const plotH = H - padT - padB;
		if (dailyTrend.length === 0) return null;

		const step = dailyTrend.length === 1 ? 0 : plotW / (dailyTrend.length - 1);
		const points = dailyTrend.map((d, i) => ({
			x: padL + i * step,
			y: padT + (1 - Math.min(100, Math.max(0, d.value)) / 100) * plotH,
			dayLabel: d.dayLabel,
			value: d.value,
		}));
		const linePath = points
			.map(
				(p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`,
			)
			.join(' ');
		return { W, H, padL, padR, padT, padB, plotW, plotH, points, linePath };
	});

	// ── Module completed pie (flat slices, no stroke, outside 1-decimal labels) ──
	let pieSlices = $derived.by(() => {
		if (!data) return [];
		const avg = data.summary.averageModules;
		const values = MODULES.map((m) => ({
			...m,
			value: avg[m.key],
		}));
		const total = values.reduce((sum, item) => sum + item.value, 0);
		if (total <= 0) return [];

		const cx = 140;
		const cy = 135;
		const r = 86;
		const labelR = r + 26;
		let startAngle = -Math.PI / 2;
		return values.map((item) => {
			const pct = item.value / total;
			const angle = pct * Math.PI * 2;
			const endAngle = startAngle + angle;
			const midAngle = startAngle + angle / 2;
			const x1 = cx + r * Math.cos(startAngle);
			const y1 = cy + r * Math.sin(startAngle);
			const x2 = cx + r * Math.cos(endAngle);
			const y2 = cy + r * Math.sin(endAngle);
			const largeArc = angle > Math.PI ? 1 : 0;
			const lx = cx + labelR * Math.cos(midAngle);
			const ly = cy + labelR * Math.sin(midAngle);
			const path =
				pct >= 0.9999
					? `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx - 0.01} ${cy - r} Z`
					: `M ${cx} ${cy} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`;
			startAngle = endAngle;
			return {
				...item,
				pctLabel: `${(pct * 100).toFixed(1)}%`,
				path,
				lx,
				ly,
			};
		});
	});

	// ── Score distribution bar chart (color-coded buckets, horizontal gridlines, no bar labels) ──
	let barSvg = $derived.by(() => {
		if (!data) return null;
		const dist = data.summary.scoreDistribution;
		const raw = SCORE_BUCKETS.map((b) => ({
			...b,
			value: dist[b.key],
		}));
		const maxVal = Math.max(...raw.map((r) => r.value), 10);
		const stepSize =
			maxVal <= 20 ? 5 : maxVal <= 50 ? 10 : Math.ceil(maxVal / 40) * 10;
		const yMax = Math.ceil(maxVal / stepSize) * stepSize;
		const ticks: number[] = [];
		for (let t = 0; t <= yMax; t += stepSize) ticks.push(t);
		return {
			bars: raw.map((item) => ({
				...item,
				heightPct: (item.value / yMax) * 100,
			})),
			ticks,
			yMax,
		};
	});

	// ── Paginated student blocks (6 per A4 page, matching reference) ──
	let studentPages = $derived.by(() => {
		if (!data) return [] as ClassJournalStudent[][];
		const chunks: ClassJournalStudent[][] = [];
		for (let i = 0; i < data.students.length; i += STUDENTS_PER_PAGE) {
			chunks.push(data.students.slice(i, i + STUDENTS_PER_PAGE));
		}
		return chunks;
	});

	function getTimelineDates(student: ClassJournalStudent) {
		return [...student.days].sort((a, b) =>
			toDateKey(a.date as Date | string).localeCompare(
				toDateKey(b.date as Date | string),
			),
		);
	}

	function getModuleOpacity(
		day: ClassJournalStudent['days'][number],
		key: (typeof MODULES)[number]['key'],
		maxPoints: number,
	) {
		const pts =
			key === 'checkin'
				? day.checkinPoints
				: key === 'worship'
					? day.worshipPoints
					: key === 'exercise'
						? day.exercisePoints
						: day.studyPoints;
		if (pts <= 0) return 0;
		const ratio = Math.min(1, pts / maxPoints);
		if (ratio >= 0.85) return 1;
		if (ratio >= 0.5) return 0.65;
		return 0.4;
	}

	async function load(rangeFrom: string, rangeTo: string) {
		loading = true;
		error = null;
		try {
			const response = await api.journals.summary.get({
				query: { from: rangeFrom, to: rangeTo },
			});
			data = unwrapApi(response).data as ClassJournalSummary;
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) return;
			error =
				err instanceof ApiError
					? err.message
					: 'Laporan jurnal belum bisa dimuat.';
		} finally {
			loading = false;
		}
	}

	$effect(() => {
		void load(from, to);
	});
</script>

<svelte:head>
	<title>Cetak Rekap Jurnal ({from} – {to}) | XI RPL</title>
</svelte:head>

<div class="flex flex-col gap-6 print:block print:gap-0">
	<!-- Screen-only toolbar -->
	<div
		class="mx-auto flex w-full max-w-[210mm] items-center justify-between gap-3 print:hidden"
	>
		<Button
			variant="ghost"
			size="icon"
			onclick={handleBack}
			aria-label="Kembali"
			title="Kembali"
			class="group/back size-10 shrink-0 rounded-xl hover:bg-transparent active:bg-transparent dark:hover:bg-transparent [&_svg:not([class*=size-])]:size-6"
		>
			<IconArrowLeft
				stroke={2.25}
				class="transition-transform duration-200 ease-out group-hover/back:-translate-x-1"
			/>
		</Button>
		<Button disabled={loading || !data} onclick={() => window.print()}>
			<IconPrinter data-icon="inline-start" stroke={2} />
			Cetak PDF
		</Button>
	</div>

	{#if loading}
		<Skeleton class="mx-auto h-[297mm] w-full max-w-[210mm] rounded-2xl" />
	{:else if error || !data}
		<p class="text-danger-ink text-center text-sm">
			{error ?? 'Data laporan tidak tersedia.'}
		</p>
	{:else}
		<div class="flex flex-col items-center gap-8 print:block print:gap-0">
			<!-- ══ PAGE 1: OVERVIEW ══ -->
			<section
				class="a4-sheet relative flex w-full max-w-[210mm] flex-col overflow-hidden bg-white text-[#0a2540] shadow-lg sm:min-h-[297mm] print:h-[297mm] print:w-[210mm] print:shadow-none"
			>
				<!-- Full-bleed brand banner -->
				<header
					class="relative overflow-hidden border-b-[4px] border-[#1268b8] bg-[#1e88e5] px-10 py-7 text-center text-white"
				>
					<div
						class="pointer-events-none absolute inset-0 opacity-20"
						style="background-image: repeating-linear-gradient(-45deg, #ffffff 0, #ffffff 1px, transparent 2px, transparent 20px);"
						aria-hidden="true"
					></div>
					<svg
						class="pointer-events-none absolute -bottom-16 -left-16 size-56 text-white/10"
						viewBox="0 0 600 600"
						fill="none"
						aria-hidden="true"
					>
						<circle
							cx="300"
							cy="300"
							r="270"
							stroke="currentColor"
							stroke-width="36"
						/>
						<circle
							cx="300"
							cy="300"
							r="190"
							stroke="currentColor"
							stroke-width="36"
						/>
						<circle
							cx="300"
							cy="300"
							r="110"
							stroke="currentColor"
							stroke-width="36"
						/>
					</svg>
					<svg
						class="pointer-events-none absolute -top-16 -right-16 size-56 text-white/10"
						viewBox="0 0 600 600"
						fill="none"
						aria-hidden="true"
					>
						<circle
							cx="300"
							cy="300"
							r="270"
							stroke="currentColor"
							stroke-width="36"
						/>
						<circle
							cx="300"
							cy="300"
							r="190"
							stroke="currentColor"
							stroke-width="36"
						/>
						<circle
							cx="300"
							cy="300"
							r="110"
							stroke="currentColor"
							stroke-width="36"
						/>
					</svg>
					<div class="relative z-10">
						<h1
							class="font-display text-[34px] leading-tight font-bold tracking-tight"
						>
							Rekap Jurnal Kebiasaan
						</h1>
						<p
							class="font-display mt-1 text-[24px] leading-tight font-semibold text-white/95"
						>
							{periodLabel}
						</p>
					</div>
				</header>

				<div class="flex flex-1 flex-col px-[54px] pt-8 pb-7">
					<!-- 4 plain headline metrics (exact columns, no cards) -->
					<div class="grid grid-cols-4 gap-6">
						<div>
							<p class="text-[18px] font-bold text-[#0a2540]">Rate</p>
							<p
								class="mt-0.5 text-[30px] leading-tight font-normal text-[#0a2540] tabular-nums"
							>
								{data.summary.averageScore}%
							</p>
						</div>
						<div>
							<p class="text-[18px] font-bold text-[#0a2540]">Checkins</p>
							<p
								class="mt-0.5 text-[30px] leading-tight font-normal text-[#0a2540] tabular-nums"
							>
								{data.summary.completedDays}
							</p>
						</div>
						<div>
							<p class="text-[18px] font-bold text-[#0a2540]">Late</p>
							<p
								class="mt-0.5 text-[30px] leading-tight font-normal text-[#0a2540] tabular-nums"
							>
								{data.summary.lateCount}
							</p>
						</div>
						<div>
							<p class="text-[18px] font-bold text-[#0a2540]">Need Attention</p>
							<p
								class="mt-0.5 text-[30px] leading-tight font-normal text-[#0a2540] tabular-nums"
							>
								{data.summary.needAttentionCount}
							</p>
						</div>
					</div>

					<!-- Daily Trend Chart (line + dots only, grid 0..100 step 20) -->
					<div class="mt-9">
						<h2 class="text-[22px] font-bold text-[#0a2540]">Daily Trend</h2>
						{#if trendSvg}
							<svg
								viewBox={`0 0 ${trendSvg.W} ${trendSvg.H}`}
								class="mt-4 w-full"
								role="img"
								aria-label="Daily Trend"
							>
								{#each [0, 20, 40, 60, 80, 100] as tick (tick)}
									{const y = $derived(
										trendSvg.padT + (1 - tick / 100) * trendSvg.plotH,
									)}
									<line
										x1={trendSvg.padL}
										y1={y}
										x2={trendSvg.padL + trendSvg.plotW}
										y2={y}
										stroke="#e5e5e5"
										stroke-width="1"
									/>
									<text
										x={trendSvg.padL - 8}
										y={y + 3.5}
										text-anchor="end"
										fill="#0a2540"
										font-size="11"
									>
										{tick}
									</text>
								{/each}

								<path
									d={trendSvg.linePath}
									fill="none"
									stroke="#10b981"
									stroke-width="2.6"
									stroke-linecap="round"
									stroke-linejoin="round"
								/>

								{#each trendSvg.points as pt, i (pt.dayLabel + i)}
									<circle cx={pt.x} cy={pt.y} r="3" fill="#10b981" />
									<text
										x={pt.x}
										y={trendSvg.padT + trendSvg.plotH + 17}
										text-anchor="middle"
										fill="#0a2540"
										font-size="10"
									>
										{pt.dayLabel}
									</text>
								{/each}
							</svg>
						{:else}
							<p class="mt-4 text-sm text-[#5b7086]">Belum ada data harian.</p>
						{/if}
					</div>

					<!-- Lower 2-column charts: Module Completed + Score Distribution -->
					<div class="mt-9 grid grid-cols-2 gap-8">
						<div>
							<h2 class="text-[22px] font-bold text-[#0a2540]">
								Module Completed
							</h2>
							<div class="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1">
								{#each MODULES as mod (mod.key)}
									<div
										class="flex items-center gap-1.5 text-[12.5px] text-[#0a2540]"
									>
										<span
											class="inline-block size-2.5 rounded-full"
											style={`background:${mod.color}`}
										></span>
										<span>{mod.label}</span>
									</div>
								{/each}
							</div>
							{#if pieSlices.length > 0}
								<svg
									viewBox="0 0 280 270"
									class="mx-auto mt-1 w-full max-w-[280px] overflow-visible"
									role="img"
									aria-label="Module Completed"
								>
									{#each pieSlices as slice (slice.key)}
										<path d={slice.path} fill={slice.color} />
										<text
											x={slice.lx}
											y={slice.ly - 5}
											text-anchor="middle"
											dominant-baseline="middle"
											fill="#0a2540"
											font-size="11"
											font-weight="500"
										>
											{slice.label}
										</text>
										<text
											x={slice.lx}
											y={slice.ly + 7}
											text-anchor="middle"
											dominant-baseline="middle"
											fill="#0a2540"
											font-size="11"
											font-weight="500"
										>
											{slice.pctLabel}
										</text>
									{/each}
								</svg>
							{/if}
						</div>

						<div>
							<h2 class="text-[22px] font-bold text-[#0a2540]">
								Score Distribution
							</h2>
							{#if barSvg}
								<div class="relative mt-6 h-[220px]">
									<!-- Horizontal gridlines -->
									<div
										class="pointer-events-none absolute inset-x-0 top-2 bottom-6 flex flex-col justify-between"
									>
										{#each [...barSvg.ticks].reverse() as tick (tick)}
											<div class="flex items-center gap-2">
												<span
													class="w-5 text-right text-[11px] text-[#0a2540] tabular-nums"
												>
													{tick}
												</span>
												<div class="h-px flex-1 bg-[#e5e5e5]"></div>
											</div>
										{/each}
									</div>
									<!-- Colored bars -->
									<div
										class="absolute inset-x-0 top-2 bottom-6 flex items-end justify-between gap-2.5 pl-9 pr-2"
									>
										{#each barSvg.bars as bucket (bucket.key)}
											<div class="flex h-full flex-1 items-end">
												{#if bucket.value > 0}
													<div
														class="w-full rounded-t-[4px]"
														style={`height:${bucket.heightPct}%;background:${bucket.color};`}
													></div>
												{/if}
											</div>
										{/each}
									</div>
									<!-- Bucket labels -->
									<div
										class="absolute inset-x-0 bottom-0 flex justify-between gap-2.5 pl-9 pr-2"
									>
										{#each barSvg.bars as bucket (bucket.key)}
											<span
												class="flex-1 text-center text-[11px] text-[#0a2540]"
											>
												{bucket.label}
											</span>
										{/each}
									</div>
								</div>
							{/if}
						</div>
					</div>

					<!-- Footer -->
					<footer
						class="mt-auto flex items-center justify-between pt-4 text-[12px] text-[#9aa5b1]"
					>
						<span>{SCHOOL_LABEL}</span>
						<span>1</span>
					</footer>
				</div>
			</section>

			<!-- ══ PAGE 2+: PER STUDENTS (6 per page) ══ -->
			{#each studentPages as pageStudents, pageIdx (pageIdx)}
				<section
					class="a4-sheet print-break-before relative flex w-full max-w-[210mm] flex-col bg-white px-[54px] pt-10 pb-7 text-[#0a2540] shadow-lg sm:h-[297mm] print:h-[297mm] print:w-[210mm] print:shadow-none"
				>
					{#if pageIdx === 0}
						<h2 class="font-display mb-5 text-[22px] font-bold text-[#0a2540]">
							Per Students
						</h2>
					{/if}

					<div class="flex flex-col gap-7">
						{#each pageStudents as student (student.user.id)}
							{const days = $derived(getTimelineDates(student))}
							<article class="break-inside-avoid">
								<div class="flex items-center gap-3">
									<div
										class="flex size-[48px] shrink-0 items-center justify-center rounded-full text-[22px] font-bold text-white"
										style={`background:${avatarColor(student.user.id || student.user.displayName)}`}
									>
										{initialLetter(student.user.displayName)}
									</div>
									<div class="min-w-0">
										<p
											class="truncate text-[19px] leading-tight font-bold text-[#0a2540]"
										>
											{student.user.displayName}
										</p>
										<p class="mt-0.5 text-[13.5px] text-[#0a2540]/85">
											@{student.user.username}
										</p>
									</div>
								</div>

								<div class="mt-2 flex items-center gap-4">
									<div class="min-w-0 flex-1 space-y-0">
										{#each MODULES as mod (mod.key)}
											<div class="flex h-[15px] items-center gap-2">
												<span
													class="w-[64px] shrink-0 text-[11px] leading-none text-[#0a2540]"
												>
													{mod.label}
												</span>
												<div
													class="relative flex flex-1 items-center justify-between"
												>
													<div
														class="pointer-events-none absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-[#b4b4b4]"
														aria-hidden="true"
													></div>
													{#each days as day (toDateKey(
														day.date as Date | string,
													))}
														{const opacity = $derived(
															getModuleOpacity(day, mod.key, mod.maxPoints),
														)}
														<span
															class="relative z-10 flex size-[9px] items-center justify-center"
														>
															{#if opacity > 0}
																<span
																	class="inline-block size-[9px] rounded-full"
																	style={`background:${mod.color};opacity:${opacity};`}
																></span>
															{/if}
														</span>
													{/each}
												</div>
											</div>
										{/each}
										<div class="flex items-center gap-2 pt-1">
											<span class="w-[64px] shrink-0"></span>
											<div
												class="flex flex-1 justify-between text-[9px] leading-none text-[#0a2540] tabular-nums"
											>
												{#each days as day (toDateKey(
													day.date as Date | string,
												))}
													<span class="w-2 text-center">
														{Number(
															toDateKey(day.date as Date | string).slice(8, 10),
														)}
													</span>
												{/each}
											</div>
										</div>
									</div>

									<div class="w-[90px] shrink-0 space-y-1 text-[13.5px]">
										<div class="flex items-center justify-between gap-2">
											<span class="font-bold text-[#0a2540]">Rate</span>
											<span class="tabular-nums text-[#0a2540]">
												{student.averageScore}%
											</span>
										</div>
										<div class="flex items-center justify-between gap-2">
											<span class="font-bold text-[#0a2540]">Streaks</span>
											<span class="tabular-nums text-[#0a2540]">
												{student.maxStreak}
											</span>
										</div>
									</div>
								</div>
							</article>
						{/each}
					</div>

					<footer
						class="mt-auto flex items-center justify-between pt-4 text-[12px] text-[#9aa5b1]"
					>
						<span>{SCHOOL_LABEL}</span>
						<span>{pageIdx + 2}</span>
					</footer>
				</section>
			{/each}
		</div>
	{/if}
</div>

<style>
	@media print {
		.a4-sheet {
			margin: 0;
			border: 0;
			border-radius: 0;
		}
		.print-break-before {
			break-before: page;
			page-break-before: always;
		}
	}
</style>
