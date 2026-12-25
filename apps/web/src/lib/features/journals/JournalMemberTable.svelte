<script lang="ts">
	import IconChevronRight from '@tabler/icons-svelte-runes/icons/chevron-right';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { cn } from '#lib/utils/cn.js';
	import type { ClassJournalStudent } from './types.js';

	const SKELETON_ROWS = Array.from({ length: 8 }, (_, i) => i);

	const MODULE_COLUMNS = [
		{ key: 'worship', label: 'Ibadah', dailyMax: 20 },
		{ key: 'checkin', label: 'Hadir', dailyMax: 30 },
		{ key: 'exercise', label: 'Olahraga', dailyMax: 25 },
		{ key: 'study', label: 'Belajar', dailyMax: 25 },
	] as const;

	let {
		students,
		daysCount = 1,
		loading = false,
		hasFilter = false,
		onReset,
		onSelect,
	}: {
		students: ClassJournalStudent[];
		daysCount?: number;
		loading?: boolean;
		hasFilter?: boolean;
		onReset?: () => void;
		onSelect: (student: ClassJournalStudent) => void;
	} = $props();

	let safeDays = $derived(Math.max(1, daysCount));

	function scoreBarClass(score: number) {
		if (score >= 80) return 'bg-success';
		if (score >= 60) return 'bg-lime-400';
		if (score >= 40) return 'bg-yellow-400';
		if (score >= 20) return 'bg-streak';
		return 'bg-danger';
	}

	function formatTotal(value: number) {
		return Number.isInteger(value) ? String(value) : value.toFixed(1);
	}

	function modulePct(value: number, max: number) {
		if (max <= 0) return 0;
		return Math.min(100, Math.max(0, Math.round((value / max) * 100)));
	}
</script>

{#if loading}
	<div class="overflow-x-auto px-4 py-3">
		<Skeleton class="mb-4 h-7 w-full max-w-3xl rounded-lg" />
		<div class="space-y-2.5">
			{#each SKELETON_ROWS as i (i)}
				<Skeleton class="h-11 w-full rounded-xl" />
			{/each}
		</div>
	</div>
{:else if !students.length}
	<div class="flex flex-col items-center gap-2 px-4 py-10 text-center">
		<p class="text-sm text-muted-foreground">
			{hasFilter
				? 'Tidak ada anggota yang cocok dengan pencarian ini'
				: 'Belum ada data anggota untuk rentang tanggal ini'}
		</p>
		{#if hasFilter && onReset}
			<button
				type="button"
				onclick={onReset}
				class="cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium text-primary transition-colors hover:bg-secondary"
			>
				Reset pencarian
			</button>
		{/if}
	</div>
{:else}
	<div class="overflow-x-auto">
		<table class="w-full min-w-3xl text-sm">
			<thead>
				<tr
					class="border-b border-dashed border-border/70 bg-muted/30 text-left text-xs font-medium text-muted-foreground"
				>
					<th
						class="sticky left-0 z-10 border-r border-dashed border-border/50 bg-muted px-4 py-3"
					>
						Anggota
					</th>
					<th class="px-4 py-3">Rata-rata</th>
					{#each MODULE_COLUMNS as col (col.key)}
						<th class="px-4 py-3">{col.label}</th>
					{/each}
					<th class="px-4 py-3">Telat</th>
					<th class="px-4 py-3">Absen</th>
					<th class="w-10 px-2 py-3"><span class="sr-only">Detail</span></th>
				</tr>
			</thead>
			<tbody>
				{#each students as student (student.user.id)}
					{const clampedScore = $derived(
						Math.min(100, Math.max(0, Math.round(student.averageScore))),
					)}
					<tr
						tabindex="0"
						onclick={() => onSelect(student)}
						onkeydown={(e) => {
							if (e.key === 'Enter' || e.key === ' ') {
								e.preventDefault();
								onSelect(student);
							}
						}}
						class="group cursor-pointer border-b border-dashed border-border/50 transition-colors last:border-0 hover:bg-muted/30 focus-visible:bg-muted/30 focus-visible:outline-none"
					>
						<td
							class="sticky left-0 z-10 max-w-[160px] border-r border-dashed border-border/50 bg-card px-4 py-3 transition-colors group-hover:bg-muted group-focus-visible:bg-muted sm:max-w-none"
						>
							<p class="truncate font-medium text-foreground">
								{student.user.displayName}
							</p>
							<p class="truncate text-xs text-muted-foreground tabular-nums">
								@{student.user.username}
							</p>
						</td>
						<td class="px-4 py-3">
							<div class="flex items-center gap-2">
								<div
									class="h-1.5 w-14 overflow-hidden rounded-full bg-secondary"
								>
									<div
										class={cn(
											'h-full rounded-full transition-[width] duration-300',
											scoreBarClass(clampedScore),
										)}
										style:width={`${clampedScore}%`}
									></div>
								</div>
								<span class="font-medium text-foreground tabular-nums">
									{clampedScore}%
								</span>
							</div>
						</td>
						{#each MODULE_COLUMNS as col (col.key)}
							{const total = $derived(student.totalModules[col.key])}
							{const maxTotal = $derived(safeDays * col.dailyMax)}
							<td class="px-4 py-3 text-muted-foreground tabular-nums">
								<span class="font-medium text-foreground">
									{formatTotal(total)}/{maxTotal}
								</span>{' '}
								<span class="text-xs text-muted-foreground">
									({modulePct(total, maxTotal)}%)
								</span>
							</td>
						{/each}
						<td class="px-4 py-3 text-muted-foreground tabular-nums">
							{student.lateCount}
						</td>
						<td class="px-4 py-3 text-muted-foreground tabular-nums">
							{student.absentCount}
						</td>
						<td class="px-2 py-3 text-muted-foreground">
							<IconChevronRight
								class="size-5 opacity-50 transition-transform group-hover:translate-x-0.5"
								stroke={2}
							/>
						</td>
					</tr>
				{/each}
			</tbody>
		</table>
	</div>
{/if}
