<script lang="ts">
	import UserAvatar from '#lib/components/shared/UserAvatar.svelte';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import type { AssignmentRosterData } from '#lib/features/works/types.js';
	import { formatWibShortDate, formatWibTime } from '#lib/utils/format.js';

	const RING_RADIUS = 9;
	const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

	let {
		roster,
		loading,
		extraTopSpace = false,
	}: {
		roster: AssignmentRosterData | null;
		loading: boolean;
		extraTopSpace?: boolean;
	} = $props();

	let pct = $derived(
		roster && roster.totalStudents > 0
			? Math.min(1, roster.doneCount / roster.totalStudents)
			: 0,
	);
	let dashOffset = $derived(RING_CIRCUMFERENCE * (1 - pct));
</script>

<section class={`flex flex-col gap-2 ${extraTopSpace ? 'mt-6' : ''}`}>
	{#if loading && !roster}
		<div class="space-y-3">
			<Skeleton class="h-6 w-48" />
			<Skeleton class="h-44 w-full rounded-xl" />
		</div>
	{:else if roster}
		<div class="flex flex-wrap items-center justify-between gap-3">
			<h2
				class="font-display text-xl font-semibold tracking-tight text-foreground md:text-2xl"
			>
				Pengumpulan Kelas
			</h2>
			<div class="flex items-center gap-2 tabular-nums">
				<svg viewBox="0 0 24 24" class="size-6 -rotate-90" aria-hidden="true">
					<circle
						cx="12"
						cy="12"
						r={RING_RADIUS}
						fill="none"
						stroke="currentColor"
						stroke-width="2.5"
						class="text-muted"
					/>
					<circle
						cx="12"
						cy="12"
						r={RING_RADIUS}
						fill="none"
						stroke="currentColor"
						stroke-width="2.5"
						stroke-linecap="round"
						stroke-dasharray={RING_CIRCUMFERENCE}
						stroke-dashoffset={dashOffset}
						class="text-emerald-500 transition-[stroke-dashoffset] duration-300"
					/>
				</svg>
				<span class="text-sm font-semibold text-foreground">
					{roster.doneCount}/{roster.totalStudents}
				</span>
			</div>
		</div>

		<div class="flex flex-col divide-y divide-border/60">
			{#each roster.students as row (row.user.id)}
				<a
					href={`/u/${row.user.username}`}
					class="group flex items-center justify-between gap-4 rounded-xl px-2 py-3.5 transition-colors hover:bg-muted/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
				>
					<div class="flex min-w-0 items-center gap-3.5">
						<UserAvatar
							name={row.user.displayName}
							src={row.user.avatarUrl}
							size="sm"
						/>
						<div class="min-w-0">
							<p
								class="truncate text-[15px] font-semibold text-foreground group-hover:text-brand-ink"
							>
								{row.user.displayName}
							</p>
							<p class="text-muted-foreground truncate text-xs">
								@{row.user.username}
							</p>
						</div>
					</div>

					<div class="flex shrink-0 flex-col items-end text-right tabular-nums">
						<span
							class={row.status === 'done'
								? 'text-sm font-semibold text-emerald-600 dark:text-emerald-400'
								: 'text-muted-foreground text-sm font-medium'}
						>
							{row.status === 'done' ? 'Selesai' : 'Belum'}
						</span>
						{#if row.status === 'done' && row.completedAt}
							<span class="text-muted-foreground text-xs">
								pada {formatWibShortDate(row.completedAt)},
								{formatWibTime(row.completedAt)}
							</span>
						{/if}
					</div>
				</a>
			{/each}
		</div>
	{/if}
</section>
