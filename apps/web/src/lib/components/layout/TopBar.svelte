<script lang="ts">
	import XpIcon from '#lib/components/shared/XpIcon.svelte';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import {
		SidebarTrigger,
		useSidebar,
	} from '#lib/components/ui/sidebar/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { cn } from '#lib/utils/cn.js';
	import NotificationBell from './NotificationBell.svelte';
	import TopBarAccountMenu from './TopBarAccountMenu.svelte';
	import TopBarStreakPill from './TopBarStreakPill.svelte';

	const auth = getAuthContext();
	const sidebar = useSidebar();
	let hideDesktopBrand = $derived(!sidebar.isMobile && sidebar.open);
</script>

<header
	class="bg-background border-border fixed inset-x-0 top-0 z-30 h-16 border-b-2 md:sticky md:top-0 print:hidden"
	style="view-transition-name: navbar;"
>
	<div
		class="mx-auto flex h-full w-full max-w-360 items-center justify-between gap-2 px-4 sm:px-6 lg:px-8"
	>
		<div
			class={cn(
				'flex items-center gap-1 transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]',
				hideDesktopBrand
					? 'md:pointer-events-none md:-translate-y-5 md:opacity-0'
					: 'translate-y-0 opacity-100',
			)}
		>
			<SidebarTrigger class="hidden size-10 rounded-2xl md:inline-flex" />
			<a
				href="/"
				class="flex items-center gap-2 rounded-2xl px-1 py-1.5 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
			>
				<img
					src="/favicon.ico"
					alt=""
					width="32"
					height="32"
					class="size-8 shrink-0 rounded-lg transition-transform duration-200 ease-(--ease-spring) hover:scale-105 hover:rotate-6"
				>
				<span
					class="font-display text-lg font-semibold whitespace-nowrap text-foreground sm:text-xl"
				>
					XI RPL
				</span>
			</a>
		</div>

		<div class="flex items-center gap-2">
			{#if auth.user}
				<TopBarStreakPill />

				<Tooltip.Root>
					<Tooltip.Trigger>
						{#snippet child({ props })}
							<Badge
								{...props}
								variant="outline"
								class="group/xp elevation-2 hidden h-10 cursor-default px-3 text-sm tabular-nums [--duo-depth:3px] sm:inline-flex"
							>
								<XpIcon class="size-5" />
								{auth.user?.xp}
							</Badge>
						{/snippet}
					</Tooltip.Trigger>
					<Tooltip.Content>Total XP</Tooltip.Content>
				</Tooltip.Root>
			{:else if auth.loading}
				<Skeleton class="h-10 w-16 rounded-full" />
				<Skeleton class="hidden h-10 w-18 rounded-full sm:block" />
			{/if}

			<NotificationBell />

			<TopBarAccountMenu />
		</div>
	</div>
</header>
