<script lang="ts">
	import SectionHeader from '#lib/components/shared/SectionHeader.svelte';
	import UserAvatar from '#lib/components/shared/UserAvatar.svelte';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Progress } from '#lib/components/ui/progress/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import * as Table from '#lib/components/ui/table/index.js';
	import type { AssignmentRosterData } from '#lib/features/assignments/types.js';
	import { formatWibShortDate, formatWibTime } from '#lib/utils/format.js';

	let {
		roster,
		loading,
	}: {
		roster: AssignmentRosterData | null;
		loading: boolean;
	} = $props();
</script>

<section class="flex flex-col gap-4">
	{#if loading && !roster}
		<div class="space-y-3">
			<Skeleton class="h-6 w-48" />
			<Skeleton class="h-2.5 w-full rounded-full" />
			<Skeleton class="h-44 w-full rounded-xl" />
		</div>
	{:else if roster}
		<SectionHeader
			title="Pengumpulan Kelas"
			desc={`${roster.doneCount} dari ${roster.totalStudents} siswa telah menyelesaikan tugas ini.`}
		/>
		<Progress
			value={roster.totalStudents > 0
				? Math.round((roster.doneCount / roster.totalStudents) * 100)
				: 0}
		/>
		<ul
			class="divide-y divide-border overflow-hidden rounded-xl border-2 border-border bg-card md:hidden"
		>
			{#each roster.students as row (row.user.id)}
				<li class="flex items-center justify-between gap-3 px-4 py-3">
					<a
						href={`/u/${row.user.username}`}
						class="flex min-w-0 flex-1 items-center gap-2.5 text-foreground hover:text-brand-ink"
					>
						<UserAvatar
							name={row.user.displayName}
							src={row.user.avatarUrl}
							size="sm"
						/>
						<div class="min-w-0">
							<p class="truncate text-sm font-semibold">
								{row.user.displayName}
							</p>
							{#if row.completedAt}
								<p class="text-muted-foreground text-xs tabular-nums">
									{formatWibShortDate(row.completedAt)} ·
									{formatWibTime(row.completedAt)}
								</p>
							{/if}
						</div>
					</a>
					<Badge
						variant={row.status === 'done' ? 'success' : 'outline'}
						class="shrink-0"
					>
						{row.status === 'done' ? 'Selesai' : 'Belum'}
					</Badge>
				</li>
			{/each}
		</ul>

		<div class="hidden md:block">
			<Table.Root>
				<Table.Header>
					<Table.Row>
						<Table.Head>Siswa</Table.Head>
						<Table.Head>Status</Table.Head>
						<Table.Head>Waktu Selesai</Table.Head>
					</Table.Row>
				</Table.Header>
				<Table.Body>
					{#each roster.students as row (row.user.id)}
						<Table.Row>
							<Table.Cell>
								<a
									href={`/u/${row.user.username}`}
									class="flex items-center gap-2.5 font-semibold text-foreground hover:text-brand-ink"
								>
									<UserAvatar
										name={row.user.displayName}
										src={row.user.avatarUrl}
										size="sm"
									/>
									<span>{row.user.displayName}</span>
								</a>
							</Table.Cell>
							<Table.Cell>
								<Badge variant={row.status === 'done' ? 'success' : 'outline'}>
									{row.status === 'done' ? 'Selesai' : 'Belum'}
								</Badge>
							</Table.Cell>
							<Table.Cell class="text-muted-foreground text-sm tabular-nums">
								{#if row.completedAt}
									{formatWibShortDate(row.completedAt)} ·
									{formatWibTime(row.completedAt)}
								{:else}
									—
								{/if}
							</Table.Cell>
						</Table.Row>
					{/each}
				</Table.Body>
			</Table.Root>
		</div>
	{/if}
</section>
