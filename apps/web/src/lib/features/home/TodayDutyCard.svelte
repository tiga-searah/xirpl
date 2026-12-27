<script lang="ts">
	import { onMount } from 'svelte';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import SectionHeader from '#lib/components/shared/SectionHeader.svelte';
	import UserAvatar from '#lib/components/shared/UserAvatar.svelte';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import type { ScheduleDutyItem } from '#lib/features/schedules/types.js';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { cn } from '#lib/utils/cn.js';
	import { getIndonesianDayLabel, getWibDayKey } from './schedule-clock.js';

	const auth = getAuthContext();
	const dayKey = getWibDayKey();
	const dayLabel = getIndonesianDayLabel(dayKey);
	const isWeekend = dayKey === 'saturday' || dayKey === 'sunday';

	let items = $state.raw<ScheduleDutyItem[]>([]);
	let loading = $state(!isWeekend);
	let error = $state<string | null>(null);

	async function load() {
		if (isWeekend) return;
		loading = true;
		error = null;
		try {
			const response = await api.schedules.duty.get({
				query: { day: dayKey },
			});
			items = unwrapApi(response).data as ScheduleDutyItem[];
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) return;
			error =
				err instanceof ApiError
					? err.message
					: 'Jadwal piket belum bisa dimuat.';
		} finally {
			loading = false;
		}
	}

	onMount(() => {
		void load();
	});
</script>

{#if !isWeekend}
	<section id="today-duty" class="scroll-mt-20">
		<SectionHeader
			title="Jadwal Piket"
			desc={loading ? dayLabel : `${dayLabel} · ${items.length} petugas`}
			href="/schedules?tab=duty"
		/>

		{#if loading}
			<div class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
				{#each [0, 1, 2, 3] as i (i)}
					<Skeleton class="h-14 w-full rounded-2xl" />
				{/each}
			</div>
		{:else if error}
			<Empty.Root class="border-border rounded-3xl border-2 border-dashed p-8">
				<Empty.Header>
					<Empty.Title>Jadwal piket belum bisa dimuat</Empty.Title>
					<Empty.Description>{error}</Empty.Description>
				</Empty.Header>
				<Empty.Content>
					<Button variant="outline" onclick={() => void load()}>
						Coba lagi
					</Button>
				</Empty.Content>
			</Empty.Root>
		{:else if items.length === 0}
			<div
				class="rounded-2xl border-2 border-dashed border-border bg-card px-5 py-6 text-center text-sm text-muted-foreground"
			>
				Belum ada petugas piket hari {dayLabel}.
			</div>
		{:else}
			<ul
				class="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4"
			>
				{#each items as item (item.id)}
					{const isSelf = $derived(auth.user?.id === item.userId)}
					<li>
						{#if item.user}
							<a
								href={`/u/${item.user.username}`}
								class={cn(
									'flex items-center gap-3 rounded-2xl border-2 px-3.5 py-2.5 transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
									isSelf
										? 'border-brand bg-brand-soft/45 text-brand-ink'
										: 'border-border bg-card text-foreground hover:bg-muted/40',
								)}
							>
								<UserAvatar
									name={item.user.displayName}
									src={item.user.avatarUrl}
									size="sm"
								/>
								<span class="min-w-0 flex-1 truncate text-sm font-semibold">
									{item.user.displayName}
								</span>
								{#if isSelf}
									<Badge variant="default" class="shrink-0 text-[10px]">
										Kamu
									</Badge>
								{/if}
							</a>
						{/if}
					</li>
				{/each}
			</ul>
		{/if}
	</section>
{/if}
