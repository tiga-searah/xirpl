<script lang="ts">
	import IconArrowRight from '@tabler/icons-svelte-runes/icons/arrow-right';
	import IconBolt from '@tabler/icons-svelte-runes/icons/bolt';
	import { onMount } from 'svelte';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import PageHero from '#lib/components/shared/PageHero.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';

	interface ActivityItem {
		id: string;
		slug: string;
		name: string;
		status: 'active' | 'archived';
		orderCount: number;
		createdAt: string | Date;
	}

	let activities = $state<ActivityItem[]>([]);
	let loading = $state(true);
	let error = $state<string | null>(null);

	async function load() {
		loading = true;
		error = null;
		try {
			const response = await api.activities.get();
			activities = unwrapApi(response).data as ActivityItem[];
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
	<title>Aktivitas · XI RPL</title>
</svelte:head>

<div class="flex flex-col gap-8">
	<PageHero
		pill="Aktivitas"
		title="Aktivitas Kelas"
		desc="Kelola kegiatan kelas dan pencatatan pesanan bersama seperti bazar XI RPL."
	/>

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
		<div class="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
			<Skeleton class="h-36 w-full rounded-2xl" />
			<Skeleton class="h-36 w-full rounded-2xl" />
		</div>
	{:else if activities.length === 0}
		<Empty.Root class="rounded-2xl border-2 border-dashed border-border py-12">
			<Empty.Header>
				<Empty.Media variant="icon"><IconBolt /></Empty.Media>
				<Empty.Title>Belum ada aktivitas</Empty.Title>
				<Empty.Description>
					Kegiatan baru yang dibuat akan tampil di sini.
				</Empty.Description>
			</Empty.Header>
		</Empty.Root>
	{:else}
		<div class="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
			{#each activities as activity (activity.id)}
				<Card.Root>
					<Card.Header>
						<div class="flex items-center justify-between gap-2">
							<Badge
								variant={activity.status === 'active' ? 'success' : 'secondary'}
							>
								{activity.status === 'active' ? 'Aktif' : 'Arsip'}
							</Badge>
							<span
								class="text-muted-foreground text-xs font-semibold tabular-nums"
							>
								{activity.orderCount} pesanan
							</span>
						</div>
						<Card.Title class="font-display mt-2 text-xl"
							>{activity.name}</Card.Title
						>
						<Card.Description>/{activity.slug}</Card.Description>
					</Card.Header>
					<Card.Footer>
						<Button
							variant="outline"
							size="sm"
							href={activity.slug === 'bazaar'
								? '/activities/bazaar'
								: '/activities'}
						>
							Buka
							<IconArrowRight data-icon="inline-end" />
						</Button>
					</Card.Footer>
				</Card.Root>
			{/each}
		</div>
	{/if}
</div>
