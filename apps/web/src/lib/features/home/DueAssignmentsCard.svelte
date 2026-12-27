<script lang="ts">
	import IconCheck from '@tabler/icons-svelte-runes/icons/check';
	import IconExternalLink from '@tabler/icons-svelte-runes/icons/external-link';
	import { onMount } from 'svelte';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import SectionHeader from '#lib/components/shared/SectionHeader.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { formatWibShortDate, formatWibTime } from '#lib/utils/format.js';
	import type { AssignmentSummaryItem } from './types.js';

	let items = $state.raw<AssignmentSummaryItem[]>([]);
	let loading = $state(true);
	let error = $state<string | null>(null);

	async function load() {
		loading = true;
		error = null;
		try {
			const response = await api.assignments.get({
				query: { status: 'pending', page: 1, limit: 4 },
			});
			items = unwrapApi(response).data.items as AssignmentSummaryItem[];
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) return;
			error =
				err instanceof ApiError ? err.message : 'Tugas belum bisa dimuat.';
		} finally {
			loading = false;
		}
	}

	onMount(() => {
		void load();
	});
</script>

<section class="flex min-w-0 flex-col">
	<SectionHeader
		title="Tugas"
		desc="Yang perlu segera diselesaikan"
		href="/assignments"
		linkLabel="Semua"
	/>

	{#if loading}
		<div class="flex flex-col gap-3">
			{#each [0, 1, 2] as i (i)}
				<Skeleton class="h-14 w-full rounded-xl" />
			{/each}
		</div>
	{:else if error}
		<Empty.Root class="rounded-2xl bg-muted/40 px-6 py-8">
			<Empty.Header>
				<Empty.Title class="text-sm">Tugas gagal dimuat</Empty.Title>
				<Empty.Description class="text-xs">{error}</Empty.Description>
			</Empty.Header>
			<Empty.Content>
				<Button variant="outline" size="sm" onclick={() => void load()}>
					Coba lagi
				</Button>
			</Empty.Content>
		</Empty.Root>
	{:else if items.length === 0}
		<Empty.Root class="rounded-2xl bg-muted/40 px-6 py-8">
			<Empty.Header>
				<Empty.Media variant="icon">
					<IconCheck stroke={2} />
				</Empty.Media>
				<Empty.Title class="text-sm font-semibold">
					Tidak ada tugas tertunda
				</Empty.Title>
				<Empty.Description class="text-xs">
					Semua tenggat sudah selesai
				</Empty.Description>
			</Empty.Header>
		</Empty.Root>
	{:else}
		<div class="flex flex-col">
			{#each items as task, i (task.id)}
				<div class={i > 0 ? 'border-t border-border/80' : ''}>
					<a
						href="/assignments/{task.id}"
						class="hover:bg-muted/50 -mx-2 flex items-center justify-between gap-4 rounded-xl px-2 py-3 transition-colors"
					>
						<div class="flex min-w-0 flex-1 flex-col gap-0.5">
							<span class="truncate text-sm font-semibold text-foreground">
								{task.title}
							</span>
							<span class="text-muted-foreground text-xs tabular-nums">
								{#if task.deadline}
									Tenggat {formatWibShortDate(task.deadline)},
									{formatWibTime(task.deadline)}
								{:else}
									Tanpa tenggat
								{/if}
							</span>
						</div>
						{#if task.source === 'classroom'}
							<span
								class="text-muted-foreground inline-flex shrink-0 items-center gap-1 text-xs font-medium"
							>
								<IconExternalLink class="size-3.5" stroke={2} />
								Classroom
							</span>
						{:else}
							<span
								class="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-amber-700 dark:text-amber-400"
							>
								<span class="size-1.5 rounded-full bg-amber-500"></span>
								Belum
							</span>
						{/if}
					</a>
				</div>
			{/each}
		</div>
	{/if}
</section>
