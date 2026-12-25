import { createContext } from 'svelte';
import { applyDayTheme, type DayTheme } from '#lib/utils/day-theme.js';

export const [getUiContext, setUiContext] = createContext<UiState>();

export class UiState {
	commandOpen = $state(false);
	moreOpen = $state(false);
	bottomNavHidden = $state(false);
	dayTheme = $state<DayTheme>('blue');

	constructor(initialTheme: DayTheme) {
		this.dayTheme = initialTheme;
	}

	setDayTheme(theme: DayTheme) {
		this.dayTheme = theme;
		applyDayTheme(theme);
	}
}
