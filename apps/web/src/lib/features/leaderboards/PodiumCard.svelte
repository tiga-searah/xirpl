<script lang="ts">
	import IconCrown from '@tabler/icons-svelte-runes/icons/crown';
	import UserAvatar from '#lib/components/shared/UserAvatar.svelte';
	import XiRplMascot from '#lib/components/shared/XiRplMascot.svelte';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { cn } from '#lib/utils/cn.js';

	const PODIUM_STYLES = [
		{
			tile: 'border-warning bg-warning-soft [--ledge-color:var(--warning-ledge)]',
			badgeVariant: 'warning' as const,
			avatarSize: 'lg' as const,
			minH: 'sm:min-h-68',
			points: 'text-3xl',
			placeClass: 'sm:col-start-2 sm:row-start-1',
		},
		{
			tile: 'border-border bg-secondary [--ledge-color:var(--ledge)]',
			badgeVariant: 'secondary' as const,
			avatarSize: 'default' as const,
			minH: 'sm:min-h-56',
			points: 'text-2xl',
			placeClass: 'sm:col-start-1 sm:row-start-1',
		},
		{
			tile: 'border-[#eab68a] bg-[#ffe3cf] text-[#3a210f] dark:bg-[#3a2518] dark:text-[#ffe3cf] [--ledge-color:#cd8b52]',
			badgeVariant: 'outline' as const,
			avatarSize: 'default' as const,
			minH: 'sm:min-h-50',
			points: 'text-2xl',
			placeClass: 'sm:col-start-3 sm:row-start-1',
		},
	] as const;

	let {
		rank,
		username,
		displayName,
		avatarUrl,
		score,
		unit,
		isSelf = false,
	}: {
		rank: number;
		username: string;
		displayName: string;
		avatarUrl: string | null;
		score: number;
		unit: string;
		isSelf?: boolean;
	} = $props();

	let style = $derived(PODIUM_STYLES[rank - 1] ?? PODIUM_STYLES[0]);
</script>

<div
	class={cn(
		'elevation-1 relative flex min-h-48 flex-col items-center justify-center gap-2 rounded-3xl border-2 p-5 text-center transition-transform',
		style.tile,
		style.placeClass,
		style.minH,
		isSelf && 'ring-2 ring-brand ring-offset-2 ring-offset-background',
	)}
>
	{#if rank === 1}
		<div
			class="pointer-events-none absolute -top-5 left-1/2 -translate-x-1/2 -rotate-8"
		>
			<IconCrown
				class="size-9 fill-amber-400 text-amber-600"
				aria-hidden="true"
			/>
		</div>
		<XiRplMascot
			pose="cheer"
			tool="trophy"
			toolRight="medal"
			size={96}
			class="pointer-events-none absolute -top-12 right-0 z-10 rotate-10 sm:-right-4"
		/>
	{/if}

	<Badge variant={style.badgeVariant} class="mt-1 tabular-nums">#{rank}</Badge>

	<a
		href={`/users/${username}`}
		aria-label={`Lihat profil ${displayName}`}
		class="flex max-w-full flex-col items-center gap-2 rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
	>
		<UserAvatar name={displayName} src={avatarUrl} size={style.avatarSize} />
		<span class="max-w-full truncate text-sm font-bold text-foreground">
			{displayName}
		</span>
	</a>

	<p class="flex items-baseline justify-center gap-1">
		<span
			class={cn(
				'font-display font-bold text-foreground tabular-nums',
				style.points,
			)}
		>
			{score}
		</span>
		<span class="text-muted-foreground text-xs font-semibold">{unit}</span>
	</p>

	{#if isSelf}
		<Badge variant="default" class="absolute top-2.5 right-2.5">Kamu</Badge>
	{/if}
</div>
