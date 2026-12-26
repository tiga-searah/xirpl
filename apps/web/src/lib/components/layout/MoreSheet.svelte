<script lang="ts">
	import IconChevronRight from '@tabler/icons-svelte-runes/icons/chevron-right';
	import IconLock from '@tabler/icons-svelte-runes/icons/lock';
	import IconX from '@tabler/icons-svelte-runes/icons/x';
	import { untrack } from 'svelte';
	import * as Sheet from '#lib/components/ui/sheet/index.js';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { getUiContext } from '#lib/stores/ui.svelte.js';
	import { cn } from '#lib/utils/cn.js';
	import { page } from '$app/state';
	import {
		getMobileLockedItems,
		getMobileMoreGroups,
		isNavActive,
		isNavGroupActive,
		QUICK_LINKS,
	} from './nav-config.js';
	import SidebarFooterMeta from './SidebarFooterMeta.svelte';

	const auth = getAuthContext();
	const ui = getUiContext();

	let pathname = $derived(page.url.pathname);
	let moreGroups = $derived(
		auth.user
			? getMobileMoreGroups(auth.user.role, auth.user.effectivePermissions)
			: getMobileMoreGroups(undefined, undefined),
	);
	let lockedItems = $derived(
		auth.user
			? getMobileLockedItems(auth.user.role, auth.user.effectivePermissions)
			: [],
	);

	$effect(() => {
		void pathname;
		untrack(() => {
			ui.moreOpen = false;
		});
	});
</script>

<Sheet.Root bind:open={ui.moreOpen}>
	<Sheet.Content
		side="bottom"
		showCloseButton={false}
		class="bg-background max-h-[82svh] gap-0 overflow-hidden rounded-t-3xl p-0 md:hidden"
	>
		<div class="flex justify-center pt-2.5 pb-1" aria-hidden="true">
			<span class="bg-border h-1 w-9 rounded-full"></span>
		</div>

		<Sheet.Header
			class="border-border/60 flex flex-row items-center justify-between gap-2 border-b px-5 pt-1 pb-3"
		>
			<Sheet.Title class="font-display text-lg font-semibold text-foreground">
				Lainnya
			</Sheet.Title>
			<Sheet.Description class="sr-only">
				Daftar halaman kelas, progres, pengelolaan, dan akun.
			</Sheet.Description>
			<Sheet.Close
				aria-label="Tutup menu lainnya"
				class="bg-muted/70 text-muted-foreground hover:bg-muted flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors"
			>
				<IconX stroke={2} class="size-4" />
			</Sheet.Close>
		</Sheet.Header>

		<div
			class="no-scrollbar flex-1 space-y-5 overflow-y-auto px-4 pt-4 pb-[calc(1.5rem+var(--safe-bottom))]"
		>
			{#each moreGroups as group (group.id)}
				<section>
					{#if group.label}
						<h3 class="text-muted-foreground px-2 pb-1.5 text-xs font-medium">
							{group.label}
						</h3>
					{/if}
					<div
						class="border-border bg-card divide-border/60 divide-y overflow-hidden rounded-2xl border"
					>
						{#each group.items as item (item.href)}
							{const active = $derived(isNavGroupActive(item, pathname))}
							<a
								href={item.href}
								aria-current={active ? 'page' : undefined}
								onclick={() => (ui.moreOpen = false)}
								class={cn(
									'flex min-h-12 w-full items-center gap-3.5 px-4 py-3 text-left text-sm transition-colors duration-150',
									active
										? 'bg-brand-soft text-brand-ink font-semibold'
										: 'text-foreground hover:bg-muted/50 font-medium',
								)}
							>
								{#if active && item.iconFilled}
									<item.iconFilled class="size-5 shrink-0" />
								{:else}
									<item.icon
										stroke={active ? 2.25 : 1.75}
										class="size-5 shrink-0"
									/>
								{/if}
								<span class="flex-1 truncate">{item.label}</span>
								<IconChevronRight
									stroke={2}
									class={cn(
										'size-4 shrink-0',
										active ? 'text-brand-ink/70' : 'text-muted-foreground/50',
									)}
								/>
							</a>
						{/each}
					</div>
				</section>
			{/each}

			{#if lockedItems.length > 0}
				<section>
					<h3 class="text-muted-foreground px-2 pb-1.5 text-xs font-medium">
						Segera hadir
					</h3>
					<div
						class="border-border bg-card divide-border/60 divide-y overflow-hidden rounded-2xl border"
					>
						{#each lockedItems as item (item.href)}
							<div
								aria-disabled="true"
								class="text-muted-foreground flex min-h-12 w-full cursor-default items-center gap-3.5 px-4 py-3 text-left text-sm font-medium"
							>
								{#if item.icon}
									<item.icon stroke={1.75} class="size-5 shrink-0" />
								{/if}
								<span class="flex-1 truncate">{item.label}</span>
								<span class="text-muted-foreground/80 text-xs">Segera</span>
								<IconLock stroke={1.75} class="size-4 shrink-0" />
							</div>
						{/each}
					</div>
				</section>
			{/if}

			<section>
				<h3 class="text-muted-foreground px-2 pb-1.5 text-xs font-medium">
					Akun
				</h3>
				<div
					class="border-border bg-card divide-border/60 divide-y overflow-hidden rounded-2xl border"
				>
					{#each QUICK_LINKS as link (link.href)}
						{const active = $derived(isNavActive(link, pathname))}
						<a
							href={link.href}
							aria-current={active ? 'page' : undefined}
							onclick={() => (ui.moreOpen = false)}
							class={cn(
								'flex min-h-12 w-full items-center gap-3.5 px-4 py-3 text-left text-sm transition-colors duration-150',
								active
									? 'bg-brand-soft text-brand-ink font-semibold'
									: 'text-foreground hover:bg-muted/50 font-medium',
							)}
						>
							<link.icon
								stroke={active ? 2.25 : 1.75}
								class="size-5 shrink-0"
							/>
							<span class="flex-1 truncate">{link.label}</span>
							<IconChevronRight
								stroke={2}
								class={cn(
									'size-4 shrink-0',
									active ? 'text-brand-ink/70' : 'text-muted-foreground/50',
								)}
							/>
						</a>
					{/each}
				</div>
			</section>

			<div class="pt-1">
				<SidebarFooterMeta inline />
			</div>
		</div>
	</Sheet.Content>
</Sheet.Root>
