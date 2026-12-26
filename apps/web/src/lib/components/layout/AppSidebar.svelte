<script lang="ts">
	import IconChevronDown from '@tabler/icons-svelte-runes/icons/chevron-down';
	import IconLayoutSidebarLeftCollapse from '@tabler/icons-svelte-runes/icons/layout-sidebar-left-collapse';
	import IconLock from '@tabler/icons-svelte-runes/icons/lock';
	import IconSearch from '@tabler/icons-svelte-runes/icons/search';
	import { untrack } from 'svelte';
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
		isNavGroupActive,
		NAV_GROUPS,
		type NavItem,
	} from './nav-config.js';
	import SidebarActiveIndicator from './SidebarActiveIndicator.svelte';
	import SidebarFooterMeta from './SidebarFooterMeta.svelte';

	const auth = getAuthContext();
	const sidebar = Sidebar.useSidebar();
	const ui = getUiContext();

	let contentEl = $state<HTMLDivElement | null>(null);
	let pillVisible = $state(false);
	let expandedItems = $state<Record<string, boolean>>({});
	let pathname = $derived(page.url.pathname);

	function isExpanded(item: NavItem) {
		return expandedItems[item.href] ?? true;
	}

	function toggleExpanded(href: string) {
		expandedItems[href] = !(expandedItems[href] ?? true);
	}
	let groups = $derived(
		(auth.user
			? getVisibleNavGroups(auth.user.role, auth.user.effectivePermissions)
			: NAV_GROUPS
		).map((group) => ({
			...group,
			hasVisibleItems: group.items.some((item) => !item.scopes || auth.user),
		})),
	);

	$effect(() => {
		void pathname;
		untrack(() => {
			sidebar.setOpenMobile(false);
			const activeEl = contentEl?.querySelector('[data-active="true"]');
			activeEl?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
		});
	});
</script>

<Sidebar.Root
	collapsible="offcanvas"
	class="border-sidebar-border border-r-2"
	style="view-transition-name: sidebar"
>
	<Sidebar.Header
		class="border-sidebar-border flex h-16 shrink-0 justify-center border-b-2 px-3 py-0"
	>
		<div class="flex items-center justify-between gap-2">
			<a
				href="/"
				class="flex min-w-0 items-center gap-2.5 rounded-xl px-1 py-0.5 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
			>
				<img
					src="/favicon.ico"
					alt=""
					width="32"
					height="32"
					class="size-8 shrink-0 rounded-xl transition-transform duration-200 ease-[var(--ease-spring)] hover:scale-105 hover:rotate-6"
				>
				<div class="grid flex-1 leading-tight">
					<span class="font-display text-base font-semibold text-foreground">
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
		class="no-scrollbar relative gap-2 scroll-smooth px-2 py-3"
	>
		<Button
			variant="outline"
			size="sm"
			class="text-muted-foreground hover:border-brand/40 h-9 w-full shrink-0 justify-start rounded-xl [--duo-depth:2px]"
			onclick={() => {
				sidebar.setOpenMobile(false);
				ui.commandOpen = true;
			}}
		>
			<IconSearch data-icon="inline-start" stroke={2} />
			<span class="flex-1 text-left font-medium">Cari</span>
			<kbd
				class="border-border bg-muted rounded-md border px-1.5 py-0.5 text-[10px] font-semibold"
			>
				Ctrl+K
			</kbd>
		</Button>

		<SidebarActiveIndicator
			container={contentEl}
			activeKey={`${pathname}:${sidebar.state}:${sidebar.isMobile}:${Boolean(auth.user)}:${JSON.stringify(expandedItems)}`}
			bind:visible={pillVisible}
		/>
		{#each groups as group (group.id)}
			{#if group.hasVisibleItems || auth.loading}
				<Sidebar.Group class="p-0 pb-2">
					{#if group.label}
						<Sidebar.GroupLabel
							class="text-muted-foreground px-2.5 pb-1 text-xs font-medium"
						>
							{group.label}
						</Sidebar.GroupLabel>
					{/if}
					<Sidebar.GroupContent>
						<Sidebar.Menu class="gap-1">
							{#each group.items as item (item.href)}
								{#if !item.scopes || auth.user}
									{#if item.children?.length}
										{const expanded = $derived(isExpanded(item))}
										{const groupActive = $derived(
											isNavGroupActive(item, pathname),
										)}
										{const parentActive = $derived(!expanded && groupActive)}
										<Sidebar.MenuItem class="relative">
											<Sidebar.MenuButton
												isActive={parentActive}
												tooltipContent={item.label}
												aria-expanded={expanded}
												onclick={() => toggleExpanded(item.href)}
												class={cn(
													'group/nav-item relative z-10 h-10 rounded-xl border-2 px-2.5 font-semibold transition-[color,background-color,transform] duration-200 active:scale-[0.98] active:bg-transparent',
													parentActive
														? pillVisible
															? 'border-transparent bg-transparent text-brand-ink hover:bg-transparent hover:text-brand-ink data-active:bg-transparent data-active:text-brand-ink'
															: 'elevation-1 border-brand/50 bg-brand-soft text-brand-ink hover:bg-brand-soft hover:text-brand-ink data-active:bg-brand-soft data-active:text-brand-ink [--ledge-color:color-mix(in_srgb,var(--brand)_32%,var(--ledge))]'
														: 'border-transparent text-foreground hover:bg-muted/70 hover:text-foreground',
												)}
											>
												{#if parentActive && item.iconFilled}
													<item.iconFilled
														class="transition-transform duration-200 ease-[var(--ease-spring)] group-hover/nav-item:scale-110"
													/>
												{:else}
													<item.icon
														stroke={parentActive ? 2.5 : 2}
														class="transition-transform duration-200 ease-[var(--ease-spring)] group-hover/nav-item:scale-110"
													/>
												{/if}
												<span class="flex-1 text-left">{item.label}</span>
												<IconChevronDown
													stroke={2}
													class={cn(
														'text-muted-foreground ml-auto size-4 shrink-0 transition-transform duration-200',
														expanded && 'rotate-180',
													)}
												/>
											</Sidebar.MenuButton>
											<div
												aria-hidden={!expanded}
												inert={!expanded}
												class={cn(
													'grid transition-[grid-template-rows,opacity] duration-300 ease-[var(--ease-out-expo)]',
													expanded
														? 'grid-rows-[1fr] opacity-100'
														: 'grid-rows-[0fr] opacity-0',
												)}
											>
												<div class="overflow-hidden">
													<Sidebar.MenuSub
														class="border-sidebar-border mx-0 mt-1 ml-5 gap-1 border-l-2 py-0.5 pr-0 pl-2.5"
													>
														{#each item.children as sub (sub.href)}
															<Sidebar.MenuSubItem class="relative">
																{#if sub.locked}
																	<Tooltip.Root>
																		<Tooltip.Trigger>
																			{#snippet child({ props })}
																				<button
																					{...props}
																					type="button"
																					aria-disabled="true"
																					class="text-muted-foreground flex h-9 w-full cursor-not-allowed items-center gap-2 rounded-xl px-2.5 text-sm font-medium opacity-55"
																				>
																					{#if sub.icon}
																						<sub.icon
																							stroke={2}
																							class="size-4 shrink-0"
																						/>
																					{/if}
																					<span
																						class="flex-1 truncate text-left"
																					>
																						{sub.label}
																					</span>
																					<IconLock
																						stroke={2}
																						class="size-3.5 shrink-0"
																					/>
																				</button>
																			{/snippet}
																		</Tooltip.Trigger>
																		<Tooltip.Content side="right">
																			Belum dibuka
																		</Tooltip.Content>
																	</Tooltip.Root>
																{:else}
																	{const subActive = $derived(
																		expanded && isNavActive(sub, pathname),
																	)}
																	<Sidebar.MenuSubButton
																		isActive={subActive}
																		class={cn(
																			'group/sub-item relative z-10 h-9 rounded-xl border-2 px-2.5 text-sm font-semibold transition-[color,background-color,transform] duration-200 active:scale-[0.98] active:bg-transparent',
																			subActive
																				? pillVisible
																					? 'border-transparent bg-transparent text-brand-ink hover:bg-transparent hover:text-brand-ink data-active:bg-transparent data-active:text-brand-ink [&>svg]:text-brand-ink'
																					: 'elevation-1 border-brand/50 bg-brand-soft text-brand-ink hover:bg-brand-soft hover:text-brand-ink data-active:bg-brand-soft data-active:text-brand-ink [&>svg]:text-brand-ink [--ledge-color:color-mix(in_srgb,var(--brand)_32%,var(--ledge))]'
																				: 'border-transparent text-foreground hover:bg-muted/70 hover:text-foreground [&>svg]:text-foreground',
																		)}
																	>
																		{#snippet child({ props })}
																			<a
																				href={sub.href}
																				aria-current={subActive
																					? 'page'
																					: undefined}
																				onclick={() =>
																					sidebar.setOpenMobile(false)}
																				{...props}
																			>
																				{#if subActive && sub.iconFilled}
																					<sub.iconFilled
																						class="size-4 shrink-0 transition-transform duration-200 ease-[var(--ease-spring)] group-hover/sub-item:scale-110"
																					/>
																				{:else if sub.icon}
																					<sub.icon
																						stroke={subActive ? 2.5 : 2}
																						class="size-4 shrink-0 transition-transform duration-200 ease-[var(--ease-spring)] group-hover/sub-item:scale-110"
																					/>
																				{/if}
																				<span>{sub.label}</span>
																			</a>
																		{/snippet}
																	</Sidebar.MenuSubButton>
																{/if}
															</Sidebar.MenuSubItem>
														{/each}
													</Sidebar.MenuSub>
												</div>
											</div>
										</Sidebar.MenuItem>
									{:else}
										<Sidebar.MenuItem class="relative">
											<Sidebar.MenuButton
												isActive={isNavActive(item, pathname)}
												tooltipContent={item.label}
												class={cn(
													'group/nav-item relative z-10 h-10 rounded-xl border-2 px-2.5 font-semibold transition-[color,background-color,transform] duration-200 active:scale-[0.98] active:bg-transparent',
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
															<item.iconFilled
																class="transition-transform duration-200 ease-[var(--ease-spring)] group-hover/nav-item:scale-110"
															/>
														{:else}
															<item.icon
																stroke={isNavActive(item, pathname) ? 2.5 : 2}
																class="transition-transform duration-200 ease-[var(--ease-spring)] group-hover/nav-item:scale-110"
															/>
														{/if}
														<span>{item.label}</span>
													</a>
												{/snippet}
											</Sidebar.MenuButton>
										</Sidebar.MenuItem>
									{/if}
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

	<Sidebar.Footer class="border-sidebar-border border-t-2 px-2 py-2.5">
		<SidebarFooterMeta />
	</Sidebar.Footer>
</Sidebar.Root>
