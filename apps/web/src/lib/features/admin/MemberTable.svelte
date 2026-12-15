<script lang="ts">
import { Skeleton } from '#lib/components/ui/skeleton/index.ts';
import type { MemberRow } from '#lib/constants/habit-admin.ts';
import { cn } from '#lib/utils.ts';
import { scoreBarClass } from './admin-utils.ts';
import { computeModuleProgress } from './charts/chart-utils.ts';

let {
  rows,
  elapsedDays = 1,
  loading = false,
  onPick,
}: {
  rows: MemberRow[];
  elapsedDays?: number;
  loading?: boolean;
  onPick: (nis: number) => void;
} = $props();

const SKELETON_ROWS = Array.from({ length: 8 }, (_, i) => i);
</script>

{#if loading}
  <div class="overflow-x-auto px-4 py-3">
    <Skeleton class="mb-4 h-7 w-full max-w-3xl rounded-lg" />
    <div class="space-y-2.5">
      {#each SKELETON_ROWS as i (i)}
        <Skeleton class="h-11 w-full rounded-xl" />
      {/each}
    </div>
  </div>
{:else if !rows.length}
  <p class="px-4 py-10 text-center text-sm text-muted-foreground">
    Tidak ada anggota yang cocok.
  </p>
{:else}
  <div class="overflow-x-auto">
    <table class="w-full min-w-3xl text-sm">
      <thead>
        <tr class="border-b border-border/70 text-left text-xs font-semibold tracking-wide text-muted-foreground uppercase dark:border-border">
          <th class="px-4 py-2.5">Anggota</th>
          <th class="px-4 py-2.5">Rata-rata</th>
          <th class="px-4 py-2.5">Ibadah</th>
          <th class="px-4 py-2.5">Hadir</th>
          <th class="px-4 py-2.5">Olahraga</th>
          <th class="px-4 py-2.5">Belajar</th>
          <th class="px-4 py-2.5">Telat</th>
          <th class="px-4 py-2.5">Absen</th>
        </tr>
      </thead>
      <tbody>
        {#each rows as r (r.member.id)}
          {@const mods = computeModuleProgress(
            r.modules,
            r.moduleTotals,
            r.elapsedDays ?? elapsedDays,
            1,
          )}
          <tr
            tabindex="0"
            onclick={() => onPick(r.member.nis)}
            onkeydown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onPick(r.member.nis);
              }
            }}
            class="cursor-pointer border-b border-border/50 transition-colors last:border-0 hover:bg-secondary focus-visible:bg-secondary focus-visible:outline-none dark:border-border/60 dark:hover:bg-secondary/40 dark:focus-visible:bg-secondary/40"
          >
            <td class="px-4 py-3">
              <p class="font-semibold text-foreground dark:text-foreground">
                {r.member.name}
              </p>
              <p class="text-xs text-muted-foreground">NIS {r.member.nis}</p>
            </td>
            <td class="px-4 py-3">
              <div class="flex items-center gap-2">
                <div class="h-1.5 w-16 overflow-hidden rounded-full bg-secondary dark:bg-secondary">
                  <div
                    class={cn('h-full rounded-full', scoreBarClass(r.score))}
                    style:width={`${r.score}%`}
                  ></div>
                </div>
                <span class="font-semibold tabular-nums text-foreground dark:text-foreground">
                  {r.score}%
                </span>
              </div>
            </td>
            {#each mods as mod (mod.key)}
              <td class="px-4 py-3 tabular-nums text-muted-foreground dark:text-foreground">
                <span class="font-medium text-foreground dark:text-foreground">
                  {mod.collected}/{mod.target}
                </span>{' '}
                <span class="text-xs text-muted-foreground">
                  ({mod.pct}%)
                </span>
              </td>
            {/each}
            <td class="px-4 py-3 tabular-nums text-muted-foreground dark:text-foreground">
              {r.late}
            </td>
            <td class="px-4 py-3 tabular-nums text-muted-foreground dark:text-foreground">
              {r.absent}
            </td>
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
{/if}
