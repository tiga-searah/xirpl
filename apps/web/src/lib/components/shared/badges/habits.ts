/**
 * Hand-crafted layered flat-depth inner SVG emblem artwork for habit
 * achievement families (`viewBox="0 0 64 64"`, centered in `x: 16..48, y: 16..48`).
 */
export const HABIT_BADGE_ARTWORK = {
	'penjaga-pagi': {
		render(palette: BadgeEmblemPalette) {
			return [
				`<g fill="${palette.dark}" transform="translate(0 1.2)">`,
				'<path d="M32 16.5 L34.2 22.8 L29.8 22.8 Z" />',
				'<path d="M21.2 20.4 L26.4 24.4 L23.5 27.1 Z" />',
				'<path d="M42.8 20.4 L40.5 27.1 L37.6 24.4 Z" />',
				'<path d="M16.5 29.8 L22.4 29.4 L21.4 33 Z" />',
				'<path d="M47.5 29.8 L42.6 33 L41.6 29.4 Z" />',
				'</g>',
				`<g fill="${palette.accent}">`,
				'<path d="M32 16.5 L34.2 22.8 L29.8 22.8 Z" />',
				'<path d="M21.2 20.4 L26.4 24.4 L23.5 27.1 Z" />',
				'<path d="M42.8 20.4 L40.5 27.1 L37.6 24.4 Z" />',
				`<path d="M16.5 29.8 L22.4 29.4 L21.4 33 Z" fill="${palette.secondary}" />`,
				`<path d="M47.5 29.8 L42.6 33 L41.6 29.4 Z" fill="${palette.secondary}" />`,
				'</g>',
				`<path d="M32 17.8 L33.1 21.8 L32 21.8 Z" fill="${palette.light}" fill-opacity="0.7" />`,
				`<path d="M21.2 38.6 A10.8 10.8 0 0 1 42.8 38.6 Z" fill="${palette.dark}" />`,
				`<path d="M21.2 37.2 A10.8 10.8 0 0 1 42.8 37.2 Z" fill="${palette.primary}" />`,
				`<path d="M24.2 37.2 A7.8 7.8 0 0 1 39.8 37.2 Z" fill="${palette.accent}" />`,
				`<path d="M25.6 34.4 A7.8 7.8 0 0 1 32 29.5 L32 32.8 A5.2 5.2 0 0 0 27.3 35.6 Z" fill="${palette.light}" fill-opacity="0.58" />`,
				`<path d="M27.6 34.1 L30.6 36.8 L36.6 30.8" fill="none" stroke="${palette.dark}" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" />`,
				`<path d="M27.6 32.9 L30.6 35.6 L36.6 29.6" fill="none" stroke="${palette.light}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />`,
				`<rect x="17" y="38.2" width="30" height="3.2" rx="1.6" fill="${palette.dark}" />`,
				`<rect x="17" y="36.8" width="30" height="3" rx="1.5" fill="${palette.light}" />`,
				`<rect x="21" y="42.4" width="22" height="2.4" rx="1.2" fill="${palette.dark}" />`,
				`<rect x="21" y="41.4" width="22" height="2.2" rx="1.1" fill="${palette.secondary}" />`,
				`<rect x="25.5" y="45.8" width="13" height="2.1" rx="1.05" fill="${palette.dark}" />`,
				`<rect x="25.5" y="44.9" width="13" height="1.9" rx="0.95" fill="${palette.accent}" />`,
			].join('');
		},
	},
	unstoppable: {
		render(palette: BadgeEmblemPalette) {
			return [
				`<path d="M21.4 20.6 L22.9 22.8 L21.4 25 L19.9 22.8 Z" fill="${palette.dark}" />`,
				`<path d="M21.4 19.6 L22.9 21.8 L21.4 24 L19.9 21.8 Z" fill="${palette.accent}" />`,
				`<path d="M42.6 20 L44.3 22.6 L42.6 25.2 L40.9 22.6 Z" fill="${palette.dark}" />`,
				`<path d="M42.6 19 L44.3 21.6 L42.6 24.2 L40.9 21.6 Z" fill="${palette.light}" />`,
				`<path d="M32 17.6 C34 22.2 38.6 25.2 41 29.8 C43.8 35.4 42.4 42.8 37.2 46.2 C34.8 47.7 32.8 48 31.8 48 C25.2 48 20.2 43 20.2 36.2 C20.2 31.8 22.4 28 25 25.6 C25.4 28.4 27 30 28.2 30.4 C27.6 26.2 29.2 21.6 32 17.6 Z" fill="${palette.dark}" />`,
				`<path d="M32 16 C34 20.6 38.6 23.6 41 28.2 C43.8 33.8 42.4 41.2 37.2 44.6 C34.8 46.1 32.8 46.6 31.8 46.6 C25.2 46.6 20.2 41.6 20.2 34.8 C20.2 30.4 22.4 26.6 25 24.2 C25.4 27 27 28.6 28.2 29 C27.6 24.8 29.2 20 32 16 Z" fill="${palette.primary}" />`,
				`<path d="M32.4 22.6 C34.4 26.8 37.8 29.4 38.8 33.6 C39.8 38 37.8 42.8 33.6 44.8 C32.6 45.2 31.2 45.2 30.2 44.8 C26.2 43.2 24.2 39 25.2 34.4 C25.8 31.6 27.6 29.6 29.4 28.4 C29.6 30.4 30.4 31.8 31.4 32.2 C31 28.8 31.4 25.4 32.4 22.6 Z" fill="${palette.secondary}" />`,
				`<path d="M30.8 19.6 C29.2 23.4 28.8 27 29.2 30.2 L26.2 28.2 C24.6 30.2 23.2 33 23.4 36.2 C21.8 33 22.4 29 24.8 26.4 C25.4 28.4 26.6 29.4 27.8 29.8 C27.8 26.2 29 22.6 30.8 19.6 Z" fill="${palette.light}" fill-opacity="0.48" />`,
				`<path d="M32.2 31 C34.4 33.8 36 36.4 35.6 39.6 C35.2 42.4 33.4 44.2 31.6 44.2 C29.4 44.2 27.8 42 28.4 39.2 C29 36.2 30.8 33.8 32.2 31 Z" fill="${palette.accent}" />`,
				`<path d="M32 35.6 C33.2 37.4 33.6 39.2 33.2 40.6 C32.8 41.8 31.6 42.2 30.8 41.6 C30 41 30.6 38.2 32 35.6 Z" fill="${palette.light}" fill-opacity="0.92" />`,
			].join('');
		},
	},
	'comeback-kid': {
		render(palette: BadgeEmblemPalette) {
			return [
				`<path d="M32 18 L45 22.6 V33 C45 40.2 39.6 45.2 32 48 C24.4 45.2 19 40.2 19 33 V22.6 Z" fill="${palette.dark}" />`,
				`<path d="M32 16.4 L45 21 V31.4 C45 38.6 39.6 43.6 32 46.4 C24.4 43.6 19 38.6 19 31.4 V21 Z" fill="${palette.primary}" />`,
				`<path d="M32 19.4 L42 23 V31.4 C42 37 37.6 41.2 32 43.6 C26.4 41.2 22 37 22 31.4 V23 Z" fill="${palette.secondary}" />`,
				`<path d="M32 19.4 L22 23 V31.4 C22 37 26.4 41.2 32 43.6 Z" fill="${palette.light}" fill-opacity="0.28" />`,
				`<path d="M22.2 24.4 L32 20.6 L32 23.6 L22.2 30.2 Z" fill="${palette.light}" fill-opacity="0.4" />`,
				`<g transform="translate(0 1.2)" fill="none" stroke="${palette.dark}" stroke-linecap="round">`,
				'<path d="M38.5 34.8 A7.2 7.2 0 1 1 35.8 25.4" stroke-width="2.9" />',
				`<polygon points="35.4,22.4 39.8,27 33.8,27.8" fill="${palette.dark}" stroke="none" />`,
				'</g>',
				`<path d="M38.5 34.8 A7.2 7.2 0 1 1 35.8 25.4" fill="none" stroke="${palette.light}" stroke-width="2.8" stroke-linecap="round" />`,
				`<polygon points="35.4,22.4 39.8,27 33.8,27.8" fill="${palette.light}" />`,
				`<path d="M32 28.6 C33.8 30.6 35.2 32.2 35.2 34.2 C35.2 36 33.8 37.4 32 37.4 C30.2 37.4 28.8 36 28.8 34.2 C28.8 32.2 30.2 30.6 32 28.6 Z" fill="${palette.dark}" />`,
				`<path d="M32 27.6 C33.8 29.6 35.2 31.2 35.2 33.2 C35.2 35 33.8 36.4 32 36.4 C30.2 36.4 28.8 35 28.8 33.2 C28.8 31.2 30.2 29.6 32 27.6 Z" fill="${palette.accent}" />`,
				`<circle cx="32" cy="33.6" r="1.4" fill="${palette.light}" />`,
			].join('');
		},
	},
	'maraton-kebiasaan': {
		render(palette: BadgeEmblemPalette) {
			return [
				`<path d="M24.8 22.8 A11.5 11.5 0 0 1 39.2 22.8" fill="none" stroke="${palette.dark}" stroke-width="2.2" stroke-linecap="round" />`,
				`<path d="M24.8 21.8 A11.5 11.5 0 0 1 39.2 21.8" fill="none" stroke="${palette.secondary}" stroke-width="2" stroke-linecap="round" />`,
				`<path d="M39.2 43.2 A11.5 11.5 0 0 1 24.8 43.2" fill="none" stroke="${palette.dark}" stroke-width="2.2" stroke-linecap="round" />`,
				`<path d="M39.2 42.2 A11.5 11.5 0 0 1 24.8 42.2" fill="none" stroke="${palette.secondary}" stroke-width="2" stroke-linecap="round" />`,
				`<path d="M32 33.8 C28 26.3 18 26.3 18 33.8 C18 41.3 28 41.3 32 33.8 C36 26.3 46 26.3 46 33.8 C46 41.3 36 41.3 32 33.8 Z" fill="none" stroke="${palette.dark}" stroke-width="8" stroke-linejoin="round" />`,
				`<path d="M32 32 C28 24.5 18 24.5 18 32 C18 39.5 28 39.5 32 32 C36 24.5 46 24.5 46 32 C46 39.5 36 39.5 32 32 Z" fill="none" stroke="${palette.primary}" stroke-width="6.4" stroke-linejoin="round" />`,
				`<path d="M32 32 C28 24.5 18 24.5 18 32 C18 39.5 28 39.5 32 32 C36 24.5 46 24.5 46 32 C46 39.5 36 39.5 32 32 Z" fill="none" stroke="${palette.light}" stroke-width="1.6" stroke-dasharray="2.6 2.6" stroke-opacity="0.78" />`,
				`<path d="M29.4 27.6 L34.6 36.4" stroke="${palette.dark}" stroke-width="8.4" stroke-linecap="round" />`,
				`<path d="M29.4 27.6 L34.6 36.4" stroke="${palette.secondary}" stroke-width="5.6" stroke-linecap="round" />`,
				`<path d="M30 28.6 L34 35.4" stroke="${palette.light}" stroke-width="1.5" stroke-dasharray="2.4 2.4" stroke-opacity="0.75" />`,
				`<circle cx="18" cy="33.4" r="3.6" fill="${palette.dark}" />`,
				`<circle cx="18" cy="32" r="3.6" fill="${palette.dark}" />`,
				`<circle cx="18" cy="32" r="2.3" fill="${palette.accent}" />`,
				`<circle cx="17.2" cy="31.2" r="0.8" fill="${palette.light}" />`,
				`<circle cx="46" cy="33.4" r="3.6" fill="${palette.dark}" />`,
				`<circle cx="46" cy="32" r="3.6" fill="${palette.dark}" />`,
				`<circle cx="46" cy="32" r="2.3" fill="${palette.accent}" />`,
				`<circle cx="45.2" cy="31.2" r="0.8" fill="${palette.light}" />`,
				`<circle cx="32" cy="33.5" r="4.1" fill="${palette.dark}" />`,
				`<circle cx="32" cy="32" r="4.1" fill="${palette.dark}" />`,
				`<circle cx="32" cy="32" r="2.7" fill="${palette.light}" />`,
				`<circle cx="32" cy="32" r="1.3" fill="${palette.accent}" />`,
			].join('');
		},
	},
	'hari-sempurna': {
		render(palette: BadgeEmblemPalette) {
			return [
				`<g transform="translate(0 1.8)" fill="${palette.dark}">`,
				'<polygon points="40.4,23.6 36.6,32 40.4,40.4 32,36.6 23.6,40.4 27.4,32 23.6,23.6 32,27.4" />',
				'<polygon points="32,16.5 35.6,28.4 47.5,32 35.6,35.6 32,47.5 28.4,35.6 16.5,32 28.4,28.4" />',
				'</g>',
				`<polygon points="40.4,23.6 36.6,32 40.4,40.4 32,36.6 23.6,40.4 27.4,32 23.6,23.6 32,27.4" fill="${palette.secondary}" />`,
				`<polygon points="32,16.5 35.6,28.4 47.5,32 35.6,35.6 32,47.5 28.4,35.6 16.5,32 28.4,28.4" fill="${palette.primary}" />`,
				`<polygon points="32,16.5 32,32 28.4,28.4" fill="${palette.accent}" />`,
				`<polygon points="47.5,32 32,32 35.6,28.4" fill="${palette.accent}" />`,
				`<polygon points="32,47.5 32,32 35.6,35.6" fill="${palette.accent}" />`,
				`<polygon points="16.5,32 32,32 28.4,35.6" fill="${palette.accent}" />`,
				`<polygon points="32,21.4 34.4,29.6 42.6,32 34.4,34.4 32,42.6 29.6,34.4 21.4,32 29.6,29.6" fill="${palette.light}" fill-opacity="0.35" />`,
				`<polygon points="32,27.8 36.8,32.6 32,37.4 27.2,32.6" fill="${palette.dark}" />`,
				`<polygon points="32,26.6 36.8,31.4 32,36.2 27.2,31.4" fill="${palette.light}" />`,
				`<polygon points="32,31.4 36.8,31.4 32,36.2" fill="${palette.accent}" fill-opacity="0.65" />`,
				`<path d="M43.4 18.6 L44.2 20.6 L46.2 21.4 L44.2 22.2 L43.4 24.2 L42.6 22.2 L40.6 21.4 L42.6 20.6 Z" fill="${palette.dark}" />`,
				`<path d="M43.4 17.6 L44.2 19.6 L46.2 20.4 L44.2 21.2 L43.4 23.2 L42.6 21.2 L40.6 20.4 L42.6 19.6 Z" fill="${palette.light}" />`,
				`<path d="M20.6 41.2 L21.3 42.9 L23 43.6 L21.3 44.3 L20.6 46 L19.9 44.3 L18.2 43.6 L19.9 42.9 Z" fill="${palette.dark}" />`,
				`<path d="M20.6 40.3 L21.3 42 L23 42.7 L21.3 43.4 L20.6 45.1 L19.9 43.4 L18.2 42.7 L19.9 42 Z" fill="${palette.light}" />`,
				`<path d="M21 19.4 L22.4 21.2 L21 23 L19.6 21.2 Z" fill="${palette.accent}" />`,
			].join('');
		},
	},
} as const;

export interface BadgeEmblemPalette {
	primary: string;
	secondary: string;
	light: string;
	dark: string;
	accent: string;
}
