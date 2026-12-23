<script lang="ts">
	import IconDots from '@tabler/icons-svelte-runes/icons/dots';
	import IconMoon from '@tabler/icons-svelte-runes/icons/moon';
	import IconSun from '@tabler/icons-svelte-runes/icons/sun';
	import { mode } from 'mode-watcher';
	import ActiveIndicator from '#lib/components/shared/ActiveIndicator.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Separator } from '#lib/components/ui/separator/index.js';
	import * as Sheet from '#lib/components/ui/sheet/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { getUiContext } from '#lib/stores/ui.svelte.js';
	import { cn } from '#lib/utils/cn.js';
	import { toggleThemeWithReveal } from '#lib/utils/theme.js';
	import { page } from '$app/state';
	import {
		getVisibleNavGroups,
		isNavActive,
		MOBILE_PRIMARY_NAV,
		NAV_GROUPS,
	} from './nav-config.js';

	const auth = getAuthContext();
	const ui = getUiContext();
	let navGridEl = $state<HTMLDivElement | null>(null);
	let pillVisible = $state(false);
	let pathname = $derived(page.url.pathname);
	let groups = $derived(
		auth.user
			? getVisibleNavGroups(auth.user.role, auth.user.effectivePermissions)
			: NAV_GROUPS,
	);
</script>

<nav
	aria-label="Navigasi seluler"
	class="bg-card/95 border-border fixed inset-x-0 bottom-0 z-40 border-t-2 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur md:hidden"
>
	<div
		bind:this={navGridEl}
		class="relative mx-auto grid max-w-lg grid-cols-5 gap-1"
	>
		<ActiveIndicator
			container={navGridEl}
			activeKey={pathname}
			activeSelector='[data-bottom-nav-item][aria-current="page"]'
			itemSelector="[data-bottom-nav-item]"
			orientation="horizontal"
			bind:visible={pillVisible}
		/>
		{#each MOBILE_PRIMARY_NAV as item (item.href)}
			<a
				href={item.href}
				data-bottom-nav-item
				aria-current={isNavActive(item, pathname) ? 'page' : undefined}
				class={cn(
					'relative z-10 flex flex-col items-center justify-center gap-0.5 rounded-xl border-2 px-1 py-1.5 text-[11px] font-semibold transition-colors duration-200',
					isNavActive(item, pathname)
						? pillVisible
							? 'border-transparent bg-transparent text-brand-ink'
							: 'elevation-1 border-brand/50 bg-brand-soft text-brand-ink [--ledge-color:color-mix(in_srgb,var(--brand)_32%,var(--ledge))]'
						: 'border-transparent text-muted-foreground hover:bg-muted/70 hover:text-foreground',
				)}
			>
				{#if isNavActive(item, pathname) && item.iconFilled}
					<item.iconFilled class="size-5" />
				{:else}
					<item.icon
						class="size-5"
						stroke={isNavActive(item, pathname) ? 2.5 : 2}
					/>
				{/if}
				<span class="truncate">{item.label}</span>
			</a>
		{/each}

		<button
			type="button"
			data-bottom-nav-item
			aria-label="Halaman lainnya"
			class="relative z-10 flex flex-col items-center justify-center gap-0.5 rounded-xl border-2 border-transparent px-1 py-1.5 text-[11px] font-semibold text-muted-foreground transition-colors hover:bg-muted/70 hover:text-foreground"
			onclick={() => (ui.moreOpen = true)}
		>
			<IconDots class="size-5" stroke={2} />
			<span>Lainnya</span>
		</button>
	</div>
</nav>

<Sheet.Root bind:open={ui.moreOpen}>
	<Sheet.Content side="bottom" class="max-h-[82vh] overflow-y-auto p-5">
		<Sheet.Header class="flex flex-row items-center justify-between gap-3 pb-2">
			<Sheet.Title class="font-display text-lg font-bold"> Menu </Sheet.Title>
			<Button
				type="button"
				variant="outline"
				size="sm"
				aria-label="Ganti tema warna"
				onclick={(event: MouseEvent) => toggleThemeWithReveal(event)}
			>
				{#if mode.current === 'dark'}
					<IconSun data-icon="inline-start" stroke={2} />
					Terang
				{:else}
					<IconMoon data-icon="inline-start" stroke={2} />
					Gelap
				{/if}
			</Button>
		</Sheet.Header>
		<Separator class="mb-3" />
		<div class="flex flex-col gap-4">
			{#each groups as group (group.id)}
				<div class="flex flex-col gap-1.5">
					{#if group.label}
						<p class="text-muted-foreground px-1 text-xs font-semibold">
							{group.label}
						</p>
					{/if}
					<div class="grid grid-cols-2 gap-2">
						{#each group.items as item (item.href)}
							{#if !item.scopes || auth.user}
								<a
									href={item.href}
									onclick={() => (ui.moreOpen = false)}
									class={cn(
										'flex items-center gap-2 rounded-xl border-2 px-3 py-2.5 text-sm font-semibold transition-colors',
										isNavActive(item, pathname)
											? 'elevation-1 border-brand/50 bg-brand-soft text-brand-ink [--ledge-color:color-mix(in_srgb,var(--brand)_32%,var(--ledge))]'
											: 'elevation-0 border-border bg-card text-foreground hover:bg-muted',
									)}
								>
									{#if isNavActive(item, pathname) && item.iconFilled}
										<item.iconFilled class="size-4 shrink-0" />
									{:else}
										<item.icon
											class="size-4 shrink-0"
											stroke={isNavActive(item, pathname) ? 2.5 : 2}
										/>
									{/if}
									<span class="truncate">{item.label}</span>
								</a>
							{:else if auth.loading}
								<Skeleton class="h-11 rounded-xl" />
							{/if}
						{/each}
					</div>
				</div>
			{/each}
		</div>
	</Sheet.Content>
</Sheet.Root>
