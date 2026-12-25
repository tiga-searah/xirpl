<script lang="ts">
	import { getUiContext } from '#lib/stores/ui.svelte.js';
	import { applyDayTheme, resolveDayTheme } from '#lib/utils/day-theme.js';

	const ui = getUiContext();

	$effect(() => {
		const apply = () => {
			const theme = resolveDayTheme();
			applyDayTheme(theme);
			ui.setDayTheme(theme);
		};
		apply();
		const timer = setInterval(apply, 60_000);
		window.addEventListener('day-theme-change', apply);
		window.addEventListener('storage', apply);
		return () => {
			clearInterval(timer);
			window.removeEventListener('day-theme-change', apply);
			window.removeEventListener('storage', apply);
		};
	});
</script>
