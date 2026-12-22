import { createContext } from 'svelte';
import { applyDayTheme, type DayTheme } from '#lib/utils/day-theme.js';

export class UiState {
	commandOpen = $state(false);
	moreOpen = $state(false);
	dayTheme = $state<DayTheme>('blue');

	constructor(initialTheme: DayTheme) {
		this.dayTheme = initialTheme;
	}

	setDayTheme(theme: DayTheme): void {
		this.dayTheme = theme;
		applyDayTheme(theme);
	}
}

export const [getUiContext, setUiContext] = createContext<UiState>();
