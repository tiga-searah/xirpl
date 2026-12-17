<script lang="ts">
import AlignRightIcon from '@lucide/svelte/icons/align-right';
import ClipboardCheckIcon from '@lucide/svelte/icons/clipboard-check';
import LayoutDashboardIcon from '@lucide/svelte/icons/layout-dashboard';
import LockIcon from '@lucide/svelte/icons/lock';
import { SITE_NAME } from '@xirpl/shared';
import { untrack } from 'svelte';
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
  useSidebar,
} from '#lib/components/ui/sidebar/index.ts';
import { isSidebarAdminRole } from '#lib/constants/habit-admin.ts';
import { APP_SIDEBAR_GROUPS } from '#lib/constants/navigation.ts';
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
  'relative z-10 h-11 rounded-2xl border-2 border-transparent text-base font-extrabold transition-colors duration-200';

const sb = useSidebar();
const isAdmin = $derived(isSidebarAdminRole(user?.role));
const currentPath = $derived(page.url.pathname);

let contentEl = $state<HTMLDivElement | null>(null);
let pillVisible = $state(false);

// Close after navigation commits — closing on click races the route
// transition and the sheet re-pops mid-render.
$effect(() => {
  void currentPath;
  untrack(() => {
    sb.setOpenMobile(false);
    const activeEl = contentEl?.querySelector('[data-active]');
    activeEl?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });
});
</script>

<Sidebar collapsible="offcanvas">
  <SidebarHeader>
    <div class="flex items-start justify-between gap-2 px-2 py-1">
      <a href="/" class="flex items-center gap-2">
        <img
          src="/favicon.ico"
          alt=""
          width="36"
          height="36"
          class="rounded-xl"
        />
        <span class="flex flex-col leading-tight">
          <span class="font-display text-brand-navy text-lg font-extrabold dark:text-white">
            {SITE_NAME}
          </span>
          <span class="text-muted-foreground text-[11px] font-semibold tracking-wide uppercase">
            SMK N 1 Kandeman
          </span>
        </span>
      </a>
      <Button
        size="icon"
        variant="ghost"
        class="size-10 rounded-2xl"
        aria-label="Tutup menu"
        onclick={sb.toggleSidebar}
        pointer
      >
        <AlignRightIcon />
      </Button>
    </div>
  </SidebarHeader>

  <SidebarContent
    bind:ref={contentEl}
    class="relative scroll-smooth whitespace-nowrap"
  >
    <SidebarActiveIndicator
      container={contentEl}
      activeKey={`${currentPath}:${Boolean(user)}`}
      bind:visible={pillVisible}
      class="bg-pastel-blue border-brand-blue/50 shadow-[0_3px_0_0_var(--duo-shade)]"
    />
    {#each APP_SIDEBAR_GROUPS as group (group.title)}
      <SidebarGroup>
        <SidebarGroupLabel class="text-xs font-extrabold tracking-widest uppercase">
          {group.title}
        </SidebarGroupLabel>
        <SidebarGroupContent>
          <SidebarMenu class="gap-1.5">
            {#each group.items as item (item.name)}
              {@const isActive = currentPath === item.path}
              <SidebarMenuItem class="relative">
                <SidebarMenuButton
                  {isActive}
                  class={cn(itemBase, isActive && activeText, isActive && !pillVisible && activeFallback)}
                >
                  {#snippet child({ props })}
                    <a
                      {...props}
                      href={item.path}
                      onclick={(e) => {
                        (props.onclick as ((ev: MouseEvent) => void) | undefined)?.(e);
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
                      <item.icon /> {item.name}
                    </a>
                  {/snippet}
                </SidebarMenuButton>
              </SidebarMenuItem>
            {/each}
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
    {/each}

    {#if user}
      {@const isBazzarActive = currentPath === '/bazzar-orders'}
      <SidebarGroup>
        <SidebarGroupLabel class="text-xs font-extrabold tracking-widest uppercase">
          Event
        </SidebarGroupLabel>
        <SidebarGroupContent>
          <SidebarMenu class="gap-1.5">
            <SidebarMenuItem class="relative">
              <SidebarMenuButton
                isActive={isBazzarActive}
                class={cn(
                  itemBase,
                  isBazzarActive && activeText,
                  isBazzarActive && !pillVisible && activeFallback,
                )}
              >
                {#snippet child({ props })}
                  <a
                    {...props}
                    href="/bazzar-orders"
                    onclick={(e) => {
                      (props.onclick as ((ev: MouseEvent) => void) | undefined)?.(e);
                      e.currentTarget.scrollIntoView({
                        behavior: 'smooth',
                        block: 'nearest',
                      });
                      if (isBazzarActive) {
                        e.preventDefault();
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                        sb.setOpenMobile(false);
                      }
                    }}
                  >
                    <ClipboardCheckIcon /> Pesanan Bazzar
                    <LockIcon class="ml-auto size-4 text-muted-foreground" />
                  </a>
                {/snippet}
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
    {/if}

    {#if isAdmin}
      <SidebarGroup>
        <SidebarGroupLabel class="text-xs font-extrabold tracking-widest uppercase">
          Admin
        </SidebarGroupLabel>
        <SidebarGroupContent>
          <SidebarMenu class="gap-1.5">
            <SidebarMenuItem>
              <SidebarMenuButton class={itemBase}>
                {#snippet child({ props })}
                  <a {...props} href="/admin">
                    <LayoutDashboardIcon /> Panel Admin
                  </a>
                {/snippet}
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarGroupContent>
      </SidebarGroup>
    {/if}
  </SidebarContent>

  <SidebarFooter>
    <div class="border-border/70 flex flex-col gap-1 px-2 pt-3 pb-1">
      <SidebarFooterMeta />
    </div>
  </SidebarFooter>
</Sidebar>
