<script lang="ts">
	import type { Treaty } from '@elysia/eden';
	import IconBolt from '@tabler/icons-svelte-runes/icons/bolt';
	import IconBuildingStore from '@tabler/icons-svelte-runes/icons/building-store';
	import IconChevronRight from '@tabler/icons-svelte-runes/icons/chevron-right';
	import { onMount } from 'svelte';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import PageHero from '#lib/components/shared/PageHero.svelte';
	import Seo from '#lib/components/shared/Seo.svelte';
	import XiRplMascot from '#lib/components/shared/XiRplMascot.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import BazaarIllustration from '#lib/features/bazaar/BazaarIllustration.svelte';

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

<Seo
	title="Aktivitas"
	description="Daftar kegiatan kelas dan arsip aktivitas XI RPL SMK N 1 Kandeman."
	noindex
/>

<div class="flex flex-col gap-6">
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
		<section class="grid gap-4 sm:grid-cols-2">
			<Skeleton class="h-36 w-full rounded-2xl" />
		</section>
	{:else if activities.length === 0}
		<Empty.Root class="rounded-2xl border border-dashed border-border py-12">
			<Empty.Header>
				<Empty.Media variant="icon"><IconBolt /></Empty.Media>
				<Empty.Title>Belum ada aktivitas</Empty.Title>
				<Empty.Description>
					Kegiatan kelas yang tersedia akan tampil di sini.
				</Empty.Description>
			</Empty.Header>
		</Empty.Root>
	{:else}
		<section class="grid gap-4 sm:grid-cols-2">
			{#each activities as activity (activity.slug)}
				{const isActive = $derived(activity.status === 'active')}
				<a
					href={activity.href}
					class="group elevation-2 relative flex flex-col justify-between overflow-hidden rounded-2xl p-5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none {isActive
						? 'border-brand/45 bg-[linear-gradient(135deg,var(--brand-soft)_0%,var(--card)_100%)] [--ledge-color:color-mix(in_srgb,var(--brand)_45%,var(--ledge))] hover:border-brand/70'
						: 'border-warning/50 bg-[linear-gradient(135deg,var(--warning-soft)_0%,var(--card)_100%)] [--ledge-color:color-mix(in_srgb,var(--warning)_55%,var(--ledge))] hover:border-warning/80'}"
				>
					{#if /baza?ar/i.test(activity.slug)}
						<BazaarIllustration tone={isActive ? 'brand' : 'warning'} />
					{/if}
					<div class="relative z-10 flex flex-col gap-3">
						<div class="flex items-center justify-between gap-2">
							<span
								class="flex size-10 items-center justify-center rounded-full shadow-sm {isActive
									? 'bg-brand text-brand-fg'
									: 'bg-warning text-warning-fg'}"
								aria-hidden="true"
							>
								{#if /baza?ar/i.test(activity.slug)}
									<IconBuildingStore class="size-5" stroke={2} />
								{:else}
									<IconBolt class="size-5" stroke={2} />
								{/if}
							</span>
							<div class="flex items-center gap-2">
								<span
									class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium {isActive
										? 'bg-success-soft text-success-ink'
										: 'bg-background/75 text-muted-foreground'}"
								>
									<span
										class="size-1.5 rounded-full {isActive
											? 'bg-success'
											: 'bg-muted-foreground/60'}"
										aria-hidden="true"
									></span>
									{isActive ? 'Aktif' : 'Arsip'}
								</span>
								<IconChevronRight
									class="size-5 shrink-0 transition-transform duration-200 ease-out group-hover:translate-x-1 {isActive
										? 'text-brand-ink/70 group-hover:text-brand-ink'
										: 'text-warning-ink/70 group-hover:text-warning-ink'}"
									stroke={2.25}
									aria-hidden="true"
								/>
							</div>
						</div>
						<div>
							<div
								class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5"
							>
								<h2 class="font-display text-lg font-semibold text-foreground">
									{activity.name}
								</h2>
								<span
									class="text-muted-foreground text-xs font-medium tabular-nums"
								>
									{activity.orderCount} pesanan
								</span>
							</div>
							<p class="text-muted-foreground mt-0.5 text-sm">
								{activity.description}
							</p>
						</div>
					</div>
				</a>
			{/each}
		</section>
	{/if}
</div>
