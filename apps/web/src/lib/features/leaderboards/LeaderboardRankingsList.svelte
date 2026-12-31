<script lang="ts">
	import type { Treaty } from '@elysia/eden';
	import type { api } from '#lib/api/client.js';
	import StreakIcon from '#lib/components/shared/StreakIcon.svelte';
	import UserAvatar from '#lib/components/shared/UserAvatar.svelte';
	import XpIcon from '#lib/components/shared/XpIcon.svelte';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { cn } from '#lib/utils/cn.js';

	type LeaderboardData = Treaty.Data<typeof api.leaderboards.get>['data'];
	type Category = LeaderboardData['category'];
	type Entry = LeaderboardData['entries'][number];

	let {
		entries,
		category,
		unit,
		currentUserId,
	}: {
		entries: Entry[];
		category: Category;
		unit: string;
		currentUserId: string | undefined;
	} = $props();
</script>

<section class="border-y border-border">
	<ul class="anim-stagger divide-y divide-border">
		{#each entries as entry (entry.userId)}
			<li
				id={entry.userId === currentUserId ? 'peringkatmu' : undefined}
				class={entry.userId === currentUserId ? 'scroll-mt-20' : undefined}
			>
				<a
					href={`/u/${entry.username}`}
					class={cn(
						'flex items-center gap-3 px-4 py-3 transition-colors sm:px-5',
						entry.userId === currentUserId
							? 'bg-brand-soft/45 hover:bg-brand-soft/60'
							: 'hover:bg-muted/40',
					)}
				>
					<span
						class="text-muted-foreground w-8 shrink-0 text-center text-sm font-semibold tabular-nums"
					>
						{entry.rank}
					</span>
					<UserAvatar
						name={entry.displayName}
						src={entry.avatarUrl}
						size="sm"
					/>
					<span class="min-w-0 truncate text-sm font-semibold text-foreground">
						{entry.displayName}
					</span>
					{#if entry.userId === currentUserId}
						<Badge variant="default" class="shrink-0">Kamu</Badge>
					{/if}
					<span
						class="ml-auto inline-flex shrink-0 items-center gap-1 text-sm font-semibold tabular-nums text-foreground"
					>
						{#if category === 'streaks'}
							<StreakIcon class="size-4 shrink-0" />
						{:else if category === 'xp'}
							<XpIcon class="size-4 shrink-0" />
						{/if}
						{entry.score}
						<span class="text-muted-foreground text-xs font-medium">
							{unit}
						</span>
					</span>
				</a>
			</li>
		{/each}
	</ul>
</section>
