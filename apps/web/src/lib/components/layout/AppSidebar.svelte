<script lang="ts">
	import IconLayoutSidebarLeftCollapse from '@tabler/icons-svelte-runes/icons/layout-sidebar-left-collapse';
	import IconSearch from '@tabler/icons-svelte-runes/icons/search';
	import { untrack } from 'svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Sidebar from '#lib/components/ui/sidebar/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { getUiContext } from '#lib/stores/ui.svelte.js';
	import { page } from '$app/state';
	import { getVisibleNavGroups, NAV_GROUPS } from './nav-config.js';
	import SidebarActiveIndicator from './SidebarActiveIndicator.svelte';
	import SidebarFooterMeta from './SidebarFooterMeta.svelte';
	import SidebarNavItem from './SidebarNavItem.svelte';

	const auth = getAuthContext();
	const sidebar = Sidebar.useSidebar();
	const ui = getUiContext();

	let contentEl = $state<HTMLDivElement | null>(null);
	let pillVisible = $state(false);
	let expandedItems = $state<Record<string, boolean>>({});
	let pathname = $derived(page.url.pathname);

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
	class="border-sidebar-border border-r-2 print:hidden"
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
					class="size-8 shrink-0 rounded-xl transition-transform duration-200 ease-(--ease-spring) hover:scale-105 hover:rotate-6"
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
				class="border-border bg-muted rounded-md border px-1.5 py-0.5 text-xs font-semibold"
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
									<SidebarNavItem
										{item}
										{pathname}
										{pillVisible}
										expanded={expandedItems[item.href] ?? true}
										onToggleExpand={toggleExpanded}
										onNavigate={() => sidebar.setOpenMobile(false)}
									/>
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
		<div class="mt-auto pt-4 pb-1">
			<SidebarFooterMeta />
		</div>
	</Sidebar.Content>
</Sidebar.Root>
