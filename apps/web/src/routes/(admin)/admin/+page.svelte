<script lang="ts">
import {
  CalendarDaysIcon,
  ChevronRightIcon,
  ScrollTextIcon,
  UsersIcon,
} from '@lucide/svelte';
import { SITE_NAME } from '@xirpl/shared';
import XiRplMascot from '#lib/components/shared/XiRplMascot.svelte';
import { getDayTheme } from '#lib/day-theme.ts';

const SECTIONS = [
  {
    href: '/admin/habit',
    title: 'Dashboard Kebiasaan',
    desc: 'Rekap kebiasaan seluruh anggota kelas.',
    icon: ScrollTextIcon,
    ready: true,
    accent: 'bg-pastel-blue',
  },
  {
    href: '/schedules',
    title: 'Jadwal Pelajaran',
    desc: 'Kelola jadwal pelajaran kelas.',
    icon: CalendarDaysIcon,
    ready: false,
    accent: 'bg-pastel-green',
  },
  {
    href: '/picket',
    title: 'Picket',
    desc: 'Kelola jadwal piket.',
    icon: UsersIcon,
    ready: false,
    accent: 'bg-pastel-yellow',
  },
] as const;

let isYellow = $state(false);

$effect(() => {
  isYellow = getDayTheme() === 'yellow';
});
</script>

<svelte:head>
  <title>Admin | {SITE_NAME}</title>
  <meta name="description" content={`Panel admin ${SITE_NAME}`} />
</svelte:head>

<div class="mx-auto w-full max-w-360 px-4 pb-16 sm:px-6">
  <section class="flex flex-col items-center gap-3 py-12 text-center">
    <div class="flex items-end justify-center gap-3">
      <XiRplMascot pose="cheer" size={140} class="h-auto w-32 sm:w-36" />
      {#if isYellow}
        <img
          src="/images/nailong-10.webp"
          alt="Nailong"
          width="120"
          height="120"
          class="h-auto w-24 drop-shadow-[0_6px_12px_rgba(10,37,64,0.2)] sm:w-28"
        />
      {/if}
    </div>
    <h1 class="font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
      {SITE_NAME}
    </h1>
    <p class="max-w-md text-muted-foreground">Admin Panel</p>
  </section>

  <ul class="mx-auto w-full max-w-xl overflow-hidden rounded-3xl border-2 border-border bg-card">
    {#each SECTIONS as item (item.href)}
      {@const Icon = item.icon}
      <li class="border-border border-b last:border-0">
        {#if item.ready}
          <a
            href={item.href}
            class="hover:bg-accent flex items-center gap-4 px-5 py-4"
          >
            <span
              class={`flex size-10 shrink-0 items-center justify-center rounded-xl border-2 border-border ${item.accent}`}
            >
              <Icon class="size-5 text-brand-navy" />
            </span>
            <span class="min-w-0">
              <span class="font-display block font-bold">{item.title}</span>
              <span class="text-muted-foreground block text-sm">
                {item.desc}
              </span>
            </span>
            <ChevronRightIcon class="text-muted-foreground ml-auto size-5 shrink-0" />
          </a>
        {:else}
          <div class="flex items-center gap-4 px-5 py-4 opacity-60">
            <span
              class={`flex size-10 shrink-0 items-center justify-center rounded-xl border-2 border-border ${item.accent}`}
            >
              <Icon class="size-5 text-brand-navy" />
            </span>
            <span class="min-w-0">
              <span class="font-display block font-bold">{item.title}</span>
              <span class="text-muted-foreground block text-sm">
                {item.desc}
              </span>
            </span>
            <span class="ml-auto shrink-0 rounded-full bg-secondary px-3 py-1 text-xs font-bold text-secondary-foreground">
              Segera
            </span>
          </div>
        {/if}
      </li>
    {/each}
  </ul>
</div>
