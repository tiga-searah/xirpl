<script lang="ts">
	import type { Treaty } from '@elysia/eden';
	import IconHistory from '@tabler/icons-svelte-runes/icons/history';
	import { onMount } from 'svelte';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import * as Table from '#lib/components/ui/table/index.js';
	import { formatWibShortDate, formatWibTime } from '#lib/utils/format.js';

	type XpLogsResponse = Treaty.Data<
		(typeof api.gamification)['xp-logs']['get']
	>;
	type XpLogItem = XpLogsResponse['data'][number];
	type XpLogMeta = XpLogsResponse['meta'];

	let xpLogs = $state<XpLogItem[]>([]);
	let xpMeta = $state<XpLogMeta | null>(null);
	let xpPage = $state(1);
	let loading = $state(true);
	let error = $state<string | null>(null);

	async function load(page: number) {
		loading = true;
		error = null;
		try {
			const result = unwrapApi(
				await api.gamification['xp-logs'].get({
					query: { page, limit: 20 },
				}),
			);
			xpLogs = result.data;
			xpMeta = result.meta ?? null;
			xpPage = page;
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) return;
			error =
				err instanceof ApiError ? err.message : 'Riwayat XP belum bisa dimuat.';
		} finally {
			loading = false;
		}
	}

	onMount(() => {
		void load(1);
	});
</script>

{#if error}
	<Alert.Root variant="destructive">
		<Alert.Description
			class="flex flex-wrap items-center justify-between gap-2"
		>
			<span>{error}</span>
			<Button variant="outline" size="sm" onclick={() => load(xpPage)}>
				Coba lagi
			</Button>
		</Alert.Description>
	</Alert.Root>
{:else if loading && xpLogs.length === 0}
	<Skeleton class="h-64 w-full rounded-2xl" />
{:else if xpLogs.length === 0}
	<Empty.Root class="rounded-2xl border border-dashed border-border py-12">
		<Empty.Header>
			<Empty.Media variant="icon"><IconHistory /></Empty.Media>
			<Empty.Title>Belum ada riwayat XP</Empty.Title>
			<Empty.Description>
				Aktivitas check-in, jurnal, tugas, dan misi akan tercatat di sini.
			</Empty.Description>
		</Empty.Header>
	</Empty.Root>
{:else}
	<div class="anim-enter flex flex-col gap-4">
		<Table.Root>
			<Table.Header>
				<Table.Row class="border-dashed hover:bg-transparent">
					<Table.Head>Sumber</Table.Head>
					<Table.Head>Keterangan</Table.Head>
					<Table.Head>Waktu</Table.Head>
					<Table.Head class="text-right">XP</Table.Head>
				</Table.Row>
			</Table.Header>
			<Table.Body class="anim-stagger">
				{#each xpLogs as log (log.id)}
					<Table.Row class="border-dashed">
						<Table.Cell class="text-muted-foreground text-xs font-medium">
							{log.sourceType}
						</Table.Cell>
						<Table.Cell class="text-sm text-foreground">
							{log.description ?? '—'}
						</Table.Cell>
						<Table.Cell
							class="text-muted-foreground text-xs whitespace-nowrap tabular-nums"
						>
							{formatWibShortDate(log.createdAt)} ·
							{formatWibTime(log.createdAt)}
						</Table.Cell>
						<Table.Cell
							class={log.amount >= 0
								? 'text-right font-display text-sm font-semibold text-success-ink tabular-nums'
								: 'text-right font-display text-sm font-semibold text-destructive tabular-nums'}
						>
							{log.amount >= 0 ? `+${log.amount}` : log.amount} XP
						</Table.Cell>
					</Table.Row>
				{/each}
			</Table.Body>
		</Table.Root>

		{#if xpMeta && xpMeta.totalPages > 1}
			<div class="flex flex-wrap items-center justify-between gap-2">
				<span class="text-muted-foreground text-xs font-semibold tabular-nums">
					Halaman {xpMeta.page} dari {xpMeta.totalPages} ({xpMeta.total}
					catatan)
				</span>
				<div class="flex items-center gap-2">
					<Button
						variant="outline"
						size="sm"
						disabled={loading || xpPage <= 1}
						onclick={() => load(xpPage - 1)}
					>
						Sebelumnya
					</Button>
					<Button
						variant="outline"
						size="sm"
						disabled={loading || xpPage >= xpMeta.totalPages}
						onclick={() => load(xpPage + 1)}
					>
						Berikutnya
					</Button>
				</div>
			</div>
		{/if}
	</div>
{/if}
