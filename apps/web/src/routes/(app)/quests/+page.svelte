<script lang="ts">
	import IconAward from '@tabler/icons-svelte-runes/icons/award';
	import IconHistory from '@tabler/icons-svelte-runes/icons/history';
	import IconTarget from '@tabler/icons-svelte-runes/icons/target';
	import IconTrophy from '@tabler/icons-svelte-runes/icons/trophy';
	import PageHero from '#lib/components/shared/PageHero.svelte';
	import Seo from '#lib/components/shared/Seo.svelte';
	import XiRplMascot from '#lib/components/shared/XiRplMascot.svelte';
	import * as Tabs from '#lib/components/ui/tabs/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import AchievementsSection from '#lib/features/quests/AchievementsSection.svelte';
	import BadgesGridSection from '#lib/features/quests/BadgesGridSection.svelte';
	import QuestsListSection from '#lib/features/quests/QuestsListSection.svelte';
	import XpLogsSection from '#lib/features/quests/XpLogsSection.svelte';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';

	type QuestTab = 'quests' | 'achievements' | 'badges' | 'xp-logs';
	const VALID_TABS = new Set<QuestTab>([
		'quests',
		'achievements',
		'badges',
		'xp-logs',
	]);

	const auth = getAuthContext();
	let canViewQuests = $derived(
		auth.user?.role === 'student' || auth.user?.role === 'admin',
	);
	const initialTab = page.url.searchParams.get('tab');
	let activeTab = $state<QuestTab>(
		initialTab && VALID_TABS.has(initialTab as QuestTab)
			? (initialTab as QuestTab)
			: 'quests',
	);

	function handleTabChange(next: string) {
		if (!VALID_TABS.has(next as QuestTab)) return;
		const nextTab = next as QuestTab;
		activeTab = nextTab;
		const url = new URL(page.url);
		const defaultTab: QuestTab = canViewQuests ? 'quests' : 'badges';
		if (nextTab === defaultTab) url.searchParams.delete('tab');
		else url.searchParams.set('tab', nextTab);
		void goto(`${url.pathname}${url.search}`, {
			replace: true,
			shallow: true,
			reset: false,
		});
	}

	$effect(() => {
		if (
			!auth.loading &&
			auth.user &&
			!canViewQuests &&
			activeTab === 'quests'
		) {
			handleTabChange('badges');
		}
	});
</script>

<Seo
	title="Misi & Pencapaian"
	description="Misi harian, pencapaian, lencana, dan hadiah dekorasi XI RPL."
	noindex
/>

<div class="flex flex-col gap-8">
	<PageHero
		pill="Progress"
		title="Misi, Lencana & Pencapaian"
		desc="Misi harian dan mingguan, lencana, pencapaian, dan riwayat XP"
	>
		<XiRplMascot
			pose="proud"
			tool="target"
			size={136}
			class="hidden h-auto w-24 shrink-0 sm:block sm:w-32"
		/>
	</PageHero>

	<Tabs.Root
		value={activeTab}
		onValueChange={handleTabChange}
		class="anim-enter gap-6"
	>
		<div class="no-scrollbar w-full overflow-x-auto">
			<Tabs.List>
				{#if canViewQuests}
					<Tooltip.Root>
						<Tooltip.Trigger>
							{#snippet child({ props })}
								<Tabs.Trigger {...props} value="quests" aria-label="Misi">
									<IconTarget data-icon="inline-start" stroke={2} />
									<span class="hidden sm:inline">Misi</span>
								</Tabs.Trigger>
							{/snippet}
						</Tooltip.Trigger>
						<Tooltip.Content>Misi</Tooltip.Content>
					</Tooltip.Root>
				{/if}
				<Tooltip.Root>
					<Tooltip.Trigger>
						{#snippet child({ props })}
							<Tabs.Trigger
								{...props}
								value="achievements"
								aria-label="Pencapaian"
							>
								<IconTrophy data-icon="inline-start" stroke={2} />
								<span class="hidden sm:inline">Pencapaian</span>
							</Tabs.Trigger>
						{/snippet}
					</Tooltip.Trigger>
					<Tooltip.Content>Pencapaian</Tooltip.Content>
				</Tooltip.Root>
				<Tooltip.Root>
					<Tooltip.Trigger>
						{#snippet child({ props })}
							<Tabs.Trigger {...props} value="badges" aria-label="Lencana">
								<IconAward data-icon="inline-start" stroke={2} />
								<span class="hidden sm:inline">Lencana</span>
							</Tabs.Trigger>
						{/snippet}
					</Tooltip.Trigger>
					<Tooltip.Content>Lencana</Tooltip.Content>
				</Tooltip.Root>
				<Tooltip.Root>
					<Tooltip.Trigger>
						{#snippet child({ props })}
							<Tabs.Trigger {...props} value="xp-logs" aria-label="Log XP">
								<IconHistory data-icon="inline-start" stroke={2} />
								<span class="hidden sm:inline">Log XP</span>
							</Tabs.Trigger>
						{/snippet}
					</Tooltip.Trigger>
					<Tooltip.Content>Log XP</Tooltip.Content>
				</Tooltip.Root>
			</Tabs.List>
		</div>

		<Tabs.Content value="quests">
			<QuestsListSection />
		</Tabs.Content>

		<Tabs.Content value="achievements">
			<AchievementsSection />
		</Tabs.Content>

		<Tabs.Content value="badges">
			<BadgesGridSection />
		</Tabs.Content>

		<Tabs.Content value="xp-logs">
			<XpLogsSection />
		</Tabs.Content>
	</Tabs.Root>
</div>
