<script lang="ts">
	import IconArrowLeft from '@tabler/icons-svelte-runes/icons/arrow-left';
	import IconCalendarEvent from '@tabler/icons-svelte-runes/icons/calendar-event';
	import IconClock from '@tabler/icons-svelte-runes/icons/clock';
	import IconShieldExclamation from '@tabler/icons-svelte-runes/icons/shield-exclamation';
	import { fly } from 'svelte/transition';
	import InfoHint from '#lib/components/shared/InfoHint.svelte';
	import StreakIcon from '#lib/components/shared/StreakIcon.svelte';
	import TrendArea from '#lib/components/shared/TrendArea.svelte';
	import UserAvatar from '#lib/components/shared/UserAvatar.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import { cn } from '#lib/utils/cn.js';
	import HeatCalendar from './charts/HeatCalendar.svelte';
	import ModuleRadar from './charts/ModuleRadar.svelte';
	import JournalDayDetail from './JournalDayDetail.svelte';
	import JournalStat from './JournalStat.svelte';
	import {
		formatIndonesianMonth,
		formatJournalDateHeading,
		parseYearMonth,
	} from './journal-dates.js';
	import type { ClassJournalStudent, JournalSummaryModules } from './types.js';

	const MODULE_TARGETS: JournalSummaryModules = {
		checkin: 30,
		worship: 20,
		exercise: 25,
		study: 25,
	};

	const MODULE_META = [
		{ key: 'checkin', label: 'Hadir', dot: 'bg-brand' },
		{ key: 'worship', label: 'Ibadah', dot: 'bg-streak' },
		{ key: 'exercise', label: 'Olahraga', dot: 'bg-success' },
		{ key: 'study', label: 'Belajar', dot: 'bg-warning' },
	] as const;

	let {
		student,
		from,
		to,
		daysCount,
		onBack,
	}: {
		student: ClassJournalStudent;
		from: string;
		to: string;
		daysCount: number;
		onBack: () => void;
	} = $props();

	let selectedDate = $state<string | null>(null);
	let reduce = $state(false);

	$effect(() => {
		if (typeof window === 'undefined') return;
		reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	});

	$effect(() => {
		const days = student.days;
		if (!days.length) {
			selectedDate = null;
			return;
		}
		const latest = [...days].sort((a, b) => b.date.localeCompare(a.date))[0];
		selectedDate = latest?.date ?? null;
	});

	let selectedDay = $derived(
		selectedDate
			? (student.days.find((item) => item.date === selectedDate) ?? null)
			: null,
	);

	let loggedDays = $derived(
		student.days.filter((item) => item.totalPoints > 0).length,
	);

	let trendSeries = $derived(
		[...student.days]
			.sort((a, b) => a.date.localeCompare(b.date))
			.map((item) => ({
				day: Number(item.date.slice(-2)) || 1,
				value: Math.min(100, Math.max(0, item.totalPoints)),
			})),
	);

	let monthLabel = $derived.by(() => {
		const target = selectedDate ?? student.days[0]?.date ?? from;
		const { year, month } = parseYearMonth(target);
		return formatIndonesianMonth(year, month);
	});

	function formatModuleValue(value: number) {
		return Number.isInteger(value) ? String(value) : value.toFixed(1);
	}

	function modulePct(value: number, max: number) {
		return Math.min(100, Math.max(0, Math.round((value / max) * 100)));
	}
</script>

<div in:fly={{ y: reduce ? 0 : 12, duration: reduce ? 0 : 350 }}>
	<div class="mb-6 flex flex-wrap items-center justify-between gap-4">
		<div class="min-w-0">
			<Tooltip.Root>
				<Tooltip.Trigger>
					{#snippet child({ props })}
						<Button
							{...props}
							variant="ghost"
							size="icon"
							onclick={onBack}
							aria-label="Kembali ke semua anggota"
							class="group/back mb-2 size-10 shrink-0 rounded-xl hover:bg-transparent active:bg-transparent dark:hover:bg-transparent [&_svg:not([class*=size-])]:size-6"
						>
							<IconArrowLeft
								stroke={2.25}
								class="transition-transform duration-200 ease-out group-hover/back:-translate-x-1"
							/>
						</Button>
					{/snippet}
				</Tooltip.Trigger>
				<Tooltip.Content>Kembali</Tooltip.Content>
			</Tooltip.Root>
			<div class="flex items-center gap-3">
				<UserAvatar
					name={student.user.displayName}
					src={student.user.avatarUrl}
					size="default"
				/>
				<div class="min-w-0">
					<h2
						class="font-display truncate text-2xl font-medium tracking-tight text-foreground"
					>
						{student.user.displayName}
					</h2>
					<p class="truncate text-sm text-muted-foreground tabular-nums">
						@{student.user.username} · {loggedDays} dari {daysCount} hari terisi
					</p>
				</div>
			</div>
		</div>

		<div
			class="flex flex-col items-start gap-1 sm:flex-row sm:items-baseline sm:gap-4"
		>
			<div class="flex items-baseline gap-2">
				<span
					class="font-display text-3xl font-medium text-foreground tabular-nums"
				>
					{student.totalScore}
				</span>
				<span class="text-sm text-muted-foreground">total poin</span>
			</div>
			<div
				class="flex items-baseline gap-1.5 border-t border-border/50 pt-1 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-4"
			>
				<span
					class="font-display text-2xl font-medium text-foreground tabular-nums"
				>
					{Math.round(student.averageScore)}%
				</span>
				<span class="text-xs text-muted-foreground">rata-rata harian</span>
			</div>
		</div>
	</div>

	<div class="grid grid-cols-2 gap-4 lg:grid-cols-4">
		<JournalStat
			icon={StreakIcon}
			label="Streak terbaik"
			value={student.maxStreak}
			hint="hari berturut-turut"
			tone="streak"
			info="Rentetan hari berturut-turut terbaik pada rentang tanggal ini."
		/>
		<JournalStat
			icon={IconCalendarEvent}
			label="Hari penuh"
			value={student.perfectDays}
			hint={`dari ${daysCount} hari`}
			tone="success"
			info="Jumlah hari di mana seluruh modul jurnal tuntas dengan skor sempurna."
		/>
		<JournalStat
			icon={IconClock}
			label="Terlambat"
			value={student.lateCount}
			hint="absen lewat batas"
			tone="brand"
			info="Berapa kali anggota ini tercatat hadir atau bangun pagi melewati batas waktu."
		/>
		<JournalStat
			icon={IconShieldExclamation}
			label="Tanpa absen"
			value={student.absentCount}
			hint="tidak tercatat hadir"
			tone="danger"
			info="Jumlah hari tanpa catatan kehadiran pada rentang tanggal ini."
		/>
	</div>

	<div class="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
		<section
			class="border rounded-2xl border-border bg-card p-5 sm:p-6 lg:col-span-2"
		>
			<header class="mb-4">
				<h3
					class="font-display flex items-center gap-2 text-lg font-medium text-foreground"
				>
					Tren harian
					<InfoHint
						label="Tren harian"
						text="Skor keterisian jurnal anggota ini per tanggal (0–100%)."
					/>
				</h3>
			</header>
			<TrendArea
				series={trendSeries}
				name={student.user.displayName}
				color="var(--brand)"
			/>
		</section>

		<section class="border rounded-2xl border-border bg-card p-5 sm:p-6">
			<header class="mb-4">
				<h3
					class="font-display flex items-center gap-2 text-lg font-medium text-foreground"
				>
					Profil modul
					<InfoHint
						label="Profil modul"
						text="Rata-rata skor tiap modul dibandingkan target harian pada rentang tanggal ini."
					/>
				</h3>
			</header>
			<ModuleRadar
				modules={student.averageModules}
				maxScores={MODULE_TARGETS}
			/>
			<div
				class="mt-4 grid grid-cols-1 gap-x-4 gap-y-2.5 border-t border-border/70 pt-4 sm:grid-cols-2"
			>
				{#each MODULE_META as mod (mod.key)}
					{const avg = $derived(student.averageModules[mod.key])}
					{const target = $derived(MODULE_TARGETS[mod.key])}
					<div class="flex items-center gap-2">
						<span class={cn('size-2 shrink-0 rounded-full', mod.dot)}></span>
						<span class="text-sm text-muted-foreground">{mod.label}</span>
						<span
							class="ml-auto text-sm font-medium text-foreground tabular-nums"
						>
							{formatModuleValue(avg)}/{target}
							<span class="text-xs font-normal text-muted-foreground">
								({modulePct(avg, target)}%)
							</span>
						</span>
					</div>
				{/each}
			</div>
		</section>

		<section class="border rounded-2xl border-border bg-card p-5 sm:p-6">
			<header class="mb-4">
				<h3
					class="font-display flex items-center gap-2 text-lg font-medium text-foreground"
				>
					Kalender {monthLabel}
					<InfoHint
						label="Kalender"
						text="Warna tiap tanggal menunjukkan tingkat capaian skor hari itu. Klik tanggal untuk melihat rinciannya."
					/>
				</h3>
			</header>
			<HeatCalendar
				days={student.days}
				{selectedDate}
				onSelect={(d) => {
					selectedDate = d;
				}}
			/>
		</section>

		<section
			class="border rounded-2xl border-border bg-card p-5 sm:p-6 lg:col-span-2"
		>
			<header class="mb-4">
				<h3 class="font-display text-lg font-medium text-foreground">
					{selectedDate
						? `Rincian ${formatJournalDateHeading(selectedDate)}`
						: 'Rincian hari'}
				</h3>
			</header>
			<JournalDayDetail
				day={selectedDay}
				picked={selectedDate !== null}
				date={selectedDate}
			/>
		</section>
	</div>

	<div class="mt-6 flex flex-wrap items-center justify-between gap-3">
		<p class="text-xs text-muted-foreground tabular-nums">
			Rentang rekap: {from} s.d. {to}
		</p>
		<Button variant="outline" href={`/u/${student.user.username}`}>
			Buka profil lengkap
		</Button>
	</div>
</div>
