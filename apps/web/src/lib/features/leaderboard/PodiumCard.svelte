<script lang="ts">
import IconCrown from '@tabler/icons-svelte-runes/icons/crown';
import XiRplMascot from '#lib/components/shared/XiRplMascot.svelte';
import type { LeaderboardEntry } from '#lib/types/habit.ts';
import { cn } from '#lib/utils.ts';
import BoardAvatar from './BoardAvatar.svelte';
import StreakPill from './StreakPill.svelte';

/** Podium colors: gold, silver, bronze for the top three ranks. */
const MEDALS = [
  {
    tile: 'border-brand-yellow bg-pastel-yellow [--duo-shade:#e0a800]',
    badge: 'bg-brand-yellow text-brand-navy',
    avatar: 'size-18 text-lg',
    minH: 'sm:min-h-64',
    points: 'text-3xl',
  },
  {
    tile: 'border-slate-300 bg-slate-100 [--duo-shade:#a8b6c5]',
    badge: 'bg-slate-300 text-brand-navy',
    avatar: 'size-16 text-base',
    minH: 'sm:min-h-54',
    points: 'text-2xl',
  },
  {
    tile: 'border-[#eab68a] bg-[#ffe3cf] [--duo-shade:#cd8b52]',
    badge: 'bg-[#e0995f] text-brand-navy',
    avatar: 'size-14 text-base',
    minH: 'sm:min-h-48',
    points: 'text-2xl',
  },
] as const;

// Podium column positions on desktop: silver left, gold center, bronze right.
const PODIUM_PLACE = [
  'sm:col-start-2 sm:row-start-1',
  'sm:col-start-1 sm:row-start-1',
  'sm:col-start-3 sm:row-start-1',
] as const;

let {
  entry,
  place,
  selfId = undefined,
  avatarUrl = null,
}: {
  entry: LeaderboardEntry;
  place: number;
  selfId?: string;
  avatarUrl?: string | null;
} = $props();

const medal = $derived(MEDALS[place] ?? MEDALS[0]);
const podiumPos = $derived(PODIUM_PLACE[place] ?? PODIUM_PLACE[0]);
const me = $derived(entry.user_id === selfId);
</script>

<div
  style="--podium-delay: {place * 80}ms"
  class={cn(
    'podium-enter duo-card relative flex min-h-44 flex-col items-center gap-1.5 rounded-3xl border-2 p-4 text-center',
    medal.tile,
    podiumPos,
    medal.minH,
    me && 'ring-2 ring-brand-blue ring-offset-2 ring-offset-background',
  )}
>
  {#if place === 0}
    <div class="absolute -top-5 left-1/2 -translate-x-1/2 -rotate-8">
      <IconCrown
        class="size-9 fill-amber-400 text-amber-600"
        aria-hidden="true"
      />
    </div>
    <XiRplMascot
      pose="cheer"
      tool="trophy"
      toolRight="medal"
      size={110}
      class="pointer-events-none absolute -top-14 right-0 z-10 rotate-10 sm:-right-4"
    />
  {/if}

  <span
    class={cn(
      'mt-1 grid size-8 place-items-center rounded-full border-2 border-white/70 text-sm font-semibold tabular-nums shadow-sm',
      medal.badge,
    )}
  >
    {entry.rank}
  </span>

  <a
    href={`/users/${entry.user_id}`}
    aria-label={`Lihat profil ${entry.name}`}
    class="flex max-w-full flex-col items-center gap-1.5 rounded-2xl text-brand-navy focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-navy"
  >
    <BoardAvatar
      name={entry.name}
      {avatarUrl}
      class={medal.avatar}
    />
    <span
      class="max-w-full truncate text-sm font-semibold"
      title={entry.name}
    >
      {entry.name}
    </span>
  </a>

  <p class="flex items-baseline justify-center gap-1">
    <span class={cn('font-semibold tabular-nums text-brand-navy', medal.points)}>
      {entry.points}
    </span>
    <span class="text-xs font-medium text-brand-navy">poin</span>
  </p>

  <StreakPill value={entry.streak} class="text-brand-navy" />

  {#if me}
    <span class="absolute top-2 right-2 rounded-full bg-brand-blue px-2 py-0.5 text-xs font-medium text-white">
      Kamu
    </span>
  {/if}
</div>

<style>
@keyframes podium-in {
  from {
    opacity: 0;
    transform: translateY(10px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.podium-enter {
  animation: podium-in 0.35s cubic-bezier(0.22, 1, 0.36, 1) both;
  animation-delay: var(--podium-delay, 0ms);
}
</style>
