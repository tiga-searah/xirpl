<script lang="ts">
import IconAlignRight from '@tabler/icons-svelte-runes/icons/align-right';
import IconChevronRight from '@tabler/icons-svelte-runes/icons/chevron-right';
import IconLock from '@tabler/icons-svelte-runes/icons/lock';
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
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from '#lib/components/ui/sidebar/index.ts';
import { getSidebarGroups } from '#lib/constants/navigation.ts';
import type { SidebarNavChild, SidebarNavItem } from '#lib/types/navigation.ts';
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

let expandedIds = $state<Record<string, boolean>>({});
let contentEl = $state<HTMLDivElement | null>(null);
let pillVisible = $state(false);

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
        <IconAlignRight class="size-5" />
      </Button>
    </div>
  </SidebarHeader>

  <SidebarContent
    bind:ref={contentEl}
    class="relative scroll-smooth whitespace-nowrap"
  >
    <SidebarActiveIndicator
      container={contentEl}
      activeKey={`${currentFullUrl}:${Boolean(user)}:${JSON.stringify(expandedIds)}`}
      bind:visible={pillVisible}
      class="bg-pastel-blue border-brand-blue/50 shadow-[0_3px_0_0_var(--duo-shade)]"
    />

    {#each groups as group (group.title)}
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
                  {@const ParentIcon =
                    parentActive && item.iconFilled
                      ? item.iconFilled
                      : item.icon}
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
                        <ParentIcon class="size-4" />
                        <span>{item.name}</span>
                      </span>
                      <IconChevronRight
                        class={cn(
                          'text-muted-foreground size-5 transition-transform duration-200',
                          open && 'rotate-90',
                        )}
                      />
                    </SidebarMenuButton>

                    {#if open}
                      <div transition:slide={{ duration: 160 }}>
                        <SidebarMenuSub class="mt-1 gap-1">
                          {#each item.children as sub (sub.id)}
                            {@const active = isChildActive(sub)}
                            {@const SubIcon =
                              active && sub.iconFilled
                                ? sub.iconFilled
                                : sub.icon}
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
                                    <SubIcon class="size-3.5" />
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
                  {@const ItemIcon =
                    isActive && item.iconFilled ? item.iconFilled : item.icon}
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
                          <ItemIcon class="size-4" />
                          <span>{item.name}</span>
                          {#if item.id === 'bazzar-orders'}
                            <IconLock class="text-muted-foreground ml-auto size-4" />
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
  </SidebarContent>

  <SidebarFooter>
    <div class="border-border/70 flex flex-col gap-1 border-t px-2 pt-2.5 pb-1">
      <SidebarFooterMeta />
    </div>
  </SidebarFooter>
</Sidebar>
