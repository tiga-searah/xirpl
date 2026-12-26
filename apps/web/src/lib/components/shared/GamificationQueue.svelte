<script lang="ts">
	import IconPalette from '@tabler/icons-svelte-runes/icons/palette';
	import IconTarget from '@tabler/icons-svelte-runes/icons/target';
	import CatalogBadge from '#lib/components/shared/CatalogBadge.svelte';
	import LencanaBadge from '#lib/components/shared/LencanaBadge.svelte';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { getGamificationContext } from '#lib/stores/gamification.svelte.js';

	function deriveFamily(item: { family?: string | null; slug: string }) {
		return item.family || item.slug.replace(/-(bronze|silver|gold)$/, '');
	}

	const gamification = getGamificationContext();
	let current = $derived(gamification.current);
	let open = $derived(current !== null);
	let title = $derived.by(() => {
		if (!current) return '';
		if (current.kind === 'badge') return 'Lencana terbuka';
		if (current.kind === 'achievement') return 'Pencapaian terbuka';
		if (current.kind === 'decoration') return 'Dekorasi terbuka';
		return 'Misi selesai';
	});
</script>

<Dialog.Root
	{open}
	onOpenChange={(nextOpen) => {
		if (!nextOpen && current) {
			void gamification.dismissCurrent();
		}
	}}
>
	<Dialog.Content showCloseButton={false} class="text-center sm:max-w-sm">
		{#if current}
			<div class="flex flex-col items-center gap-3 py-2">
				{#if current.kind === 'badge'}
					<div class="animate-reward-pop flex items-center justify-center">
						<CatalogBadge slug={current.data.slug} class="size-20" />
					</div>
				{:else if current.kind === 'achievement'}
					<div class="animate-reward-pop flex items-center justify-center">
						<LencanaBadge
							family={deriveFamily(current.data)}
							tier={current.data.tier}
							class="size-20"
						/>
					</div>
				{:else}
					<div
						class="animate-reward-pop elevation-1 border-brand-ledge bg-brand-soft text-brand-ink flex size-16 items-center justify-center rounded-2xl [--ledge-color:var(--brand-ledge)]"
					>
						{#if current.kind === 'decoration'}
							<IconPalette class="size-9" stroke={2} />
						{:else}
							<IconTarget class="size-9" stroke={2} />
						{/if}
					</div>
				{/if}

				<div class="flex flex-col gap-1">
					<Dialog.Title class="font-display text-xl font-bold">
						{title}
					</Dialog.Title>
					<p class="font-display text-lg font-semibold text-foreground">
						{current.data.name}
					</p>
					<Dialog.Description class="text-muted-foreground">
						{current.kind === 'decoration'
							? `Dekorasi ${current.data.type} baru ditambahkan ke profilmu.`
							: current.data.description}
					</Dialog.Description>
				</div>

				<div class="flex flex-wrap items-center justify-center gap-2">
					{#if current.kind === 'achievement'}
						<Badge variant="warning">+{current.data.rewardXp} XP</Badge>
						<Badge variant="secondary" class="capitalize">
							{current.data.tier}
						</Badge>
					{:else if current.kind === 'quest'}
						<Badge variant="warning">+{current.data.rewardXp} XP</Badge>
						<Badge variant="secondary" class="capitalize">
							{current.data.kind}
						</Badge>
					{:else if current.kind === 'badge' && current.data.periodMonth}
						<Badge variant="soft">{current.data.periodMonth}</Badge>
					{:else if current.kind === 'decoration'}
						<Badge variant="soft" class="capitalize">{current.data.type}</Badge>
					{/if}
				</div>

				<Button
					class="mt-2 w-full"
					onclick={() => void gamification.dismissCurrent()}
				>
					{gamification.queue.length > 1 ? 'Hadiah berikutnya' : 'Mantap'}
				</Button>
			</div>
		{/if}
	</Dialog.Content>
</Dialog.Root>
