<script lang="ts">
	import IconAlertTriangle from '@tabler/icons-svelte-runes/icons/alert-triangle';
	import { onMount } from 'svelte';
	import AppSidebar from '#lib/components/layout/AppSidebar.svelte';
	import CommandPalette from '#lib/components/layout/CommandPalette.svelte';
	import MobileBottomNav from '#lib/components/layout/MobileBottomNav.svelte';
	import MoreSheet from '#lib/components/layout/MoreSheet.svelte';
	import TopBar from '#lib/components/layout/TopBar.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Sidebar from '#lib/components/ui/sidebar/index.js';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { getGamificationContext } from '#lib/stores/gamification.svelte.js';
	import { getNotificationsContext } from '#lib/stores/notifications.svelte.js';
	import { getUiContext } from '#lib/stores/ui.svelte.js';
	import { cn } from '#lib/utils/cn.js';
	import { resolveDayTheme } from '#lib/utils/day-theme.js';
	import { page } from '$app/state';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	const auth = getAuthContext();
	const gamification = getGamificationContext();
	const notifications = getNotificationsContext();
	const ui = getUiContext();
	let isHome = $derived(page.url.pathname === '/');
	let isProfile = $derived(page.url.pathname.startsWith('/profile/'));

	async function bootstrap() {
		ui.setDayTheme(resolveDayTheme());
		const user = await auth.load();
		if (user) {
			void gamification.loadUnseen();
			void notifications.refresh();
		}
	}

	onMount(() => {
		void bootstrap();
	});
</script>

<Sidebar.Provider>
	<AppSidebar />
	<Sidebar.Inset
		class="@container bg-background min-h-svh min-w-0 flex-1 overflow-x-clip pt-16 md:pt-0"
	>
		<TopBar />
		{#if auth.error}
			<div class="mx-auto w-full max-w-360 px-4 pt-4 sm:px-6 lg:px-8">
				<Alert.Root
					variant="destructive"
					class="flex flex-wrap items-center justify-between gap-3"
				>
					<div class="flex items-start gap-2.5">
						<IconAlertTriangle stroke={2} />
						<div>
							<Alert.Title>Gagal memuat akun</Alert.Title>
							<Alert.Description>{auth.error}</Alert.Description>
						</div>
					</div>
					<Button variant="outline" size="sm" onclick={() => void bootstrap()}>
						Coba lagi
					</Button>
				</Alert.Root>
			</div>
		{/if}
		<div
			style="view-transition-name: main-content;"
			class={cn(
				'w-full min-w-0 pb-[calc(5.5rem+var(--safe-bottom))] md:pb-16',
				!isHome && !isProfile && 'mx-auto max-w-360 px-4 pt-8 sm:px-6 lg:px-8',
			)}
		>
			{@render children()}
		</div>
	</Sidebar.Inset>
</Sidebar.Provider>

<MobileBottomNav />
<MoreSheet />
<CommandPalette />
