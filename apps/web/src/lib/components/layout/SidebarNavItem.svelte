<script lang="ts">
	import IconChevronDown from '@tabler/icons-svelte-runes/icons/chevron-down';
	import IconLock from '@tabler/icons-svelte-runes/icons/lock';
	import * as Sidebar from '#lib/components/ui/sidebar/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import { cn } from '#lib/utils/cn.js';
	import { isNavActive, isNavGroupActive, type NavItem } from './nav-config.js';

	let {
		item,
		pathname,
		pillVisible,
		expanded,
		onToggleExpand,
		onNavigate,
	}: {
		item: NavItem;
		pathname: string;
		pillVisible: boolean;
		expanded: boolean;
		onToggleExpand: (href: string) => void;
		onNavigate: () => void;
	} = $props();

	let groupActive = $derived(isNavGroupActive(item, pathname));
	let parentActive = $derived(!expanded && groupActive);
	let itemActive = $derived(isNavActive(item, pathname));
</script>

{#if item.children?.length}
	<Sidebar.MenuItem class="relative">
		<Sidebar.MenuButton
			isActive={parentActive}
			tooltipContent={item.label}
			aria-expanded={expanded}
			onclick={() => onToggleExpand(item.href)}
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
					class="transition-transform duration-200 ease-(--ease-spring) group-hover/nav-item:scale-110"
				/>
			{:else}
				<item.icon
					stroke={parentActive ? 2.5 : 2}
					class="transition-transform duration-200 ease-(--ease-spring) group-hover/nav-item:scale-110"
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
				'grid transition-[grid-template-rows,opacity] duration-300 ease-(--ease-out-expo)',
				expanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
			)}
		>
			<div class="overflow-hidden">
				<Sidebar.MenuSub
					class="border-sidebar-border mx-0 mt-1 ml-5 gap-1 border-l-2 py-0.5 pr-0 pl-2.5"
				>
					{#each item.children as sub (sub.href)}
						{const subActive = $derived(expanded && isNavActive(sub, pathname))}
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
													<sub.icon stroke={2} class="size-4 shrink-0" />
												{/if}
												<span class="flex-1 truncate text-left">
													{sub.label}
												</span>
												<IconLock stroke={2} class="size-3.5 shrink-0" />
											</button>
										{/snippet}
									</Tooltip.Trigger>
									<Tooltip.Content side="right">Belum dibuka</Tooltip.Content>
								</Tooltip.Root>
							{:else}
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
											aria-current={subActive ? 'page' : undefined}
											onclick={onNavigate}
											{...props}
										>
											{#if subActive && sub.iconFilled}
												<sub.iconFilled
													class="size-4 shrink-0 transition-transform duration-200 ease-(--ease-spring) group-hover/sub-item:scale-110"
												/>
											{:else if sub.icon}
												<sub.icon
													stroke={subActive ? 2.5 : 2}
													class="size-4 shrink-0 transition-transform duration-200 ease-(--ease-spring) group-hover/sub-item:scale-110"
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
			isActive={itemActive}
			tooltipContent={item.label}
			class={cn(
				'group/nav-item relative z-10 h-10 rounded-xl border-2 px-2.5 font-semibold transition-[color,background-color,transform] duration-200 active:scale-[0.98] active:bg-transparent',
				itemActive
					? pillVisible
						? 'border-transparent bg-transparent text-brand-ink hover:bg-transparent hover:text-brand-ink data-active:bg-transparent data-active:text-brand-ink'
						: 'elevation-1 border-brand/50 bg-brand-soft text-brand-ink hover:bg-brand-soft hover:text-brand-ink data-active:bg-brand-soft data-active:text-brand-ink [--ledge-color:color-mix(in_srgb,var(--brand)_32%,var(--ledge))]'
					: 'border-transparent text-foreground hover:bg-muted/70 hover:text-foreground',
			)}
		>
			{#snippet child({ props })}
				<a
					href={item.href}
					aria-current={itemActive ? 'page' : undefined}
					onclick={onNavigate}
					{...props}
				>
					{#if itemActive && item.iconFilled}
						<item.iconFilled
							class="transition-transform duration-200 ease-(--ease-spring) group-hover/nav-item:scale-110"
						/>
					{:else}
						<item.icon
							stroke={itemActive ? 2.5 : 2}
							class="transition-transform duration-200 ease-(--ease-spring) group-hover/nav-item:scale-110"
						/>
					{/if}
					<span>{item.label}</span>
				</a>
			{/snippet}
		</Sidebar.MenuButton>
	</Sidebar.MenuItem>
{/if}
