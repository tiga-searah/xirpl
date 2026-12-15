<script lang="ts">
import AlignLeftIcon from '@lucide/svelte/icons/align-left';
import LogOutIcon from '@lucide/svelte/icons/log-out';
import MoonIcon from '@lucide/svelte/icons/moon';
import SunIcon from '@lucide/svelte/icons/sun';
import { SITE_NAME } from '@xirpl/shared';
import api, { fileUrl } from '#lib/client/api.ts';
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from '#lib/components/ui/avatar/index.ts';
import { Button } from '#lib/components/ui/button/index.ts';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '#lib/components/ui/dropdown-menu/index.ts';
import { useSidebar } from '#lib/components/ui/sidebar/index.ts';
import type { SessionUser } from '#lib/server/auth/session.ts';
import { mode, toggleThemeWithReveal } from '#lib/theme.svelte.ts';
import { cn } from '#lib/utils.ts';

let { user = null }: { user?: SessionUser | null } = $props();

const sb = useSidebar();
const expanded = $derived(sb.isMobile ? sb.openMobile : sb.open);

let mounted = $state(false);
$effect(() => {
  mounted = true;
});

const initial = $derived(
  (user?.display_name || user?.username)?.charAt(0) ?? '',
);

function handleThemeToggle(e: MouseEvent) {
  toggleThemeWithReveal({ clientX: e.clientX, clientY: e.clientY });
}

async function handleLogout() {
  await api.auth.logout.post();
  location.reload();
}
</script>

<header
  class="sticky top-0 z-10 border-b-2 border-border bg-background/80 backdrop-blur"
  style="view-transition-name: navbar"
>
  <div class="mx-auto flex max-w-360 items-center gap-2 px-3 py-2.5 md:px-4">
    <!-- Like web NavBar: toggle + brand slide away while sidebar is open. -->
    <div
      class={cn(
        'flex items-center gap-1 transition-all duration-500',
        expanded && 'pointer-events-none -translate-y-5 opacity-0',
      )}
    >
      <Button
        size="icon"
        variant="ghost"
        class="size-10 rounded-2xl"
        aria-label={expanded ? 'Tutup menu' : 'Buka menu'}
        aria-expanded={expanded}
        onclick={sb.toggleSidebar}
        pointer
      >
        <AlignLeftIcon />
      </Button>
      <a
        href="/admin"
        class="flex items-center gap-2 rounded-2xl px-1 py-1.5"
        aria-label={`${SITE_NAME} Admin`}
      >
        <img
          src="/favicon.ico"
          alt=""
          width="32"
          height="32"
          class="size-8 rounded-lg"
        />
        <span class="flex flex-col leading-tight">
          <span class="font-display text-lg font-extrabold uppercase tracking-tight">
            {SITE_NAME}
          </span>
          <span class="font-display text-xs font-bold uppercase tracking-widest text-primary">
            Admin
          </span>
        </span>
      </a>
    </div>

    <div class="ml-auto flex items-center gap-2">
      {#if mounted}
        <Button
          variant="ghost"
          size="icon-lg"
          aria-label="Ganti tema"
          onclick={handleThemeToggle}
        >
          {#if mode.current === 'dark'}
            <SunIcon class="size-6" />
          {:else}
            <MoonIcon class="size-6" />
          {/if}
        </Button>
      {/if}

      <DropdownMenu>
        <DropdownMenuTrigger
          class="ring-offset-background focus-visible:ring-ring cursor-pointer rounded-full focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
          aria-label="Profil"
        >
          <Avatar class="size-10 border-2">
            <AvatarImage
              src={user?.avatar_url ? fileUrl(user.avatar_url) : undefined}
              alt=""
            />
            <AvatarFallback>{initial}</AvatarFallback>
          </Avatar>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          class="w-fit overflow-hidden rounded-2xl p-0"
          align="end"
        >
          <div class="grid grid-cols-[1fr_auto] grid-rows-[auto_auto] gap-x-2 px-4 py-2">
            <Avatar size="lg" class="row-span-2 self-center">
              <AvatarImage
                src={user?.avatar_url ? fileUrl(user.avatar_url) : undefined}
                alt=""
              />
              <AvatarFallback>{initial}</AvatarFallback>
            </Avatar>
            <h2 class="font-bold">
              {user?.display_name ?? user?.username ?? '—'}
            </h2>
            <p class="text-sm text-muted-foreground">{user?.email}</p>
          </div>
          <DropdownMenuSeparator class="m-0" />
          <DropdownMenuItem
            class="h-10 cursor-pointer justify-center font-bold"
            onSelect={handleLogout}
          >
            <LogOutIcon /> Log Out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  </div>
</header>
