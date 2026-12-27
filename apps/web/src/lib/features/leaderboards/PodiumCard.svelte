<script lang="ts">
	import StreakIcon from '#lib/components/shared/StreakIcon.svelte';
	import UserAvatar from '#lib/components/shared/UserAvatar.svelte';
	import XiRplMascot from '#lib/components/shared/XiRplMascot.svelte';
	import XpIcon from '#lib/components/shared/XpIcon.svelte';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import { cn } from '#lib/utils/cn.js';

	const PODIUM_STYLES = [
		{
			tile: 'border-[#e8b220] bg-linear-to-b from-[#fff4bf] to-[#ffdc5c] [--ledge-color:#c79210]',
			badge: 'bg-[#ffc93c] text-[#0a2540]',
			avatarSize: 'xl' as const,
			minH: 'sm:min-h-64',
			points: 'text-3xl',
			placeClass: 'sm:col-start-2 sm:row-start-1',
		},
		{
			tile: 'border-[#cbd5e1] bg-linear-to-b from-[#f8fafc] to-[#e5edf5] [--ledge-color:#94a3b8]',
			badge: 'bg-[#cbd5e1] text-[#0a2540]',
			avatarSize: 'xl' as const,
			minH: 'sm:min-h-56',
			points: 'text-2xl',
			placeClass: 'sm:col-start-1 sm:row-start-1',
		},
		{
			tile: 'border-[#e29b68] bg-linear-to-b from-[#ffe8d6] to-[#ffccb0] [--ledge-color:#be7340]',
			badge: 'bg-[#e89d63] text-[#0a2540]',
			avatarSize: 'xl' as const,
			minH: 'sm:min-h-52',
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
		showStreakIcon = false,
		showXpIcon = false,
	}: {
		rank: number;
		username: string;
		displayName: string;
		avatarUrl: string | null;
		score: number;
		unit: string;
		isSelf?: boolean;
		showStreakIcon?: boolean;
		showXpIcon?: boolean;
	} = $props();

	let style = $derived(PODIUM_STYLES[rank - 1] ?? PODIUM_STYLES[0]);
</script>

<div
	style="--podium-delay: {(rank - 1) * 80}ms"
	class={cn(
		'podium-enter elevation-2 relative flex min-h-48 flex-col items-center justify-center gap-2 rounded-3xl p-5 text-center',
		style.tile,
		style.placeClass,
		style.minH,
		isSelf && 'ring-1 ring-brand/70',
	)}
>
	{#if rank === 1}
		<div
			class="pointer-events-none absolute -top-7 left-1/2 z-10 -translate-x-1/2 -rotate-12"
			aria-hidden="true"
		>
			<svg
				viewBox="0 0 64 48"
				fill="none"
				xmlns="http://www.w3.org/2000/svg"
				aria-hidden="true"
				class="h-10 w-12 drop-shadow-[0_3px_0_rgba(180,100,10,0.35)]"
			>
				<path
					d="M6 36L2 12L19 23L32 4L45 23L62 12L58 36H6Z"
					fill="#f59e0b"
					stroke="#b45309"
					stroke-width="3"
					stroke-linejoin="round"
				/>
				<path
					d="M8 33L5.5 16L19 26L32 9L45 26L58.5 16L56 33H8Z"
					fill="#fbbf24"
				/>
				<rect
					x="8"
					y="35"
					width="48"
					height="8"
					rx="4"
					fill="#d97706"
					stroke="#92400e"
					stroke-width="2.5"
				/>
				<circle cx="32" cy="39" r="2.2" fill="#fef3c7" />
				<circle cx="19" cy="39" r="1.8" fill="#ef4444" />
				<circle cx="45" cy="39" r="1.8" fill="#ef4444" />
			</svg>
		</div>
		<XiRplMascot
			pose="cheer"
			tool="trophy"
			toolRight="medal"
			size={110}
			class="pointer-events-none absolute -top-14 -right-3 z-10 rotate-10 sm:-right-6"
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
		href={`/u/${username}`}
		aria-label={`Lihat profil ${displayName}`}
		class="flex max-w-full flex-col items-center gap-1.5 rounded-xl text-[#0a2540] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0a2540]"
	>
		<UserAvatar name={displayName} src={avatarUrl} size={style.avatarSize} />
		<Tooltip.Root>
			<Tooltip.Trigger>
				{#snippet child({ props })}
					<span {...props} class="max-w-full truncate text-sm font-semibold">
						{displayName}
					</span>
				{/snippet}
			</Tooltip.Trigger>
			<Tooltip.Content>{displayName}</Tooltip.Content>
		</Tooltip.Root>
	</a>

	<p class="flex items-center justify-center gap-1">
		{#if showStreakIcon}
			<StreakIcon class="size-5 shrink-0" />
		{:else if showXpIcon}
			<XpIcon class="size-5 shrink-0" />
		{/if}
		<span
			class={cn(
				'font-display font-semibold text-[#0a2540] tabular-nums',
				style.points,
			)}
		>
			{score}
		</span>
		<span class="self-end pb-0.5 text-xs font-medium text-[#0a2540]/80">
			{unit}
		</span>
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
