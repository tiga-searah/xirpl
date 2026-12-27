<script lang="ts">
	import IconArrowRight from '@tabler/icons-svelte-runes/icons/arrow-right';
	import IconEye from '@tabler/icons-svelte-runes/icons/eye';
	import IconEyeOff from '@tabler/icons-svelte-runes/icons/eye-off';
	import IconHistory from '@tabler/icons-svelte-runes/icons/history';
	import LencanaBadge from '#lib/components/shared/LencanaBadge.svelte';
	import XpIcon from '#lib/components/shared/XpIcon.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import { cn } from '#lib/utils/cn.js';
	import { buildRecentlyEarned } from './rewards.js';
	import type { AchievementItem, XpLogItem } from './types.js';

	const MAX_EVENTS = 3;

	const dateFormatter = new Intl.DateTimeFormat('id-ID', {
		timeZone: 'Asia/Jakarta',
		day: 'numeric',
		month: 'short',
		year: 'numeric',
	});

	function formatEventDate(iso: string) {
		const date = new Date(iso);
		if (!Number.isFinite(date.getTime())) return '';
		return dateFormatter.format(date);
	}

	let {
		xpLogs = null,
		achievements = [],
		isSelf = false,
		xpLogsAvailable = false,
		isVisible = true,
		onToggleVisibility,
		onViewXpHistory,
	}: {
		xpLogs?: readonly XpLogItem[] | null;
		achievements?: readonly AchievementItem[];
		isSelf?: boolean;
		xpLogsAvailable?: boolean;
		isVisible?: boolean;
		onToggleVisibility?: () => void;
		onViewXpHistory?: () => void;
	} = $props();

	let events = $derived(
		buildRecentlyEarned(xpLogs, achievements, MAX_EVENTS).map((event) => ({
			event,
			formattedDate: formatEventDate(event.timestamp),
			amountLabel:
				typeof event.amount === 'number' && event.amount !== 0
					? `${event.amount > 0 ? '+' : ''}${event.amount} XP`
					: null,
		})),
	);
	let hiddenForPublic = $derived(!isSelf && !isVisible);
	let hiddenForSelf = $derived(isSelf && !isVisible);
</script>

<section aria-labelledby="recently-earned-heading" class="space-y-3">
	<div class="flex items-center justify-between gap-3">
		<div class="flex flex-wrap items-center gap-2">
			<h2
				id="recently-earned-heading"
				class="font-display text-xl font-semibold tracking-tight text-foreground md:text-2xl"
			>
				Baru Didapat
			</h2>

			{#if isSelf && onToggleVisibility}
				<Tooltip.Root>
					<Tooltip.Trigger>
						{#snippet child({ props })}
							<button
								{...props}
								type="button"
								onclick={onToggleVisibility}
								aria-label={isVisible
									? 'Tampil ke publik (klik untuk sembunyikan)'
									: 'Disembunyikan dari publik (klik untuk tampilkan)'}
								class={cn(
									'inline-flex size-6 items-center justify-center rounded-md transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
									isVisible
										? 'text-muted-foreground hover:text-foreground'
										: 'text-amber-600 dark:text-amber-400',
								)}
							>
								{#if isVisible}
									<IconEye class="size-3.5" aria-hidden="true" />
								{:else}
									<IconEyeOff class="size-3.5" aria-hidden="true" />
								{/if}
							</button>
						{/snippet}
					</Tooltip.Trigger>
					<Tooltip.Content>
						{isVisible
							? 'Tampil ke publik (klik untuk sembunyikan)'
							: 'Disembunyikan dari publik (klik untuk tampilkan)'}
					</Tooltip.Content>
				</Tooltip.Root>
			{/if}
		</div>

		{#if isSelf && xpLogsAvailable && onViewXpHistory}
			<Tooltip.Root>
				<Tooltip.Trigger>
					{#snippet child({ props })}
						<Button
							{...props}
							variant="ghost"
							size="icon"
							onclick={onViewXpHistory}
							aria-label="Selengkapnya"
							class="group/arrow size-10 shrink-0 rounded-xl hover:bg-transparent active:bg-transparent dark:hover:bg-transparent [&_svg:not([class*=size-])]:size-5"
						>
							<IconArrowRight
								stroke={2.25}
								class="transition-transform duration-200 ease-out group-hover/arrow:translate-x-1"
							/>
						</Button>
					{/snippet}
				</Tooltip.Trigger>
				<Tooltip.Content>Selengkapnya</Tooltip.Content>
			</Tooltip.Root>
		{/if}
	</div>

	{#if hiddenForPublic}
		<div class="flex items-center gap-2 py-4 text-sm text-muted-foreground">
			<IconEyeOff
				class="size-4 shrink-0 text-muted-foreground/70"
				aria-hidden="true"
			/>
			<span>Disembunyikan</span>
		</div>
	{:else if events.length > 0}
		<ul
			class={cn(
				'divide-y divide-border/50 transition-opacity',
				hiddenForSelf && 'opacity-65',
			)}
		>
			{#each events as item (item.event.key)}
				<li class="flex items-center gap-3 py-3">
					{#if item.event.type === 'medal'}
						<LencanaBadge
							family={item.event.family}
							tier={item.event.tier}
							class="size-9 shrink-0"
						/>
					{:else}
						<div
							class="flex size-9 shrink-0 items-center justify-center rounded-full bg-xp/12"
						>
							<XpIcon class="size-5" />
						</div>
					{/if}

					<div class="min-w-0 flex-1">
						<div class="flex items-center gap-2">
							<p class="truncate text-sm font-medium text-foreground">
								{item.event.title}
							</p>
							<span class="shrink-0 text-xs font-medium text-muted-foreground">
								{item.event.type === 'medal' ? 'Pencapaian' : 'XP'}
							</span>
						</div>
						<p class="truncate text-xs text-muted-foreground">
							{item.event.subtitle}
						</p>
					</div>

					<div class="shrink-0 text-right">
						{#if item.event.type === 'medal' && item.amountLabel}
							<p class="text-xs font-semibold tabular-nums text-xp-ink">
								{item.amountLabel}
							</p>
						{/if}
						<p class="text-xs tabular-nums text-muted-foreground">
							{item.formattedDate}
						</p>
					</div>
				</li>
			{/each}
		</ul>
	{:else}
		<div
			class={cn(
				'flex items-center gap-2.5 py-5 text-sm text-muted-foreground',
				hiddenForSelf && 'opacity-65',
			)}
		>
			<IconHistory
				class="size-4.5 shrink-0 text-muted-foreground"
				aria-hidden="true"
			/>
			<span>Belum ada aktivitas hadiah.</span>
		</div>
	{/if}
</section>
