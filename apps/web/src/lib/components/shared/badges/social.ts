/**
 * Hand-crafted layered flat-depth SVG inner emblem artwork (`viewBox="0 0 64 64"`,
 * centered inside `x: 16..48, y: 16..48`) for social, treasury, mission, identity,
 * and fallback achievement families.
 */
export const SOCIAL_BADGE_ARTWORK = {
	proaktif: {
		render(palette: BadgeEmblemPalette) {
			return [
				`<circle cx="30" cy="35.6" r="13.2" fill="${palette.dark}" />`,
				`<circle cx="30" cy="33.6" r="13.2" fill="${palette.primary}" />`,
				`<path d="M19.8 25.4 A13.2 13.2 0 0 1 38.6 23.6 L33.2 28.6 A8 8 0 0 0 22.8 31.2 Z" fill="${palette.light}" fill-opacity="0.34" />`,
				`<circle cx="30" cy="34.2" r="9.8" fill="${palette.dark}" fill-opacity="0.32" />`,
				`<circle cx="30" cy="33.6" r="9.6" fill="${palette.light}" />`,
				`<circle cx="30" cy="34.4" r="6.5" fill="${palette.dark}" />`,
				`<circle cx="30" cy="33.6" r="6.5" fill="${palette.secondary}" />`,
				`<circle cx="30" cy="34.4" r="3.4" fill="${palette.dark}" />`,
				`<circle cx="30" cy="33.6" r="3.3" fill="${palette.accent}" />`,
				`<circle cx="28.9" cy="32.4" r="1.15" fill="${palette.light}" fill-opacity="0.9" />`,
				`<polygon points="40.6,24.4 42.6,18.2 45.8,21.4 43.4,24.8" fill="${palette.dark}" />`,
				`<polygon points="42.1,25.9 48,23.8 44.8,20.6 41.4,22.8" fill="${palette.dark}" />`,
				`<line x1="30.8" y1="34.5" x2="45.2" y2="20.1" stroke="${palette.dark}" stroke-width="3.6" stroke-linecap="round" />`,
				`<polygon points="40.4,22.8 42.6,16.6 45.6,19.6 43.2,23.2" fill="${palette.accent}" />`,
				`<polygon points="42.4,17.4 44.6,19.6 42.8,21.2 41.2,19.6" fill="${palette.light}" fill-opacity="0.5" />`,
				`<polygon points="41.8,24.2 47.8,22.2 44.8,19.2 41.2,21.6" fill="${palette.secondary}" />`,
				`<line x1="31.2" y1="32.4" x2="44.8" y2="18.8" stroke="${palette.dark}" stroke-width="3.2" stroke-linecap="round" />`,
				`<line x1="31.4" y1="32.2" x2="44.4" y2="19.2" stroke="${palette.light}" stroke-width="1.5" stroke-linecap="round" />`,
				`<polygon points="29.6,34 33.4,32.7 31.3,30.6" fill="${palette.dark}" />`,
			].join('');
		},
	},
	'warga-taat-kas': {
		render(palette: BadgeEmblemPalette) {
			return [
				`<ellipse cx="27.5" cy="45.4" rx="10.2" ry="2.8" fill="${palette.dark}" />`,
				`<path d="M18.2 38.6 V42.6 A9.3 3.4 0 0 0 36.8 42.6 V38.6 Z" fill="${palette.dark}" />`,
				`<path d="M19 37.8 V41.2 A8.5 3.1 0 0 0 36 41.2 V37.8 Z" fill="${palette.secondary}" />`,
				`<ellipse cx="27.5" cy="37.8" rx="8.5" ry="3.1" fill="${palette.primary}" />`,
				`<path d="M18.2 32.8 V36.8 A9.3 3.4 0 0 0 36.8 36.8 V32.8 Z" fill="${palette.dark}" />`,
				`<path d="M19 32 V35.4 A8.5 3.1 0 0 0 36 35.4 V32 Z" fill="${palette.secondary}" />`,
				`<ellipse cx="27.5" cy="32" rx="8.5" ry="3.1" fill="${palette.primary}" />`,
				`<path d="M18.2 26.8 V30.8 A9.3 3.4 0 0 0 36.8 30.8 V26.8 Z" fill="${palette.dark}" />`,
				`<path d="M19 26 V29.4 A8.5 3.1 0 0 0 36 29.4 V26 Z" fill="${palette.secondary}" />`,
				`<ellipse cx="27.5" cy="26" rx="8.5" ry="3.2" fill="${palette.light}" />`,
				`<ellipse cx="27.5" cy="26" rx="5.8" ry="2" fill="${palette.primary}" />`,
				`<path d="M22.2 25.4 A6.8 2.4 0 0 1 30.5 23.8 L28.4 26.6 L22.2 26.2 Z" fill="${palette.light}" fill-opacity="0.72" />`,
				`<path d="M21 26.8 V29.5" stroke="${palette.light}" stroke-width="1.3" stroke-linecap="round" opacity="0.65" />`,
				`<path d="M21 32.8 V35.2" stroke="${palette.light}" stroke-width="1.3" stroke-linecap="round" opacity="0.55" />`,
				`<path d="M21 38.6 V40.8" stroke="${palette.light}" stroke-width="1.3" stroke-linecap="round" opacity="0.45" />`,
				`<path d="M39.2 30 L46.6 32.6 V38.2 C46.6 42.9 43.4 46 39.2 47.6 C35 46 31.8 42.9 31.8 38.2 V32.6 Z" fill="${palette.dark}" />`,
				`<path d="M39.2 28 L46.6 30.6 V36.2 C46.6 40.9 43.4 44 39.2 45.6 C35 44 31.8 40.9 31.8 36.2 V30.6 Z" fill="${palette.accent}" />`,
				`<path d="M39.2 30.1 L44.5 31.9 V36 C44.5 39.5 42.2 41.9 39.2 43.2 C36.2 41.9 33.9 39.5 33.9 36 V31.9 Z" fill="${palette.light}" fill-opacity="0.22" />`,
				`<path d="M33.9 31.9 L39.2 30.1 L41.2 30.8 L33.9 37.8 Z" fill="${palette.light}" fill-opacity="0.42" />`,
				`<path d="M35.7 37.7 L38.3 40.3 L42.9 35.4" fill="none" stroke="${palette.dark}" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round" />`,
				`<path d="M35.7 36.5 L38.3 39.1 L42.9 34.2" fill="none" stroke="${palette.light}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />`,
				`<path d="M21 17.6 L22.1 20 L24.5 21.1 L22.1 22.2 L21 24.6 L19.9 22.2 L17.5 21.1 L19.9 20 Z" fill="${palette.dark}" />`,
				`<path d="M21 16.4 L22.1 18.8 L24.5 19.9 L22.1 21 L21 23.4 L19.9 21 L17.5 19.9 L19.9 18.8 Z" fill="${palette.light}" />`,
				`<path d="M39 18.6 L39.8 20.4 L41.6 21.2 L39.8 22 L39 23.8 L38.2 22 L36.4 21.2 L38.2 20.4 Z" fill="${palette.light}" />`,
			].join('');
		},
	},
	'pemburu-misi': {
		render(palette: BadgeEmblemPalette) {
			return [
				`<path d="M23.5 27 C16.9 27 16.8 35.4 24.4 36" fill="none" stroke="${palette.dark}" stroke-width="4.4" stroke-linecap="round" />`,
				`<path d="M23.5 25.4 C17.1 25.4 17 33.4 24.4 34" fill="none" stroke="${palette.secondary}" stroke-width="2.4" stroke-linecap="round" />`,
				`<path d="M40.5 27 C47.1 27 47.2 35.4 39.6 36" fill="none" stroke="${palette.dark}" stroke-width="4.4" stroke-linecap="round" />`,
				`<path d="M40.5 25.4 C46.9 25.4 47 33.4 39.6 34" fill="none" stroke="${palette.secondary}" stroke-width="2.4" stroke-linecap="round" />`,
				`<rect x="23.4" y="44" width="17.2" height="3.6" rx="1.6" fill="${palette.dark}" />`,
				`<path d="M25.6 44 L27.6 40.4 H36.4 L38.4 44 Z" fill="${palette.secondary}" />`,
				`<path d="M27.6 40.4 H36.4 L36.9 41.4 H27.1 Z" fill="${palette.light}" fill-opacity="0.45" />`,
				`<path d="M29.2 36.2 H34.8 L34.2 40.6 H29.8 Z" fill="${palette.primary}" />`,
				`<path d="M29.6 36.2 H31.6 L31.2 40.6 H29.8 Z" fill="${palette.light}" fill-opacity="0.35" />`,
				`<path d="M21.8 24.4 H42.2 V29.6 C42.2 35.4 37.6 39.4 32 39.4 C26.4 39.4 21.8 35.4 21.8 29.6 Z" fill="${palette.dark}" />`,
				`<path d="M22.2 22.8 H41.8 V28.4 C41.8 33.9 37.4 37.6 32 37.6 C26.6 37.6 22.2 33.9 22.2 28.4 Z" fill="${palette.primary}" />`,
				`<path d="M22.2 29.6 C23.2 34.4 27.1 37.6 32 37.6 C36.9 37.6 40.8 34.4 41.8 29.6 V31.2 C40.8 35.2 36.9 37.6 32 37.6 C27.1 37.6 23.2 35.2 22.2 31.2 Z" fill="${palette.secondary}" />`,
				`<path d="M23.8 24.6 H28.8 L25.2 34.4 C24.2 32.8 23.8 30.8 23.8 28.6 Z" fill="${palette.light}" fill-opacity="0.52" />`,
				`<rect x="20.8" y="21.6" width="22.4" height="3.2" rx="1.6" fill="${palette.dark}" />`,
				`<rect x="21" y="20.8" width="22" height="2.8" rx="1.4" fill="${palette.light}" />`,
				`<polygon points="32,26.6 33.4,29.5 36.6,29.9 34.2,32.2 34.8,35.3 32,33.8 29.2,35.3 29.8,32.2 27.4,29.9 30.6,29.5" fill="${palette.dark}" />`,
				`<polygon points="32,25.4 33.4,28.3 36.6,28.7 34.2,31 34.8,34.1 32,32.6 29.2,34.1 29.8,31 27.4,28.7 30.6,28.3" fill="${palette.accent}" />`,
				`<polygon points="32,25.4 32,29.8 27.4,28.7 30.6,28.3" fill="${palette.light}" fill-opacity="0.6" />`,
				`<path d="M25.8 21.4 L24.6 17.6 L28.7 19.6 L32 16.2 L35.3 19.6 L39.4 17.6 L38.2 21.4 Z" fill="${palette.dark}" />`,
				`<path d="M26 20.4 L24.8 16.8 L28.8 18.8 L32 15.6 L35.2 18.8 L39.2 16.8 L38 20.4 Z" fill="${palette.accent}" />`,
				`<circle cx="32" cy="15.8" r="1.15" fill="${palette.light}" />`,
				`<circle cx="24.9" cy="17" r="0.95" fill="${palette.light}" />`,
				`<circle cx="39.1" cy="17" r="0.95" fill="${palette.light}" />`,
			].join('');
		},
	},
	'rasa-punya-identitas': {
		render(palette: BadgeEmblemPalette) {
			return [
				`<rect x="18" y="20.8" width="25" height="26.4" rx="5.2" fill="${palette.dark}" />`,
				`<rect x="18" y="18.6" width="25" height="26.4" rx="5.2" fill="${palette.primary}" />`,
				`<path d="M18 23.8 A5.2 5.2 0 0 1 23.2 18.6 H33.5 L18 33.4 Z" fill="${palette.light}" fill-opacity="0.32" />`,
				`<rect x="21" y="21.6" width="19" height="20.4" rx="3" fill="${palette.dark}" />`,
				`<rect x="21" y="22.4" width="19" height="19.6" rx="2.8" fill="${palette.light}" />`,
				`<rect x="21" y="22.4" width="19" height="19.6" rx="2.8" fill="${palette.secondary}" fill-opacity="0.16" />`,
				`<path d="M22.8 42 C22.8 37.3 26.2 34.8 30.5 34.8 C34.8 34.8 38.2 37.3 38.2 42 Z" fill="${palette.dark}" />`,
				`<path d="M22.8 42 C22.8 36.8 26.2 34.3 30.5 34.3 C34.8 34.3 38.2 36.8 38.2 42 Z" fill="${palette.primary}" />`,
				`<path d="M27.6 34.9 L30.5 37.8 L33.4 34.9" fill="none" stroke="${palette.light}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />`,
				`<circle cx="30.5" cy="29.9" r="5" fill="${palette.dark}" />`,
				`<circle cx="30.5" cy="28.7" r="4.9" fill="${palette.primary}" />`,
				`<path d="M27.4 27.2 A3.6 3.6 0 0 1 31.4 25.1" fill="none" stroke="${palette.light}" stroke-width="1.5" stroke-linecap="round" opacity="0.82" />`,
				`<path d="M21 25.2 A2.8 2.8 0 0 1 23.8 22.4 H30.2 L21 31.2 Z" fill="${palette.light}" fill-opacity="0.48" />`,
				`<path d="M42.8 17.2 L44.3 20.9 L48 22.4 L44.3 23.9 L42.8 27.6 L41.3 23.9 L37.6 22.4 L41.3 20.9 Z" fill="${palette.dark}" />`,
				`<path d="M42.8 15.8 L44.3 19.5 L48 21 L44.3 22.5 L42.8 26.2 L41.3 22.5 L37.6 21 L41.3 19.5 Z" fill="${palette.accent}" />`,
				`<polygon points="42.8,19.1 44.7,21 42.8,22.9 40.9,21" fill="${palette.light}" />`,
				`<path d="M18 39 L18.8 40.8 L20.6 41.6 L18.8 42.4 L18 44.2 L17.2 42.4 L15.4 41.6 L17.2 40.8 Z" fill="${palette.dark}" />`,
				`<path d="M18 38 L18.8 39.8 L20.6 40.6 L18.8 41.4 L18 43.2 L17.2 41.4 L15.4 40.6 L17.2 39.8 Z" fill="${palette.light}" />`,
			].join('');
		},
	},
	default: {
		render(palette: BadgeEmblemPalette) {
			return [
				`<path d="M26 35.6 L22.2 47.4 L27.2 45.2 L30.6 48.2 L32.2 36.6 Z" fill="${palette.dark}" />`,
				`<path d="M38 35.6 L41.8 47.4 L36.8 45.2 L33.4 48.2 L31.8 36.6 Z" fill="${palette.dark}" />`,
				`<path d="M26.2 34.2 L22.6 45.8 L27.4 43.6 L30.8 46.8 L32.2 35.2 Z" fill="${palette.secondary}" />`,
				`<path d="M37.8 34.2 L41.4 45.8 L36.6 43.6 L33.2 46.8 L31.8 35.2 Z" fill="${palette.accent}" />`,
				`<path d="M32 18.8 L34.5 21.4 L38 20.5 L38.9 24 L42.4 24.8 L41.5 28.3 L44 30.8 L41.5 33.3 L42.4 36.8 L38.9 37.6 L38 41.1 L34.5 40.2 L32 42.8 L29.5 40.2 L26 41.1 L25.1 37.6 L21.6 36.8 L22.5 33.3 L20 30.8 L22.5 28.3 L21.6 24.8 L25.1 24 L26 20.5 L29.5 21.4 Z" fill="${palette.dark}" />`,
				`<path d="M32 16.6 L34.5 19.2 L38 18.3 L38.9 21.8 L42.4 22.6 L41.5 26.1 L44 28.6 L41.5 31.1 L42.4 34.6 L38.9 35.4 L38 38.9 L34.5 38 L32 40.6 L29.5 38 L26 38.9 L25.1 35.4 L21.6 34.6 L22.5 31.1 L20 28.6 L22.5 26.1 L21.6 22.6 L25.1 21.8 L26 18.3 L29.5 19.2 Z" fill="${palette.primary}" />`,
				`<circle cx="32" cy="29.4" r="8.8" fill="${palette.dark}" />`,
				`<circle cx="32" cy="28.6" r="8.8" fill="${palette.secondary}" />`,
				`<circle cx="32" cy="28.6" r="7.3" fill="${palette.light}" />`,
				`<path d="M25.6 26.8 A7.3 7.3 0 0 1 35.6 22.2 L26.2 31.8 A7.3 7.3 0 0 1 25.6 26.8 Z" fill="${palette.light}" fill-opacity="0.72" />`,
				`<polygon points="32,23.8 33.6,27.2 37.3,27.7 34.6,30.3 35.3,34 32,32.2 28.7,34 29.4,30.3 26.7,27.7 30.4,27.2" fill="${palette.dark}" />`,
				`<polygon points="32,22.6 33.6,26 37.3,26.5 34.6,29.1 35.3,32.8 32,31 28.7,32.8 29.4,29.1 26.7,26.5 30.4,26" fill="${palette.accent}" />`,
				`<polygon points="32,22.6 32,27.9 26.7,26.5 30.4,26" fill="${palette.light}" fill-opacity="0.6" />`,
			].join('');
		},
	},
} as const;

interface BadgeEmblemPalette {
	primary: string;
	secondary: string;
	light: string;
	dark: string;
	accent: string;
}
