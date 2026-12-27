<script lang="ts">
	import IconArrowsSort from '@tabler/icons-svelte-runes/icons/arrows-sort';
	import IconClock from '@tabler/icons-svelte-runes/icons/clock';
	import IconLock from '@tabler/icons-svelte-runes/icons/lock';
	import IconRotate2 from '@tabler/icons-svelte-runes/icons/rotate-2';
	import IconSearch from '@tabler/icons-svelte-runes/icons/search';
	import IconShieldExclamation from '@tabler/icons-svelte-runes/icons/shield-exclamation';
	import IconTrendingUp from '@tabler/icons-svelte-runes/icons/trending-up';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import InfoHint from '#lib/components/shared/InfoHint.svelte';
	import StreakIcon from '#lib/components/shared/StreakIcon.svelte';
	import TrendArea from '#lib/components/shared/TrendArea.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import * as Select from '#lib/components/ui/select/index.js';
	import ModuleBars from './charts/ModuleBars.svelte';
	import ModuleRadar from './charts/ModuleRadar.svelte';
	import ScoreDistributionChart from './charts/ScoreDistributionChart.svelte';
	import JournalMemberDetail from './JournalMemberDetail.svelte';
	import JournalMemberTable from './JournalMemberTable.svelte';
	import JournalStat from './JournalStat.svelte';
	import JournalSummarySkeleton from './JournalSummarySkeleton.svelte';
	import type { ClassJournalStudent, ClassJournalSummary } from './types.js';

	type SortKey =
		| 'score-desc'
		| 'score-asc'
		| 'name-asc'
		| 'late-desc'
		| 'absent-desc'
		| 'streak-desc';

	const SORT_OPTIONS: Array<{ key: SortKey; label: string }> = [
		{ key: 'score-desc', label: 'Skor tertinggi' },
		{ key: 'score-asc', label: 'Skor terendah' },
		{ key: 'name-asc', label: 'Nama A–Z' },
		{ key: 'late-desc', label: 'Terlambat terbanyak' },
		{ key: 'absent-desc', label: 'Absen terbanyak' },
		{ key: 'streak-desc', label: 'Streak tertinggi' },
	];

	let {
		from,
		to,
		selectedMember = null,
		onMeta,
		onSelectMember,
		onBackMember,
	}: {
		from: string;
		to: string;
		selectedMember?: string | null;
		onMeta?: (meta: { studentCount: number; daysCount: number } | null) => void;
		onSelectMember?: (student: ClassJournalStudent) => void;
		onBackMember?: () => void;
	} = $props();

	let data = $state.raw<ClassJournalSummary | null>(null);
	let loading = $state(true);
	let error = $state<string | null>(null);
	let forbidden = $state(false);
	let search = $state('');
	let sort = $state<SortKey>('score-desc');
	let attentionOnly = $state(false);

	let activeStudent = $derived.by(() => {
		if (!selectedMember || !data) return null;
		return (
			data.students.find((item) => item.user.username === selectedMember) ??
			null
		);
	});

	let currentSortLabel = $derived(
		SORT_OPTIONS.find((opt) => opt.key === sort)?.label ??
			SORT_OPTIONS[0].label,
	);

	let hasFilter = $derived(search.trim().length > 0 || attentionOnly);

	let filteredStudents = $derived.by(() => {
		const list = data?.students ?? [];
		const q = search.trim().toLowerCase();
		const filtered = list.filter((item) => {
			if (attentionOnly && item.averageScore >= 50) return false;
			if (!q) return true;
			return (
				item.user.displayName.toLowerCase().includes(q) ||
				item.user.username.toLowerCase().includes(q)
			);
		});
		return [...filtered].sort((a, b) => {
			switch (sort) {
				case 'score-asc':
					return a.averageScore - b.averageScore;
				case 'name-asc':
					return a.user.displayName.localeCompare(b.user.displayName, 'id');
				case 'late-desc':
					return b.lateCount - a.lateCount || b.averageScore - a.averageScore;
				case 'absent-desc':
					return (
						b.absentCount - a.absentCount || a.averageScore - b.averageScore
					);
				case 'streak-desc':
					return b.maxStreak - a.maxStreak || b.averageScore - a.averageScore;
				default:
					return b.averageScore - a.averageScore;
			}
		});
	});

	let dailyTrend = $derived.by(() => {
		const byDate = new Map<string, { sum: number; count: number }>();
		for (const student of data?.students ?? []) {
			for (const day of student.days) {
				const key =
					(day.date as unknown) instanceof Date
						? (day.date as unknown as Date).toISOString().slice(0, 10)
						: String(day.date).slice(0, 10);
				const entry = byDate.get(key);
				if (entry) {
					entry.sum += day.totalPoints;
					entry.count += 1;
				} else {
					byDate.set(key, { sum: day.totalPoints, count: 1 });
				}
			}
		}
		return [...byDate.entries()]
			.sort(([a], [b]) => a.localeCompare(b))
			.map(([date, { sum, count }]) => ({
				day: Number(date.slice(-2)) || 1,
				value: Math.min(100, Math.max(0, sum / count)),
			}));
	});

	let streakingCount = $derived(
		(data?.students ?? []).filter((student) => student.maxStreak >= 3).length,
	);

	let classTotalModules = $derived.by(() => {
		const totals = { worship: 0, checkin: 0, exercise: 0, study: 0 };
		for (const student of data?.students ?? []) {
			totals.worship += student.totalModules.worship;
			totals.checkin += student.totalModules.checkin;
			totals.exercise += student.totalModules.exercise;
			totals.study += student.totalModules.study;
		}
		return totals;
	});

	let classMaxModules = $derived.by(() => {
		const factor = (data?.studentCount ?? 0) * (data?.daysCount ?? 0);
		return {
			worship: factor * 20,
			checkin: factor * 30,
			exercise: factor * 25,
			study: factor * 25,
		};
	});

	let studentScoreDistribution = $derived.by(() => {
		const buckets = {
			'0-20': 0,
			'21-40': 0,
			'41-60': 0,
			'61-80': 0,
			'81-100': 0,
		};
		for (const student of data?.students ?? []) {
			const score = student.averageScore;
			if (score <= 20) buckets['0-20'] += 1;
			else if (score <= 40) buckets['21-40'] += 1;
			else if (score <= 60) buckets['41-60'] += 1;
			else if (score <= 80) buckets['61-80'] += 1;
			else buckets['81-100'] += 1;
		}
		return buckets;
	});

	function resetFilters() {
		search = '';
		attentionOnly = false;
	}

	async function load(rangeFrom: string, rangeTo: string) {
		loading = true;
		error = null;
		forbidden = false;
		try {
			const response = await api.journals.summary.get({
				query: { from: rangeFrom, to: rangeTo },
			});
			const result = unwrapApi(response).data as ClassJournalSummary;
			data = {
				...result,
				students: result.students.map((student) => ({
					...student,
					days: student.days.map((day) => ({
						...day,
						date:
							(day.date as unknown) instanceof Date
								? (day.date as unknown as Date).toISOString().slice(0, 10)
								: String(day.date).slice(0, 10),
					})),
				})),
			};
			onMeta?.({
				studentCount: result.studentCount,
				daysCount: result.daysCount,
			});
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) return;
			onMeta?.(null);
			if (err instanceof ApiError && err.status === 403) {
				forbidden = true;
				return;
			}
			error =
				err instanceof ApiError
					? err.message
					: 'Rekap kelas belum bisa dimuat.';
		} finally {
			loading = false;
		}
	}

	$effect(() => {
		void load(from, to);
	});
</script>

{#if forbidden}
	<Empty.Root class="rounded-3xl border-2 border-dashed border-border p-10">
		<Empty.Header>
			<Empty.Media variant="icon">
				<IconLock stroke={2} />
			</Empty.Media>
			<Empty.Title>Akses terbatas</Empty.Title>
			<Empty.Description>
				Kamu tidak memiliki izin untuk melihat rekap jurnal kelas.
			</Empty.Description>
		</Empty.Header>
		<Empty.Content>
			<Button variant="outline" href="/journals/habit"
				>Kembali ke jurnal saya</Button
			>
		</Empty.Content>
	</Empty.Root>
{:else if error}
	<Empty.Root class="rounded-3xl border-2 border-dashed border-border p-10">
		<Empty.Header>
			<Empty.Title>Rekap gagal dimuat</Empty.Title>
			<Empty.Description>{error}</Empty.Description>
		</Empty.Header>
		<Empty.Content>
			<Button variant="outline" onclick={() => void load(from, to)}>
				<IconRotate2 class="size-4" stroke={2} />
				Coba lagi
			</Button>
		</Empty.Content>
	</Empty.Root>
{:else if loading || !data}
	<JournalSummarySkeleton bare />
{:else if activeStudent}
	<JournalMemberDetail
		student={activeStudent}
		{from}
		{to}
		daysCount={data.daysCount}
		onBack={() => onBackMember?.()}
	/>
{:else}
	<div class="grid grid-cols-2 gap-4 lg:grid-cols-4">
		<JournalStat
			icon={IconTrendingUp}
			label="Rata-rata kelas"
			value={`${data.summary.averageScore}%`}
			hint={`${data.daysCount} hari tercatat`}
			tone="emerald"
			info="Rata-rata skor keterisian jurnal seluruh anggota pada periode ini."
		/>
		<JournalStat
			icon={StreakIcon}
			label="Sedang streak"
			value={String(streakingCount)}
			hint="anggota ≥ 3 hari beruntun"
			tone="orange"
			info="Jumlah anggota dengan rentetan minimal 3 hari berturut-turut pada periode ini."
		/>
		<JournalStat
			icon={IconClock}
			label="Keterlambatan"
			value={String(data.summary.lateCount)}
			hint="absen lewat batas periode ini"
			tone="sky"
			info="Jumlah catatan presensi atau bangun pagi yang melewati batas waktu."
		/>
		<JournalStat
			icon={IconShieldExclamation}
			label="Perlu perhatian"
			value={String(data.summary.needAttentionCount)}
			hint="di bawah 50%"
			tone="rose"
			info="Jumlah anggota dengan rata-rata skor jurnal di bawah 50% pada periode ini."
		/>
	</div>

	<div class="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
		<Card.Root class="lg:col-span-2">
			<Card.Header>
				<Card.Title
					class="font-display flex items-center gap-2 text-lg font-semibold"
				>
					Tren harian kelas
					<InfoHint
						label="Tren harian kelas"
						text="Tiap titik menunjukkan rata-rata skor harian seluruh anggota kelas (0–100)."
					/>
				</Card.Title>
			</Card.Header>
			<Card.Content>
				<TrendArea
					series={dailyTrend}
					color="var(--success)"
					name="Rata-rata"
					height={220}
				/>
			</Card.Content>
		</Card.Root>

		<Card.Root>
			<Card.Header>
				<Card.Title
					class="font-display flex items-center gap-2 text-lg font-semibold"
				>
					Ketuntasan modul
					<InfoHint
						label="Ketuntasan modul"
						text="Perbandingan total poin terkumpul dari seluruh anggota kelas dengan target maksimal periode ini."
					/>
				</Card.Title>
			</Card.Header>
			<Card.Content>
				<ModuleRadar
					modules={data.summary.averageModules}
					totalModules={classTotalModules}
					maxTotalModules={classMaxModules}
					height={220}
				/>
			</Card.Content>
		</Card.Root>

		<Card.Root>
			<Card.Header>
				<Card.Title
					class="font-display flex items-center gap-2 text-lg font-semibold"
				>
					Sebaran skor
					<InfoHint
						label="Sebaran skor"
						text="Berapa anggota yang jatuh di tiap rentang poin. Menunjukkan apakah kelas merata atau terbelah antara yang rajin dan yang tertinggal."
					/>
				</Card.Title>
			</Card.Header>
			<Card.Content>
				<ScoreDistributionChart
					distribution={studentScoreDistribution}
					height={220}
				/>
			</Card.Content>
		</Card.Root>

		<Card.Root class="lg:col-span-2">
			<Card.Header>
				<Card.Title
					class="font-display flex items-center gap-2 text-lg font-semibold"
				>
					Total poin per modul
					<InfoHint
						label="Total poin per modul"
						text="Akumulasi seluruh poin yang dikumpulkan seluruh anggota kelas per modul dibanding target maksimal."
					/>
				</Card.Title>
			</Card.Header>
			<Card.Content>
				<ModuleBars
					modules={classTotalModules}
					maxModules={classMaxModules}
					height={220}
				/>
			</Card.Content>
		</Card.Root>
	</div>

	<Card.Root class="mt-6">
		<Card.Header
			class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
		>
			<Card.Title
				class="font-display flex items-center gap-2 text-lg font-semibold"
			>
				Daftar anggota
				<InfoHint
					label="Daftar anggota"
					text="Ringkasan capaian jurnal tiap anggota pada periode ini. Klik satu nama untuk melihat statistik lengkapnya."
				/>
			</Card.Title>
			<div
				class="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center"
			>
				<div class="relative flex-1 sm:flex-initial">
					<IconSearch
						class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
						stroke={2}
					/>
					<Input
						bind:value={search}
						placeholder="Cari nama / @username"
						class="h-10 w-full rounded-xl pl-9 sm:w-56"
					/>
				</div>

				<Select.Root type="single" bind:value={sort}>
					<Select.Trigger
						aria-label="Urutkan berdasarkan"
						class="h-10 w-full justify-between gap-2 rounded-xl sm:w-auto"
					>
						<span class="flex items-center gap-2">
							<IconArrowsSort class="size-4 text-muted-foreground" stroke={2} />
							<span>{currentSortLabel}</span>
						</span>
					</Select.Trigger>
					<Select.Content align="end" class="w-52 rounded-xl">
						<Select.Group>
							<Select.Label class="text-xs text-muted-foreground">
								Urutkan Berdasarkan
							</Select.Label>
							<Select.Separator />
							{#each SORT_OPTIONS as opt (opt.key)}
								<Select.Item
									value={opt.key}
									label={opt.label}
									class="cursor-pointer rounded-lg font-medium"
								>
									{opt.label}
								</Select.Item>
							{/each}
						</Select.Group>
					</Select.Content>
				</Select.Root>

				<Button
					variant={attentionOnly ? 'secondary' : 'outline'}
					class="h-10 rounded-xl"
					onclick={() => (attentionOnly = !attentionOnly)}
				>
					{attentionOnly ? 'Perlu perhatian' : 'Semua'}
				</Button>
			</div>
		</Card.Header>

		<Card.Content class="px-0">
			<JournalMemberTable
				students={filteredStudents}
				daysCount={data.daysCount}
				loading={false}
				{hasFilter}
				onReset={resetFilters}
				onSelect={(student) => onSelectMember?.(student)}
			/>
		</Card.Content>
	</Card.Root>
{/if}
