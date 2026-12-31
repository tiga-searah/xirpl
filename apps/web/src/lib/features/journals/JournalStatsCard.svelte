<script lang="ts">
	import InfoHint from '#lib/components/shared/InfoHint.svelte';
	import StreakIcon, {
		type StreakIconState,
	} from '#lib/components/shared/StreakIcon.svelte';
	import TrendArea from '#lib/components/shared/TrendArea.svelte';
	import * as Card from '#lib/components/ui/card/index.js';
	import * as Select from '#lib/components/ui/select/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import type { CheckinTodayData } from '#lib/features/home/types.js';
	import { cn } from '#lib/utils/cn.js';

	interface SummaryData {
		totalScore: number;
		averageScore: number;
		perfectDays: number;
		daysCount: number;
	}

	interface ModuleRow {
		key: string;
		label: string;
		dot: string;
		collected: number;
		target: number;
		pct: number;
	}

	let {
		monthName,
		activeMonth,
		months,
		loading,
		summary,
		trendSeries,
		streakState,
		streakCount,
		checkinToday,
		consistencyPct,
		moduleRows,
		onSelectMonth,
	}: {
		monthName: string;
		activeMonth: number;
		months: readonly string[];
		loading: boolean;
		summary: SummaryData | null;
		trendSeries: { name: string; value: number }[];
		streakState: StreakIconState;
		streakCount: number;
		checkinToday: CheckinTodayData | null;
		consistencyPct: number;
		moduleRows: ModuleRow[];
		onSelectMonth: (month: number) => void;
	} = $props();
</script>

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
				if (next >= 1 && next <= 12) onSelectMonth(next);
			}}
		>
			<Select.Trigger
				aria-label="Filter bulan"
				class="min-w-28 text-sm font-medium"
			>
				{monthName}
			</Select.Trigger>
			<Select.Content align="end">
				{#each months as label, idx (label)}
					<Select.Item value={String(idx + 1)} {label}>{label}</Select.Item>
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
						<span class="text-sm font-medium text-muted-foreground">poin</span>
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
				<div class="flex items-center gap-3 rounded-xl bg-muted/30 px-3.5 py-3">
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
							{:else if streakState === 'off'}
								Streak {streakCount} hari (belum check-in hari ini)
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
								Freeze aktif ({checkinToday?.streakAlert.freezesRemaining ?? 0}
								sisa). Absen hari ini untuk mempertahankan streak
							{:else if streakState === 'active'}
								Streak menyala hari ini
							{:else if streakState === 'off'}
								Absen hari ini agar streak tetap menyala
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
							<span class={cn('size-2 shrink-0 rounded-full', mod.dot)}></span>
							<span class="text-muted-foreground">{mod.label}</span>
							<span class="ml-auto font-semibold text-foreground tabular-nums">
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
