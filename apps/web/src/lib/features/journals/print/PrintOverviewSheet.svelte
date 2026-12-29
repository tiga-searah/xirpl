<script lang="ts">
	import type { ClassJournalSummary } from '#lib/features/journals/types.js';

	const SCHOOL_LABEL = 'XI RPL SMK N 1 Kandeman';

	const MODULES = [
		{ key: 'checkin', label: 'Kehadiran', color: '#0ea5e9', maxPoints: 30 },
		{ key: 'worship', label: 'Ibadah', color: '#8b5cf6', maxPoints: 20 },
		{ key: 'exercise', label: 'Olahraga', color: '#10b981', maxPoints: 25 },
		{ key: 'study', label: 'Belajar', color: '#f59e0b', maxPoints: 25 },
	] as const;

	const SCORE_BUCKETS = [
		{ key: '0-20', label: '0–20', color: '#ef4444' },
		{ key: '21-40', label: '21–40', color: '#f59e0b' },
		{ key: '41-60', label: '41–60', color: '#eab308' },
		{ key: '61-80', label: '61–80', color: '#a3e635' },
		{ key: '81-100', label: '81–100', color: '#10b981' },
	] as const;

	let {
		data,
		periodLabel,
	}: {
		data: ClassJournalSummary;
		periodLabel: string;
	} = $props();

	function toDateKey(value: Date | string): string {
		if (typeof value === 'string') return value.slice(0, 10);
		return new Date(value.getTime() + 7 * 60 * 60 * 1000)
			.toISOString()
			.slice(0, 10);
	}

	let dailyTrend = $derived.by(() => {
		if (data.students.length === 0) return [];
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

	let pieSlices = $derived.by(() => {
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

	let barSvg = $derived.by(() => {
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
</script>

<section
	class="a4-sheet relative flex w-full max-w-[210mm] flex-col overflow-hidden bg-white text-[#0a2540] shadow-lg sm:min-h-[297mm] print:h-[297mm] print:w-[210mm] print:shadow-none"
>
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

		<div class="mt-9 grid grid-cols-2 gap-8">
			<div>
				<h2 class="text-[22px] font-bold text-[#0a2540]">Module Completed</h2>
				<div class="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1">
					{#each MODULES as mod (mod.key)}
						<div class="flex items-center gap-1.5 text-[12.5px] text-[#0a2540]">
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
				<h2 class="text-[22px] font-bold text-[#0a2540]">Score Distribution</h2>
				{#if barSvg}
					<div class="relative mt-6 h-[220px]">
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
						<div
							class="absolute inset-x-0 bottom-0 flex justify-between gap-2.5 pl-9 pr-2"
						>
							{#each barSvg.bars as bucket (bucket.key)}
								<span class="flex-1 text-center text-[11px] text-[#0a2540]">
									{bucket.label}
								</span>
							{/each}
						</div>
					</div>
				{/if}
			</div>
		</div>

		<footer
			class="mt-auto flex items-center justify-between pt-4 text-[12px] text-[#9aa5b1]"
		>
			<span>{SCHOOL_LABEL}</span>
			<span>1</span>
		</footer>
	</div>
</section>

<style>
	@media print {
		.a4-sheet {
			margin: 0;
			border: 0;
			border-radius: 0;
		}
	}
</style>
