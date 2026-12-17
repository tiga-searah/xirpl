<script lang="ts">
import AlignLeftIcon from '@lucide/svelte/icons/align-left';
import FlameIcon from '@lucide/svelte/icons/flame';
import LogOutIcon from '@lucide/svelte/icons/log-out';
import MoonIcon from '@lucide/svelte/icons/moon';
import SnowflakeIcon from '@lucide/svelte/icons/snowflake';
import SunIcon from '@lucide/svelte/icons/sun';
import UserRoundIcon from '@lucide/svelte/icons/user-round';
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
import { fmtDate, type StreakData } from '#lib/constants/habit-data.ts';
import type { SessionUser } from '#lib/server/auth/session.ts';
import { mode, toggleThemeWithReveal } from '#lib/theme.svelte.ts';
import { cn } from '#lib/utils.ts';
import { page } from '$app/state';

let { user = null }: { user?: SessionUser | null } = $props();

const sb = useSidebar();
const expanded = $derived(sb.isMobile ? sb.openMobile : sb.open);

let streak = $state<StreakData | null>(null);
let mounted = $state(false);
let themeItemRef = $state<HTMLElement | null>(null);

$effect(() => {
  mounted = true;
});

$effect(() => {
  if (!user) {
    streak = null;
    return;
  }
  let alive = true;
  api.checkins.streak
    .get()
    .then(({ data }) => {
      if (alive) streak = data?.data ?? null;
    })
    .catch(() => {});
  return () => {
    alive = false;
  };
});

const isActiveStreak = $derived(
  !!streak && streak.streak > 0 && streak.since === fmtDate(new Date()),
);
const loginHref = $derived(
  `/login?r=${encodeURIComponent(page.url.pathname + page.url.search)}`,
);
const triggerInitial = $derived(
  (user?.display_name || user?.username)?.charAt(0) ?? '',
);
const menuInitial = $derived(
  (user?.display_name?.trim() || user?.username)?.charAt(0).toUpperCase() ?? '',
);

async function handleLogout() {
  await api.auth.logout.post();
  location.reload();
}

function handleThemeSelect(e: Event) {
  e.preventDefault();
  const {
    left = 0,
    top = 0,
    width = 0,
    height = 0,
  } = themeItemRef?.getBoundingClientRect() ?? {};
  toggleThemeWithReveal({
    clientX: left + width / 2,
    clientY: top + height / 2,
  });
}
</script>

<nav
  class="bg-background sticky top-0 z-50 h-16 w-full border-b-2"
  style="view-transition-name: navbar"
>
  <div class="mx-auto flex h-full max-w-360 items-center justify-between gap-2 px-3 md:px-4">
    <div
      class={cn(
        'flex items-center gap-1 transition-all duration-500 ease-out',
        expanded ? 'pointer-events-none -translate-y-5 opacity-0' : 'translate-y-0 opacity-100',
      )}
    >
      <Button
        size="icon"
        variant="ghost"
        class="size-10 rounded-2xl"
        aria-label={expanded ? 'Tutup menu' : 'Buka menu'}
        aria-expanded={expanded}
        pointer
        onclick={sb.toggleSidebar}
      >
        <AlignLeftIcon class="size-5" />
      </Button>
      <a href="/" class="flex items-center gap-2 rounded-2xl px-1 py-1.5">
        <img
          src="/favicon.ico"
          alt=""
          width="32"
          height="32"
          class="rounded-lg"
        />
        <span class="font-display text-brand-navy text-lg font-extrabold tracking-tight uppercase sm:text-xl dark:text-white">
          {SITE_NAME}
        </span>
      </a>
    </div>

    <div class="flex items-center gap-2">
      {#if streak}
        <a
          href="/habit"
          title={isActiveStreak
            ? `Streak ${streak.streak} hari`
            : `Streak ${streak.streak} hari (belum dinyalakan hari ini)`}
          class={cn(
            'duo-card duo-press relative flex h-11 items-center gap-1.5 overflow-hidden rounded-full px-3 font-extrabold [--duo-depth:3px] sm:px-3.5',
            isActiveStreak
              ? 'border-brand-yellow bg-pastel-yellow text-brand-navy [--duo-shade:#e0a800] dark:bg-amber-400/20 dark:text-amber-200'
              : 'border-muted-foreground/30 bg-muted-foreground/15 text-muted-foreground [--duo-shade:color-mix(in_srgb,var(--muted-foreground)_35%,transparent)]',
          )}
        >
          {#if !isActiveStreak}
            <span
              aria-hidden="true"
              class="pointer-events-none absolute inset-0 bg-linear-to-tr from-white/0 via-white/45 to-sky-200/30 dark:via-sky-200/10 dark:to-sky-300/10"
            ></span>
          {/if}
          <span class="relative inline-flex items-center justify-center">
            <FlameIcon
              class={cn(
                'size-4 sm:size-4.5',
                isActiveStreak && 'text-amber-600',
              )}
            />
            {#if !isActiveStreak}
              <SnowflakeIcon
                aria-hidden="true"
                class="absolute -top-1 -right-1.5 size-3 text-sky-400 drop-shadow-[0_0_2px_rgba(255,255,255,0.8)] dark:text-sky-300 dark:drop-shadow-none"
              />
            {/if}
          </span>
          <span class="relative text-base tabular-nums">{streak.streak}</span>
          <span class="sr-only">hari streak</span>
        </a>
      {/if}

      <DropdownMenu>
        <DropdownMenuTrigger
          class="ring-offset-background focus-visible:ring-ring cursor-pointer rounded-full focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
          aria-label="Profil"
        >
          <Avatar class="border-border size-10 border-2">
            <AvatarImage
              src={user?.avatar_url ? fileUrl(user.avatar_url) : undefined}
              alt=""
            />
            <AvatarFallback class="bg-pastel-blue font-bold text-brand-navy">
              {#if triggerInitial}
                {triggerInitial}
              {:else}
                <UserRoundIcon class="size-5" aria-hidden="true" />
              {/if}
            </AvatarFallback>
          </Avatar>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          class="w-72 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl p-0"
          align="end"
        >
          <DropdownMenuItem
            class="cursor-pointer gap-3 rounded-none px-4 py-4 hover:bg-accent focus:bg-accent"
          >
            {#snippet child({ props })}
              <a {...props} href={user ? '/profile' : loginHref}>
                <Avatar class="size-11 shrink-0 border-2 border-border">
                  <AvatarImage
                    src={user?.avatar_url ? fileUrl(user.avatar_url) : undefined}
                    alt=""
                  />
                  <AvatarFallback class="bg-pastel-blue font-bold text-brand-navy">
                    {#if menuInitial}
                      {menuInitial}
                    {:else}
                      <UserRoundIcon aria-hidden="true" />
                    {/if}
                  </AvatarFallback>
                </Avatar>
                <div class="min-w-0 flex-1">
                  <p class="truncate font-bold">
                    {user?.display_name?.trim() || user?.username || 'Masuk'}
                  </p>
                  <p class="truncate text-xs text-muted-foreground">
                    {user?.email ?? 'Masuk ke akun kamu'}
                  </p>
                </div>
              </a>
            {/snippet}
          </DropdownMenuItem>
          {#if user}
            <DropdownMenuSeparator class="m-0" />
            <DropdownMenuItem
              class="min-h-11 cursor-pointer justify-center rounded-none font-bold"
              onSelect={handleLogout}
            >
              <LogOutIcon aria-hidden="true" /> Log Out
            </DropdownMenuItem>
          {/if}
          <DropdownMenuSeparator class="m-0" />
          {#if mounted}
            <DropdownMenuItem
              bind:ref={themeItemRef}
              class="h-10 cursor-pointer justify-center font-bold"
              onSelect={handleThemeSelect}
            >
              {#if mode.current === 'dark'}
                <MoonIcon />
                Mode Terang
              {:else}
                <SunIcon />
                Mode Gelap
              {/if}
            </DropdownMenuItem>
          {/if}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  </div>
</nav>
