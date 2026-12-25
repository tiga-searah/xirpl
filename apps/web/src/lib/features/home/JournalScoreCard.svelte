<script lang="ts">
	import IconArrowRight from '@tabler/icons-svelte-runes/icons/arrow-right';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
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
					{ label: 'Hadir', score: data.breakdown.checkin },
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

<Card.Root class="flex h-full flex-col justify-between">
	<Card.Header class="gap-4">
		<div class="flex items-start justify-between gap-4">
			<div class="flex flex-col gap-1">
				<Card.Title class="font-display text-lg font-semibold">
					Jurnal hari ini
				</Card.Title>
				{#if error}
					<Card.Description>{error}</Card.Description>
				{:else}
					<Card.Description>Akumulasi poin karakter harian</Card.Description>
				{/if}
			</div>

			{#if loading}
				<Skeleton class="h-9 w-20 rounded-lg" />
			{:else if data}
				<p class="shrink-0 text-right tabular-nums">
					<span class="font-display text-3xl font-semibold text-foreground">
						{data.totalPoints}
					</span>
					<span class="text-muted-foreground text-sm font-medium">/ 100</span>
				</p>
			{/if}
		</div>

		{#if loading}
			<Skeleton class="h-2 w-full rounded-full" />
			<div class="grid grid-cols-4 gap-3 pt-1">
				{#each [0, 1, 2, 3] as i (i)}
					<Skeleton class="h-9 w-full rounded-lg" />
				{/each}
			</div>
		{:else if data}
			<Progress value={Math.min(100, data.totalPoints)} max={100} class="h-2" />
			<dl
				class="grid grid-cols-4 gap-2 border-t border-dashed border-border/80 pt-3"
			>
				{#each modules as mod (mod.label)}
					<div class="flex flex-col gap-0.5">
						<dt class="text-muted-foreground text-xs">{mod.label}</dt>
						<dd
							class="font-display text-base font-semibold text-foreground tabular-nums"
						>
							{mod.score}
						</dd>
					</div>
				{/each}
			</dl>
		{/if}
	</Card.Header>

	<Card.Footer class="flex items-center justify-end pt-0">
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
	</Card.Footer>
</Card.Root>
