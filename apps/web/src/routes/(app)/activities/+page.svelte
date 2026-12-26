<script lang="ts">
	import type { Treaty } from '@elysia/eden';
	import IconArrowRight from '@tabler/icons-svelte-runes/icons/arrow-right';
	import IconBolt from '@tabler/icons-svelte-runes/icons/bolt';
	import { onMount } from 'svelte';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import PageHero from '#lib/components/shared/PageHero.svelte';
	import XiRplMascot from '#lib/components/shared/XiRplMascot.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';

	type ActivityItem = Treaty.Data<typeof api.activities.get>['data'][number];

	let activities = $state<ActivityItem[]>([]);
	let loading = $state(true);
	let error = $state<string | null>(null);

	async function load() {
		loading = true;
		error = null;
		try {
			const response = await api.activities.get();
			activities = unwrapApi(response).data;
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) return;
			error =
				err instanceof ApiError
					? err.message
					: 'Daftar aktivitas belum bisa dimuat.';
		} finally {
			loading = false;
		}
	}

	onMount(() => {
		void load();
	});
</script>

<svelte:head>
	<title>Aktivitas | XI RPL</title>
</svelte:head>

<div class="flex flex-col gap-8">
	<PageHero
		pill="Activities"
		title="Aktivitas Kelas"
		desc="Kegiatan kelas dan pencatatan pesanan bersama seperti bazar XI RPL"
	>
		<XiRplMascot
			pose="cheer"
			tool="coin"
			showBubble={false}
			size={136}
			class="hidden h-auto w-24 shrink-0 sm:block sm:w-32"
		/>
	</PageHero>

	{#if error}
		<Alert.Root variant="destructive">
			<Alert.Description
				class="flex flex-wrap items-center justify-between gap-2"
			>
				<span>{error}</span>
				<Button variant="outline" size="sm" onclick={load}>Coba lagi</Button>
			</Alert.Description>
		</Alert.Root>
	{:else if loading && activities.length === 0}
		<div
			class="divide-y divide-dashed divide-border border-y border-dashed border-border"
		>
			<Skeleton class="h-18 w-full rounded-none" />
			<Skeleton class="h-18 w-full rounded-none" />
		</div>
	{:else if activities.length === 0}
		<Empty.Root class="rounded-2xl border border-dashed border-border py-12">
			<Empty.Header>
				<Empty.Media variant="icon"><IconBolt /></Empty.Media>
				<Empty.Title>Belum ada aktivitas</Empty.Title>
				<Empty.Description>
					Kegiatan baru yang dibuat akan tampil di sini.
				</Empty.Description>
			</Empty.Header>
		</Empty.Root>
	{:else}
		<div class="elevation-1 overflow-hidden rounded-2xl border-border bg-card">
			<ul class="divide-y divide-dashed divide-border">
				{#each activities as activity (activity.id)}
					<li>
						<a
							href={activity.slug === 'bazaar'
								? '/activities/bazaar'
								: '/activities'}
							class="group flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-4 transition-colors hover:bg-muted/40 focus-visible:bg-muted/40 focus-visible:outline-none"
						>
							<div class="min-w-0 flex-1 basis-44">
								<div
									class="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1"
								>
									<h2
										class="font-display min-w-0 text-lg font-semibold wrap-break-word text-foreground"
									>
										{activity.name}
									</h2>
									<span
										class="inline-flex items-center gap-1.5 text-xs font-medium {activity.status ===
										'active'
											? 'text-success-ink'
											: 'text-muted-foreground'}"
									>
										<span
											class="size-1.5 rounded-full {activity.status === 'active'
												? 'bg-success'
												: 'bg-muted-foreground/50'}"
											aria-hidden="true"
										></span>
										{activity.status === 'active' ? 'Aktif' : 'Arsip'}
									</span>
								</div>
								<p class="text-muted-foreground mt-0.5 text-xs">
									/{activity.slug}
								</p>
							</div>

							<div class="flex shrink-0 items-center gap-4">
								<span
									class="text-muted-foreground text-sm font-medium tabular-nums"
								>
									{activity.orderCount} pesanan
								</span>
								<span
									class="inline-flex items-center gap-1 text-sm font-medium text-foreground transition-transform group-hover:translate-x-0.5"
								>
									Buka
									<IconArrowRight class="size-4" aria-hidden="true" />
								</span>
							</div>
						</a>
					</li>
				{/each}
			</ul>
		</div>
	{/if}
</div>
