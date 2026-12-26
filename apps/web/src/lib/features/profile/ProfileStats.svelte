<script lang="ts">
	import IconAward from '@tabler/icons-svelte-runes/icons/award';
	import IconChecklist from '@tabler/icons-svelte-runes/icons/checklist';
	import StreakIcon from '#lib/components/shared/StreakIcon.svelte';
	import XpIcon from '#lib/components/shared/XpIcon.svelte';
	import type { AssignmentSummary, UserProfile } from './types.js';

	const numberFormatter = new Intl.NumberFormat('id-ID');

	let {
		profile,
		assignmentSummary = null,
		unlockedMedalCount = null,
	}: {
		profile: Pick<UserProfile, 'xp' | 'streakCount'>;
		assignmentSummary?: AssignmentSummary | null;
		unlockedMedalCount?: number | null;
	} = $props();

	let xpFormatted = $derived(numberFormatter.format(profile.xp));
	let streakState = $derived<'active' | 'dead'>(
		profile.streakCount > 0 ? 'active' : 'dead',
	);
	let showAssignments = $derived(assignmentSummary !== null);
	let thirdValue = $derived(
		assignmentSummary !== null
			? numberFormatter.format(assignmentSummary.done)
			: unlockedMedalCount !== null
				? numberFormatter.format(unlockedMedalCount)
				: '—',
	);
	let thirdLabel = $derived(showAssignments ? 'Tugas selesai' : 'Lencana');
</script>

<section aria-label="Statistik profil" class="grid grid-cols-3 gap-3 sm:gap-4">
	<div
		class="elevation-1 flex flex-col items-center gap-0.5 rounded-2xl border-border bg-card px-3 py-4 text-center sm:px-5"
	>
		<div class="flex items-center gap-1.5">
			<XpIcon class="size-4" />
			<span
				class="font-display text-lg font-bold tabular-nums text-foreground sm:text-xl"
			>
				{xpFormatted}
			</span>
		</div>
		<span class="text-xs text-muted-foreground">Total XP</span>
	</div>

	<div
		class="elevation-1 flex flex-col items-center gap-0.5 rounded-2xl border-border bg-card px-3 py-4 text-center sm:px-5"
	>
		<div class="flex items-center gap-1.5">
			<StreakIcon state={streakState} class="size-4" />
			<span
				class="font-display text-lg font-bold tabular-nums text-foreground sm:text-xl"
			>
				{profile.streakCount}<span
					class="ml-0.5 text-sm font-medium text-muted-foreground"
					>hr</span
				>
			</span>
		</div>
		<span class="text-xs text-muted-foreground">Streak</span>
	</div>

	<div
		class="elevation-1 flex flex-col items-center gap-0.5 rounded-2xl border-border bg-card px-3 py-4 text-center sm:px-5"
	>
		<div class="flex items-center gap-1.5">
			{#if showAssignments}
				<IconChecklist class="size-4 text-brand-ink" />
			{:else}
				<IconAward class="size-4 text-amber-600 dark:text-amber-300" />
			{/if}
			<span
				class="font-display text-lg font-bold tabular-nums text-foreground sm:text-xl"
			>
				{thirdValue}
			</span>
		</div>
		<span class="text-xs text-muted-foreground">{thirdLabel}</span>
	</div>
</section>
