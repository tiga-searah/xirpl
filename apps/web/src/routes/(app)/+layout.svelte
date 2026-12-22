<script lang="ts">
	import IconAlertTriangle from '@tabler/icons-svelte-runes/icons/alert-triangle';
	import { onMount } from 'svelte';
	import AppShellSkeleton from '#lib/components/layout/AppShellSkeleton.svelte';
	import AppSidebar from '#lib/components/layout/AppSidebar.svelte';
	import BottomNav from '#lib/components/layout/BottomNav.svelte';
	import CommandPalette from '#lib/components/layout/CommandPalette.svelte';
	import TopBar from '#lib/components/layout/TopBar.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import * as Sidebar from '#lib/components/ui/sidebar/index.js';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { getGamificationContext } from '#lib/stores/gamification.svelte.js';
	import { getNotificationsContext } from '#lib/stores/notifications.svelte.js';
	import { getUiContext } from '#lib/stores/ui.svelte.js';
	import { resolveDayTheme } from '#lib/utils/day-theme.js';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	const auth = getAuthContext();
	const gamification = getGamificationContext();
	const notifications = getNotificationsContext();
	const ui = getUiContext();

	async function bootstrap(): Promise<void> {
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

{#if auth.user}
	<Sidebar.Provider>
		<AppSidebar user={auth.user} />
		<Sidebar.Inset class="bg-background min-h-svh min-w-0 flex-1">
			<TopBar user={auth.user} />
			<main class="mx-auto w-full max-w-360 px-4 pt-5 pb-24 md:pb-8">
				{@render children()}
			</main>
		</Sidebar.Inset>
	</Sidebar.Provider>

	<BottomNav user={auth.user} />
	<CommandPalette user={auth.user} />
{:else if auth.error}
	<main class="flex min-h-svh items-center justify-center p-4">
		<Card.Root class="w-full max-w-sm text-center">
			<Card.Header class="justify-items-center">
				<div
					class="elevation-1 border-danger-ledge bg-danger-soft text-danger-ink flex size-14 items-center justify-center rounded-2xl [--ledge-color:var(--danger-ledge)]"
				>
					<IconAlertTriangle class="size-7" stroke={2.25} />
				</div>
				<Card.Title class="font-display text-xl font-bold">
					<h1>Gagal memuat akun</h1>
				</Card.Title>
				<Card.Description>{auth.error}</Card.Description>
			</Card.Header>
			<Card.Footer class="gap-2">
				<Button variant="outline" href="/login" class="flex-1">Masuk</Button>
				<Button class="flex-1" onclick={() => void bootstrap()}>
					Coba lagi
				</Button>
			</Card.Footer>
		</Card.Root>
	</main>
{:else}
	<AppShellSkeleton />
{/if}
