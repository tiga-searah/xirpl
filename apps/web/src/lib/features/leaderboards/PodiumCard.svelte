<script lang="ts">
	import IconCrown from '@tabler/icons-svelte-runes/icons/crown';
	import UserAvatar from '#lib/components/shared/UserAvatar.svelte';
	import XiRplMascot from '#lib/components/shared/XiRplMascot.svelte';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { cn } from '#lib/utils/cn.js';

	const PODIUM_STYLES = [
		{
			tile: 'border-[#f0b429]/70 bg-[#fff4cf] [--ledge-color:#d99e1a] dark:border-[#f0b429]/45 dark:bg-[#f0b429]/12 dark:[--ledge-color:rgba(240,180,41,0.3)]',
			badge: 'bg-[#ffc93c] text-[#0a2540]',
			avatarSize: 'lg' as const,
			minH: 'sm:min-h-64',
			points: 'text-3xl',
			placeClass: 'sm:col-start-2 sm:row-start-1',
		},
		{
			tile: 'border-slate-300/90 bg-slate-100/90 [--ledge-color:#a8b6c5] dark:border-slate-500/45 dark:bg-slate-500/12 dark:[--ledge-color:rgba(148,163,184,0.28)]',
			badge: 'bg-slate-300 text-[#0a2540]',
			avatarSize: 'default' as const,
			minH: 'sm:min-h-54',
			points: 'text-2xl',
			placeClass: 'sm:col-start-1 sm:row-start-1',
		},
		{
			tile: 'border-[#e0a26e]/80 bg-[#ffefe3] [--ledge-color:#c6824b] dark:border-[#e0a26e]/45 dark:bg-[#e0a26e]/12 dark:[--ledge-color:rgba(224,162,110,0.3)]',
			badge: 'bg-[#e0995f] text-[#0a2540]',
			avatarSize: 'default' as const,
			minH: 'sm:min-h-48',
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
	style="--podium-delay: {(rank - 1) * 80}ms"
	class={cn(
		'podium-enter elevation-2 relative flex min-h-48 flex-col items-center justify-center gap-2 rounded-2xl p-5 text-center',
		style.tile,
		style.placeClass,
		style.minH,
		isSelf && 'ring-1 ring-brand/70',
	)}
>
	{#if rank === 1}
		<div class="pointer-events-none absolute -top-5 left-1/2 -translate-x-1/2">
			<IconCrown
				class="size-8 fill-amber-400 text-amber-600"
				aria-hidden="true"
			/>
		</div>
		<XiRplMascot
			pose="cheer"
			tool="trophy"
			toolRight="medal"
			size={110}
			class="pointer-events-none absolute -top-14 right-0 z-10 rotate-10 sm:-right-4"
		/>
	{/if}

	<span
		class={cn(
			'mt-1 grid size-7 place-items-center rounded-full text-xs font-semibold tabular-nums',
			style.badge,
		)}
	>
		{rank}
	</span>

	<a
		href={`/users/${username}`}
		aria-label={`Lihat profil ${displayName}`}
		class="flex max-w-full flex-col items-center gap-1.5 rounded-xl text-[#0a2540] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0a2540] dark:text-foreground"
	>
		<UserAvatar name={displayName} src={avatarUrl} size={style.avatarSize} />
		<span class="max-w-full truncate text-sm font-semibold" title={displayName}>
			{displayName}
		</span>
	</a>

	<p class="flex items-baseline justify-center gap-1">
		<span
			class={cn(
				'font-display font-semibold text-[#0a2540] tabular-nums dark:text-foreground',
				style.points,
			)}
		>
			{score}
		</span>
		<span
			class="text-xs font-medium text-[#0a2540]/80 dark:text-muted-foreground"
			>{unit}</span
		>
	</p>

	{#if isSelf}
		<Badge
			variant="default"
			class={cn('absolute top-2.5', rank === 1 ? 'left-2.5' : 'right-2.5')}
		>
			Kamu
		</Badge>
	{/if}
</div>

<style>
	@keyframes podium-in {
		from {
			opacity: 0;
			transform: translateY(10px);
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}

	.podium-enter {
		animation: podium-in 0.35s cubic-bezier(0.22, 1, 0.36, 1) both;
		animation-delay: var(--podium-delay, 0ms);
	}
</style>
