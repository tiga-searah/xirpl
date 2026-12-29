<script lang="ts">
	import type { ClassJournalStudent } from '#lib/features/journals/types.js';

	const SCHOOL_LABEL = 'XI RPL SMK N 1 Kandeman';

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

	let {
		students,
		pageNumber,
		showHeading = false,
	}: {
		students: ClassJournalStudent[];
		pageNumber: number;
		showHeading?: boolean;
	} = $props();

	function toDateKey(value: Date | string): string {
		if (typeof value === 'string') return value.slice(0, 10);
		return new Date(value.getTime() + 7 * 60 * 60 * 1000)
			.toISOString()
			.slice(0, 10);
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
</script>

<section
	class="a4-sheet print-break-before relative flex w-full max-w-[210mm] flex-col bg-white px-[54px] pt-10 pb-7 text-[#0a2540] shadow-lg sm:h-[297mm] print:h-[297mm] print:w-[210mm] print:shadow-none"
>
	{#if showHeading}
		<h2 class="font-display mb-5 text-[22px] font-bold text-[#0a2540]">
			Per Students
		</h2>
	{/if}

	<div class="flex flex-col gap-7">
		{#each students as student (student.user.id)}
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
								<div class="relative flex flex-1 items-center justify-between">
									<div
										class="pointer-events-none absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-[#b4b4b4]"
										aria-hidden="true"
									></div>
									{#each days as day (toDateKey(day.date as Date | string))}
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
								{#each days as day (toDateKey(day.date as Date | string))}
									<span class="w-2 text-center">
										{Number(toDateKey(day.date as Date | string).slice(8, 10))}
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
		<span>{pageNumber}</span>
	</footer>
</section>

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
