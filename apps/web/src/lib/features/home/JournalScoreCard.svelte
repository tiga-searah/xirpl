<script lang="ts">
	import IconArrowRight from '@tabler/icons-svelte-runes/icons/arrow-right';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Progress } from '#lib/components/ui/progress/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import type { JournalTodayData } from './types.js';

	let { refreshKey = 0 }: { refreshKey?: number } = $props();

	let data = $state.raw<JournalTodayData | null>(null);
	let loading = $state(true);
	let error = $state<string | null>(null);

	let modules = $derived(
		data
			? [
					{ label: 'Absen', score: data.breakdown.checkin },
					{ label: 'Ibadah', score: data.breakdown.worship },
					{ label: 'Olahraga', score: data.breakdown.exercise },
					{ label: 'Belajar', score: data.breakdown.study },
				]
			: [],
	);

	async function load() {
		loading = true;
		error = null;
		try {
			const response = await api.journals.today.get();
			data = unwrapApi(response).data as JournalTodayData;
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) return;
			error =
				err instanceof ApiError
					? err.message
					: 'Skor jurnal belum bisa dimuat.';
		} finally {
			loading = false;
		}
	}

	$effect(() => {
		refreshKey;
		void load();
	});
</script>

<div
	class="border-border flex flex-wrap items-center justify-between gap-4 border-t-2 pt-4"
>
	<div class="flex min-w-0 flex-1 flex-col gap-2">
		<div class="flex flex-wrap items-center gap-x-3 gap-y-1">
			<span class="font-display text-lg font-bold text-foreground">
				Jurnal hari ini
			</span>
			{#if loading}
				<Skeleton class="h-6 w-28 rounded-full" />
				<Skeleton class="h-4 w-48 rounded-md" />
			{:else if error || !data}
				<span class="text-muted-foreground text-sm">
					{error ?? 'Skor jurnal belum bisa dimuat.'}
				</span>
			{:else}
				<Badge variant={data.totalPoints >= 100 ? 'success' : 'secondary'}>
					<span class="font-display tabular-nums">
						{data.totalPoints} / 100 poin
					</span>
				</Badge>
				<span
					class="text-muted-foreground flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs font-medium tabular-nums"
				>
					{#each modules as mod (mod.label)}
						<span>{mod.label} {mod.score}</span>
					{/each}
				</span>
			{/if}
		</div>

		{#if loading}
			<Skeleton class="h-2.5 w-full max-w-lg rounded-full" />
		{:else if data}
			<Progress
				value={Math.min(100, data.totalPoints)}
				max={100}
				class="h-2.5 max-w-lg"
			/>
		{/if}
	</div>

	{#if error}
		<Button variant="outline" size="sm" onclick={() => void load()}>
			Coba lagi
		</Button>
	{:else}
		<Button variant="outline" size="sm" href="/journals">
			Isi jurnal
			<IconArrowRight data-icon="inline-end" stroke={2} />
		</Button>
	{/if}
</div>
