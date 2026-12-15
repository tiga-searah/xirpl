<script lang="ts">
import {
  AlbumIcon,
  AlignRightIcon,
  BookOpenCheckIcon,
  CalendarDaysIcon,
  ClipboardCheckIcon,
  ClipboardListIcon,
  Code2Icon,
  HomeIcon,
  LayoutDashboardIcon,
  LockIcon,
  TrophyIcon,
} from '@lucide/svelte';
import { SITE_NAME } from '@xirpl/shared';
import { untrack } from 'svelte';
import { page } from '$app/state';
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
import { getDayTheme } from '#lib/day-theme.ts';
import type { SessionUser } from '#lib/server/auth/session.ts';
import { cn } from '#lib/utils.ts';

let { user = null }: { user?: SessionUser | null } = $props();

const bars = [
  {
    title: 'Menu',
    items: [
      { name: 'Home', icon: HomeIcon, path: '/' },
      { name: 'Album', icon: AlbumIcon, path: '/albums' },
      { name: 'Jurnal Kebiasaan', icon: BookOpenCheckIcon, path: '/habit' },
      { name: 'Peringkat', icon: TrophyIcon, path: '/leaderboard' },
    ],
  },
  {
    title: 'Administrasi Kelas',
    items: [
      {
        name: 'Jadwal Pelajaran',
        icon: CalendarDaysIcon,
        path: '/schedules/subject',
      },
      {
        name: 'Jadwal Piket',
        icon: ClipboardListIcon,
        path: '/schedules/picket',
      },
    ],
  },
] as const;

const activeText =
  'text-[var(--brand-ink)] hover:bg-transparent hover:text-[var(--brand-ink)]';
const itemBase =
  'relative z-10 h-11 rounded-2xl border-2 border-transparent text-base font-extrabold transition-colors duration-200';

const sb = useSidebar();
const isAdmin = $derived(isSidebarAdminRole(user?.role));
const currentPath = $derived(page.url.pathname);

let contentEl = $state<HTMLDivElement | null>(null);
let isYellow = $state(false);

$effect(() => {
  isYellow = getDayTheme() === 'yellow';
});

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

  <SidebarContent bind:ref={contentEl} class="scroll-smooth whitespace-nowrap">
    {#each bars as group (group.title)}
      <SidebarGroup>
        <SidebarGroupLabel class="text-xs font-extrabold tracking-widest uppercase">
          {group.title}
        </SidebarGroupLabel>
        <SidebarGroupContent>
          <SidebarMenu class="gap-1.5">
            {#each group.items as item (item.name)}
              {@const isActive = currentPath === item.path}
              <SidebarMenuItem class="relative">
                {#if isActive}
                  <span
                    class="bg-pastel-blue border-brand-blue/50 pointer-events-none absolute inset-0 z-0 rounded-2xl border-2 shadow-[0_3px_0_0_var(--duo-shade)]"
                  ></span>
                {/if}
                <SidebarMenuButton
                  {isActive}
                  class={cn(itemBase, isActive && activeText)}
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
          Bazzar
        </SidebarGroupLabel>
        <SidebarGroupContent>
          <SidebarMenu class="gap-1.5">
            <SidebarMenuItem class="relative">
              {#if isBazzarActive}
                <span
                  class="bg-pastel-blue border-brand-blue/50 pointer-events-none absolute inset-0 z-0 rounded-2xl border-2 shadow-[0_3px_0_0_var(--duo-shade)]"
                ></span>
              {/if}
              <SidebarMenuButton
                isActive={isBazzarActive}
                class={cn(itemBase, isBazzarActive && activeText)}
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
      {#if isYellow}
        <div class="mb-1 flex justify-center">
          <img
            src="/images/nailong-9.webp"
            alt="Nailong"
            width="56"
            height="56"
            class="h-14 w-14 object-contain drop-shadow-[0_4px_8px_rgba(10,37,64,0.18)]"
          />
        </div>
      {/if}
      <div class="flex items-center justify-center gap-1">
        <a
          href="https://github.com/tiga-searah/xirpl"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="GitHub XI RPL"
          class="text-muted-foreground hover:bg-secondary hover:text-foreground flex size-9 items-center justify-center rounded-xl border-2 border-transparent transition-colors"
        >
          <svg
            viewBox="0 0 1024 1024"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
            class="size-4.5 shrink-0"
          >
            <path
              fill-rule="evenodd"
              clip-rule="evenodd"
              d="M8 0C3.58 0 0 3.58 0 8C0 11.54 2.29 14.53 5.47 15.59C5.87 15.66 6.02 15.42 6.02 15.21C6.02 15.02 6.01 14.39 6.01 13.72C4 14.09 3.48 13.23 3.32 12.78C3.23 12.55 2.84 11.84 2.5 11.65C2.22 11.5 1.82 11.13 2.49 11.12C3.12 11.11 3.57 11.7 3.72 11.94C4.44 13.15 5.59 12.81 6.05 12.6C6.12 12.08 6.33 11.73 6.56 11.53C4.78 11.33 2.92 10.64 2.92 7.58C2.92 6.71 3.23 5.99 3.74 5.43C3.66 5.23 3.38 4.41 3.82 3.31C3.82 3.31 4.49 3.1 6.02 4.13C6.66 3.95 7.34 3.86 8.02 3.86C8.7 3.86 9.38 3.95 10.02 4.13C11.55 3.09 12.22 3.31 12.22 3.31C12.66 4.41 12.38 5.23 12.3 5.43C12.81 5.99 13.12 6.7 13.12 7.58C13.12 10.65 11.25 11.33 9.47 11.53C9.76 11.78 10.01 12.26 10.01 13.01C10.01 14.08 10 14.94 10 15.21C10 15.42 10.15 15.67 10.55 15.59C13.71 14.53 16 11.53 16 8C16 3.58 12.42 0 8 0Z"
              transform="scale(64)"
              fill="currentColor"
            />
          </svg>
        </a>
        <a
          href="https://api-xirpl.tigasearah.my.id"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Dokumentasi API XI RPL"
          class="text-muted-foreground hover:bg-secondary hover:text-foreground flex size-9 items-center justify-center rounded-xl border-2 border-transparent transition-colors"
        >
          <Code2Icon class="size-4.5" />
        </a>
      </div>
      <p class="text-muted-foreground mt-1 text-center text-[11px] font-semibold tracking-wide">
        V2.1.9
      </p>
      <p class="text-muted-foreground mt-1 text-center text-[11px] font-semibold tracking-wide">
        © 2026 TigaSearah
      </p>
    </div>
  </SidebarFooter>
</Sidebar>
