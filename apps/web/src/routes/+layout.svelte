<script lang="ts">
	import '@fontsource-variable/dm-sans';
	import '@fontsource-variable/fredoka';
	import './layout.css';
	import { ModeWatcher } from 'mode-watcher';
	import { Toaster } from 'svelte-sonner';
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
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	setAuthContext(new AuthState());
	setGamificationContext(new GamificationState());
	setNotificationsContext(new NotificationsState());
	setUiContext(new UiState(resolveDayTheme()));
</script>

<svelte:head>
	<title>XI RPL</title>
	<link rel="icon" href="/favicon.ico">
</svelte:head>

<ModeWatcher />
<Toaster position="top-right" richColors closeButton />
<GamificationQueue />

<Tooltip.Provider delayDuration={500}> {@render children()} </Tooltip.Provider>
