<script lang="ts">
import IconCalendarEvent from '@tabler/icons-svelte-runes/icons/calendar-event';
import IconUsersGroup from '@tabler/icons-svelte-runes/icons/users-group';
import XiRplMascot from '#lib/components/shared/XiRplMascot.svelte';
import { Card, CardContent } from '#lib/components/ui/card/index.ts';
import type { PicketDay } from '#lib/types/schedule.ts';
import { cn } from '#lib/utils.ts';

let { item }: { item: PicketDay } = $props();
</script>

<!-- Mascot hangs outside the card, so it can't live inside `overflow-hidden`. -->
<div class="relative h-full">
  <div
    class="pointer-events-none absolute -top-11 -right-3 z-10 w-28"
    aria-hidden="true"
  >
    <XiRplMascot
      pose={item.pose}
      tool={item.tool}
      size={112}
      class="h-auto w-full"
    />
  </div>

  <Card
    class="border-border bg-card duo-card h-full gap-0 overflow-hidden rounded-2xl p-0"
  >
    <div
      class="border-border flex items-center justify-between gap-3 border-b-2 px-4 py-4"
    >
      <div class="flex min-w-0 items-center gap-3">
        <div
          class={cn(
            'flex size-10 shrink-0 items-center justify-center rounded-xl',
            item.lightColor,
          )}
        >
          <IconCalendarEvent
            class={cn('size-6', item.iconColor)}
            aria-hidden="true"
          />
        </div>
        <h3
          class="text-foreground min-w-0 truncate text-lg font-semibold"
        >
          {item.day}
        </h3>
      </div>
      <span
        class={cn(
          'text-muted-foreground flex shrink-0 items-center gap-1 text-xs font-medium tabular-nums',
          item.iconColor,
        )}
      >
        <IconUsersGroup class="size-5" aria-hidden="true" />
        {item.members.length}
      </span>
    </div>

    <CardContent class="p-4">
      <ol
        class="space-y-2"
        aria-label={`Petugas piket hari ${item.day}`}
      >
        {#each item.members as member, memberIndex (member)}
          <li
            class="bg-secondary/70 flex items-center gap-3 rounded-lg px-3 py-2.5"
          >
            <span
              class={cn(
                'flex size-6 shrink-0 items-center justify-center rounded-md text-xs font-semibold tabular-nums',
                item.lightColor,
                item.iconColor,
              )}
              aria-hidden="true"
            >
              {memberIndex + 1}
            </span>
            <span class="text-foreground min-w-0 truncate text-sm font-medium">
              {member}
            </span>
          </li>
        {/each}
      </ol>
    </CardContent>
  </Card>
</div>
