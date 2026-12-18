<script lang="ts">
import AlignRightIcon from '@lucide/svelte/icons/align-right';
import ChevronRightIcon from '@lucide/svelte/icons/chevron-right';
import LockIcon from '@lucide/svelte/icons/lock';
import SearchIcon from '@lucide/svelte/icons/search';
import XIcon from '@lucide/svelte/icons/x';
import { SITE_NAME } from '@xirpl/shared';
import { untrack } from 'svelte';
import { slide } from 'svelte/transition';
import { Button } from '#lib/components/ui/button/index.ts';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInput,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from '#lib/components/ui/sidebar/index.ts';
import {
  getSidebarGroups,
  type SidebarNavChild,
  type SidebarNavGroup,
  type SidebarNavItem,
} from '#lib/constants/navigation.ts';
import type { SessionUser } from '#lib/server/auth/session.ts';
import { cn } from '#lib/utils.ts';
import { page } from '$app/state';
import SidebarActiveIndicator from './SidebarActiveIndicator.svelte';
import SidebarFooterMeta from './SidebarFooterMeta.svelte';

let { user = null }: { user?: SessionUser | null } = $props();

const activeText =
  'text-(--brand-ink) hover:bg-transparent hover:text-(--brand-ink) data-active:bg-transparent';
const activeFallback =
  'bg-pastel-blue border-brand-blue/50 shadow-[0_3px_0_0_var(--duo-shade)] data-active:bg-pastel-blue';
const itemBase =
  'relative z-10 h-10 rounded-xl border-2 border-transparent text-sm font-semibold transition-colors duration-200';

const sb = useSidebar();
const currentPath = $derived(page.url.pathname);
const currentFullUrl = $derived(`${page.url.pathname}${page.url.search}`);
const groups = $derived(getSidebarGroups(user));

let searchQuery = $state('');
let expandedIds = $state<Record<string, boolean>>({});
let contentEl = $state<HTMLDivElement | null>(null);
let pillVisible = $state(false);

const filteredGroups = $derived.by<SidebarNavGroup[]>(() => {
  const q = searchQuery.trim().toLowerCase();
  if (!q) return groups;

  const result: SidebarNavGroup[] = [];
  for (const group of groups) {
    const items: SidebarNavItem[] = [];
    for (const item of group.items) {
      const parentMatch = item.name.toLowerCase().includes(q);
      if (item.children?.length) {
        const matchingChildren = item.children.filter((c) =>
          c.name.toLowerCase().includes(q),
        );
        if (parentMatch) {
          items.push(item);
        } else if (matchingChildren.length > 0) {
          items.push({ ...item, children: matchingChildren });
        }
      } else if (parentMatch) {
        items.push(item);
      }
    }
    if (items.length > 0) {
      result.push({ ...group, items });
    }
  }
  return result;
});

function isChildActive(child: SidebarNavChild): boolean {
  const [childPath, childQuery] = child.path.split('?');
  if (currentPath !== childPath) return false;
  if (!childQuery) {
    return !page.url.searchParams.has('mode');
  }
  const params = new URLSearchParams(childQuery);
  for (const [key, val] of params.entries()) {
    if (page.url.searchParams.get(key) !== val) return false;
  }
  return true;
}

function isItemActive(item: SidebarNavItem): boolean {
  if (item.children?.length) return false;
  return item.matchPrefix
    ? currentPath.startsWith(item.matchPrefix)
    : currentPath === item.path;
}

function isParentExpanded(item: SidebarNavItem): boolean {
  if (searchQuery.trim().length > 0) return true;
  if (expandedIds[item.id] !== undefined) return expandedIds[item.id]!;
  return item.children?.some((c) => isChildActive(c)) ?? false;
}

function toggleExpand(id: string, currentlyOpen: boolean) {
  expandedIds = { ...expandedIds, [id]: !currentlyOpen };
}

$effect(() => {
  void currentFullUrl;
  untrack(() => {
    sb.setOpenMobile(false);
    const activeEl = contentEl?.querySelector('[data-active]');
    activeEl?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });
});
</script>

<Sidebar collapsible="offcanvas">
  <SidebarHeader class="gap-2.5 pb-2">
    <div class="flex items-start justify-between gap-2 px-2 py-1">
      <a href="/" class="flex items-center gap-2">
        <img
          src="/favicon.ico"
          alt=""
          width="34"
          height="34"
          class="rounded-xl"
        />
        <span class="flex flex-col leading-tight">
          <span class="font-display text-brand-navy text-base font-semibold dark:text-white">
            {SITE_NAME}
          </span>
          <span class="text-muted-foreground text-xs font-medium">
            SMK N 1 Kandeman
          </span>
        </span>
      </a>
      <Button
        size="icon"
        variant="ghost"
        class="size-9 rounded-xl"
        aria-label="Tutup menu"
        onclick={sb.toggleSidebar}
        pointer
      >
        <AlignRightIcon class="size-4" />
      </Button>
    </div>

    <div class="relative px-2">
      <SearchIcon
        class="text-muted-foreground pointer-events-none absolute top-1/2 left-4 size-3.5 -translate-y-1/2"
      />
      <SidebarInput
        bind:value={searchQuery}
        type="text"
        inputmode="search"
        placeholder="Cari menu"
        aria-label="Cari menu sidebar"
        class="h-11 rounded-xl pr-11 pl-9 text-xs font-medium sm:h-10 sm:pr-10"
        onkeydown={(e) => {
          if (e.key === 'Escape' && searchQuery) {
            searchQuery = '';
          }
        }}
      />
      {#if searchQuery}
        <button
          type="button"
          onclick={() => (searchQuery = '')}
          aria-label="Hapus pencarian"
          class="text-muted-foreground hover:text-foreground absolute top-1/2 right-2 flex size-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg sm:size-9"
        >
          <XIcon class="size-4 sm:size-3.5" />
        </button>
      {/if}
    </div>
  </SidebarHeader>

  <SidebarContent
    bind:ref={contentEl}
    class="relative scroll-smooth whitespace-nowrap"
  >
    <SidebarActiveIndicator
      container={contentEl}
      activeKey={`${currentFullUrl}:${Boolean(user)}:${searchQuery}:${JSON.stringify(expandedIds)}`}
      bind:visible={pillVisible}
      class="bg-pastel-blue border-brand-blue/50 shadow-[0_3px_0_0_var(--duo-shade)]"
    />

    {#if filteredGroups.length === 0}
      <div class="text-muted-foreground px-4 py-8 text-center text-xs font-medium">
        Menu "{searchQuery}" tidak ditemukan
      </div>
    {:else}
      {#each filteredGroups as group (group.title)}
        <SidebarGroup class="py-1.5">
          <SidebarGroupLabel class="text-xs font-medium">
            {group.title}
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu class="gap-1">
              {#each group.items as item (item.id)}
                {#if item.children?.length}
                  {@const open = isParentExpanded(item)}
                  {@const parentActive =
                    !open && item.children.some((c) => isChildActive(c))}
                  <SidebarMenuItem class="relative">
                    <SidebarMenuButton
                      isActive={parentActive}
                      onclick={() => toggleExpand(item.id, open)}
                      aria-expanded={open}
                      class={cn(
                        itemBase,
                        'w-full cursor-pointer justify-between text-foreground hover:bg-secondary/70',
                        parentActive && activeText,
                        parentActive && !pillVisible && activeFallback,
                      )}
                    >
                      <span class="flex items-center gap-2">
                        <item.icon class="size-4" />
                        <span>{item.name}</span>
                      </span>
                      <ChevronRightIcon
                        class={cn(
                          'text-muted-foreground size-4 transition-transform duration-200',
                          open && 'rotate-90',
                        )}
                      />
                    </SidebarMenuButton>

                    {#if open}
                      <div transition:slide={{ duration: 160 }}>
                        <SidebarMenuSub class="mt-1 gap-1">
                          {#each item.children as sub (sub.id)}
                            {@const active = isChildActive(sub)}
                            <SidebarMenuSubItem class="relative">
                              <SidebarMenuSubButton
                                isActive={active}
                                class={cn(
                                  'relative z-10 h-11 rounded-lg border border-transparent text-xs font-medium transition-colors sm:h-9',
                                  active &&
                                    'text-(--brand-ink) hover:bg-transparent hover:text-(--brand-ink) data-active:bg-transparent',
                                  active && !pillVisible && activeFallback,
                                )}
                              >
                                {#snippet child({ props })}
                                  <a
                                    {...props}
                                    href={sub.path}
                                    onclick={(e) => {
                                      (
                                        props.onclick as
                                          | ((ev: MouseEvent) => void)
                                          | undefined
                                      )?.(e);
                                      if (active) {
                                        e.preventDefault();
                                        window.scrollTo({
                                          top: 0,
                                          behavior: 'smooth',
                                        });
                                        sb.setOpenMobile(false);
                                      }
                                    }}
                                  >
                                    <sub.icon class="size-3.5" />
                                    <span>{sub.name}</span>
                                  </a>
                                {/snippet}
                              </SidebarMenuSubButton>
                            </SidebarMenuSubItem>
                          {/each}
                        </SidebarMenuSub>
                      </div>
                    {/if}
                  </SidebarMenuItem>
                {:else}
                  {@const isActive = isItemActive(item)}
                  <SidebarMenuItem class="relative">
                    <SidebarMenuButton
                      {isActive}
                      class={cn(
                        itemBase,
                        isActive && activeText,
                        isActive && !pillVisible && activeFallback,
                      )}
                    >
                      {#snippet child({ props })}
                        <a
                          {...props}
                          href={item.path}
                          onclick={(e) => {
                            (
                              props.onclick as
                                | ((ev: MouseEvent) => void)
                                | undefined
                            )?.(e);
                            e.currentTarget.scrollIntoView({
                              behavior: 'smooth',
                              block: 'nearest',
                            });
                            if (isActive) {
                              e.preventDefault();
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                              sb.setOpenMobile(false);
                            }
                          }}
                        >
                          <item.icon class="size-4" />
                          <span>{item.name}</span>
                          {#if item.id === 'bazzar-orders'}
                            <LockIcon class="text-muted-foreground ml-auto size-3.5" />
                          {/if}
                        </a>
                      {/snippet}
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                {/if}
              {/each}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      {/each}
    {/if}
  </SidebarContent>

  <SidebarFooter>
    <div class="border-border/70 flex flex-col gap-1 border-t px-2 pt-2.5 pb-1">
      <SidebarFooterMeta />
    </div>
  </SidebarFooter>
</Sidebar>
