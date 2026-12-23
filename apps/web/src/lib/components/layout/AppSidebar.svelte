<script lang="ts">
	import IconLayoutSidebarLeftCollapse from '@tabler/icons-svelte-runes/icons/layout-sidebar-left-collapse';
	import IconSearch from '@tabler/icons-svelte-runes/icons/search';
	import ActiveIndicator from '#lib/components/shared/ActiveIndicator.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Sidebar from '#lib/components/ui/sidebar/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { getUiContext } from '#lib/stores/ui.svelte.js';
	import { cn } from '#lib/utils/cn.js';
	import { page } from '$app/state';
	import {
		getVisibleNavGroups,
		isNavActive,
		NAV_GROUPS,
	} from './nav-config.js';

	const auth = getAuthContext();
	const sidebar = Sidebar.useSidebar();
	const ui = getUiContext();

	let contentEl = $state<HTMLDivElement | null>(null);
	let pillVisible = $state(false);
	let pathname = $derived(page.url.pathname);
	let groups = $derived(
		(auth.user
			? getVisibleNavGroups(auth.user.role, auth.user.effectivePermissions)
			: NAV_GROUPS
		).map((group) => ({
			...group,
			hasVisibleItems: group.items.some((item) => !item.scopes || auth.user),
		})),
	);
</script>

{#if !sidebar.isMobile}
	<Sidebar.Root
		collapsible="offcanvas"
		class="border-sidebar-border border-r-2"
	>
		<Sidebar.Header class="border-sidebar-border border-b-2 px-3 py-3">
			<div class="flex items-center justify-between gap-2">
				<a
					href="/"
					class="flex min-w-0 items-center gap-2.5 rounded-xl px-1 py-0.5 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
				>
					<img
						src="/favicon.ico"
						alt=""
						width="34"
						height="34"
						class="size-8.5 shrink-0 rounded-xl"
					>
					<div class="grid flex-1 leading-tight">
						<span class="font-display text-base font-bold text-foreground">
							XI RPL
						</span>
						<span class="text-muted-foreground truncate text-xs">
							SMK N 1 Kandeman
						</span>
					</div>
				</a>

				<Tooltip.Root>
					<Tooltip.Trigger>
						{#snippet child({ props })}
							<Button
								{...props}
								variant="ghost"
								size="icon-sm"
								aria-label="Tutup sidebar"
								onclick={sidebar.toggle}
							>
								<IconLayoutSidebarLeftCollapse stroke={2} />
							</Button>
						{/snippet}
					</Tooltip.Trigger>
					<Tooltip.Content>Tutup sidebar</Tooltip.Content>
				</Tooltip.Root>
			</div>
		</Sidebar.Header>

		<Sidebar.Content
			bind:ref={contentEl}
			class="relative gap-2 scroll-smooth px-2 py-3"
		>
			<Button
				variant="outline"
				size="sm"
				class="text-muted-foreground h-9 w-full shrink-0 justify-start rounded-xl shadow-none!"
				onclick={() => {
					sidebar.setOpenMobile(false);
					ui.commandOpen = true;
				}}
			>
				<IconSearch data-icon="inline-start" stroke={2} />
				<span class="flex-1 text-left font-medium">Cari...</span>
				<kbd
					class="border-border bg-muted rounded-md border px-1.5 py-0.5 text-[10px] font-semibold"
				>
					Ctrl+K
				</kbd>
			</Button>

			<ActiveIndicator
				container={contentEl}
				activeKey={`${pathname}:${sidebar.state}:${sidebar.isMobile}:${Boolean(auth.user)}`}
				activeSelector='[data-sidebar="menu-button"][data-active="true"], [data-sidebar="menu-sub-button"][data-active="true"]'
				itemSelector='[data-sidebar="menu-button"], [data-sidebar="menu-sub-button"]'
				orientation="vertical"
				bind:visible={pillVisible}
			/>
			{#each groups as group (group.id)}
				{#if group.hasVisibleItems || auth.loading}
					<Sidebar.Group class="p-0 pb-2">
						{#if group.label}
							<Sidebar.GroupLabel
								class="text-muted-foreground px-2.5 pb-1 text-xs font-semibold"
							>
								{group.label}
							</Sidebar.GroupLabel>
						{/if}
						<Sidebar.GroupContent>
							<Sidebar.Menu class="gap-1">
								{#each group.items as item (item.href)}
									{#if !item.scopes || auth.user}
										<Sidebar.MenuItem class="relative">
											<Sidebar.MenuButton
												isActive={isNavActive(item, pathname)}
												tooltipContent={item.label}
												class={cn(
													'relative z-10 h-10 rounded-xl border-2 px-2.5 font-semibold transition-colors duration-200 active:bg-transparent',
													isNavActive(item, pathname)
														? pillVisible
															? 'border-transparent bg-transparent text-brand-ink hover:bg-transparent hover:text-brand-ink data-active:bg-transparent data-active:text-brand-ink'
															: 'elevation-1 border-brand/50 bg-brand-soft text-brand-ink hover:bg-brand-soft hover:text-brand-ink data-active:bg-brand-soft data-active:text-brand-ink [--ledge-color:color-mix(in_srgb,var(--brand)_32%,var(--ledge))]'
														: 'border-transparent text-foreground hover:bg-muted/70 hover:text-foreground',
												)}
											>
												{#snippet child({ props })}
													<a
														href={item.href}
														aria-current={isNavActive(item, pathname)
															? 'page'
															: undefined}
														onclick={() => sidebar.setOpenMobile(false)}
														{...props}
													>
														{#if isNavActive(item, pathname) && item.iconFilled}
															<item.iconFilled />
														{:else}
															<item.icon
																stroke={isNavActive(item, pathname) ? 2.5 : 2}
															/>
														{/if}
														<span>{item.label}</span>
													</a>
												{/snippet}
											</Sidebar.MenuButton>
										</Sidebar.MenuItem>
									{:else if auth.loading}
										<Sidebar.MenuItem>
											<div class="flex h-10 items-center gap-2.5 px-2.5">
												<Skeleton class="size-4 shrink-0 rounded-md" />
												<Skeleton class="h-4 flex-1 rounded-md" />
											</div>
										</Sidebar.MenuItem>
									{/if}
								{/each}
							</Sidebar.Menu>
						</Sidebar.GroupContent>
					</Sidebar.Group>
				{/if}
			{/each}
		</Sidebar.Content>
	</Sidebar.Root>
{/if}
