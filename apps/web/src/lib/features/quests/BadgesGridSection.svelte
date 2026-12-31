<script lang="ts">
	import type { Treaty } from '@elysia/eden';
	import IconAward from '@tabler/icons-svelte-runes/icons/award';
	import { onMount } from 'svelte';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import CatalogBadge from '#lib/components/shared/CatalogBadge.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';

	type BadgeItem = Treaty.Data<
		typeof api.gamification.badges.get
	>['data'][number];

	let badges = $state<BadgeItem[]>([]);
	let loading = $state(true);
	let error = $state<string | null>(null);

	async function load() {
		loading = true;
		error = null;
		try {
			badges = unwrapApi(await api.gamification.badges.get()).data;
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) return;
			error =
				err instanceof ApiError ? err.message : 'Lencana belum bisa dimuat.';
		} finally {
			loading = false;
		}
	}

	onMount(() => {
		void load();
	});
</script>

{#if error}
	<Alert.Root variant="destructive">
		<Alert.Description
			class="flex flex-wrap items-center justify-between gap-2"
		>
			<span>{error}</span>
			<Button variant="outline" size="sm" onclick={load}>Coba lagi</Button>
		</Alert.Description>
	</Alert.Root>
{:else if loading && badges.length === 0}
	<div class="grid gap-4 sm:grid-cols-2">
		<Skeleton class="h-20 w-full rounded-2xl" />
		<Skeleton class="h-20 w-full rounded-2xl" />
		<Skeleton class="h-20 w-full rounded-2xl" />
	</div>
{:else if badges.length === 0}
	<Empty.Root class="rounded-2xl border border-dashed border-border py-12">
		<Empty.Header>
			<Empty.Media variant="icon"><IconAward /></Empty.Media>
			<Empty.Title>Belum ada lencana</Empty.Title>
		</Empty.Header>
	</Empty.Root>
{:else}
	<div class="border-y border-border">
		<ul class="anim-stagger sm:grid sm:grid-cols-2">
			{#each badges as badge (badge.slug)}
				<li
					class={badge.awarded
						? 'flex items-start justify-between gap-3 border-b border-border px-5 py-4 transition-colors hover:bg-muted/35 sm:odd:border-r sm:odd:border-border'
						: 'flex items-start justify-between gap-3 border-b border-border px-5 py-4 opacity-70 transition-colors hover:bg-muted/30 sm:odd:border-r sm:odd:border-border'}
				>
					<div class="flex min-w-0 items-start gap-3">
						<CatalogBadge
							slug={badge.slug}
							category={badge.category}
							locked={!badge.awarded}
							class="size-11 shrink-0"
						/>
						<div class="min-w-0">
							<div class="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
								<h3 class="font-display text-base font-semibold">
									{badge.name}
								</h3>
								<span
									class="text-muted-foreground text-xs font-medium capitalize"
								>
									{badge.category}
								</span>
							</div>
							<p class="text-muted-foreground mt-0.5 text-sm">
								{badge.description}
							</p>
						</div>
					</div>
					<span
						class={badge.awarded
							? 'shrink-0 text-xs font-semibold text-success-ink tabular-nums'
							: 'text-muted-foreground shrink-0 text-xs font-medium'}
					>
						{badge.awarded ? `×${badge.awardCount}` : 'Terkunci'}
					</span>
				</li>
			{/each}
		</ul>
	</div>
{/if}
