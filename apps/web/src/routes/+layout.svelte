<script lang="ts">
	import '@fontsource-variable/dm-sans';
	import '@fontsource-variable/fredoka';
	import './layout.css';
	import { ModeWatcher } from 'mode-watcher';
	import { Toaster } from 'svelte-sonner';
	import DayThemeSync from '#lib/components/shared/DayThemeSync.svelte';
	import GamificationQueue from '#lib/components/shared/GamificationQueue.svelte';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import { AuthState, setAuthContext } from '#lib/stores/auth.svelte.js';
	import {
		GamificationState,
		setGamificationContext,
	} from '#lib/stores/gamification.svelte.js';
	import {
		NotificationsState,
		setNotificationsContext,
	} from '#lib/stores/notifications.svelte.js';
	import { setUiContext, UiState } from '#lib/stores/ui.svelte.js';
	import { resolveDayTheme } from '#lib/utils/day-theme.js';
	import { onNavigate } from '$app/navigation';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	setAuthContext(new AuthState());
	setGamificationContext(new GamificationState());
	setNotificationsContext(new NotificationsState());
	setUiContext(new UiState(resolveDayTheme()));

	onNavigate((navigation) => {
		if (
			!document.startViewTransition ||
			document.documentElement.classList.contains('vt-active') ||
			window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
			navigation.from?.url.pathname === navigation.to?.url.pathname
		) {
			return;
		}
		return new Promise((resolve) => {
			const transition = document.startViewTransition(async () => {
				resolve();
				await navigation.complete;
			});
			transition.ready.catch(() => {});
			transition.finished.catch(() => {});
		});
	});
</script>

<svelte:head>
	<title>XI RPL</title>
	<link rel="icon" href="/favicon.ico">
	<meta
		name="theme-color"
		content="#2563eb"
		media="(prefers-color-scheme: light)"
	>
	<meta
		name="theme-color"
		content="#0f141b"
		media="(prefers-color-scheme: dark)"
	>
	<meta property="og:site_name" content="XI RPL">
	<meta property="og:locale" content="id_ID">
	<meta name="twitter:card" content="summary_large_image">
</svelte:head>

<ModeWatcher />
<DayThemeSync />
<Toaster position="top-right" richColors closeButton />
<GamificationQueue />

<Tooltip.Provider delayDuration={500}> {@render children()} </Tooltip.Provider>
