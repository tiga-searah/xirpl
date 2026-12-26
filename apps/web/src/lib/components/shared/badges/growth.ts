/**
 * Hand-crafted layered SVG emblem artwork for the growth achievement badge families.
 * Each renderer returns inner SVG markup centered for a `viewBox="0 0 64 64"` canvas.
 */
export const GROWTH_BADGE_ARTWORK = {
	'ahli-ibadah': {
		render(palette: BadgeEmblemPalette) {
			return [
				`<path d="M35.5 21.2A10.2 10.2 0 1 0 35.5 37.2A7.5 7.5 0 1 1 35.5 21.2Z" fill="${palette.dark}"/>`,
				`<path d="M35.5 19.2A10.2 10.2 0 1 0 35.5 35.2A7.5 7.5 0 1 1 35.5 19.2Z" fill="${palette.light}"/>`,
				`<path d="M26.2 21.2A8.8 8.8 0 0 0 21.2 31.2A9.2 9.2 0 0 1 26.2 21.2Z" fill="${palette.accent}" fill-opacity="0.45"/>`,
				`<path d="M39.5 18.8L41.1 22.1L44.4 23.7L41.1 25.3L39.5 28.6L37.9 25.3L34.6 23.7L37.9 22.1Z" fill="${palette.dark}"/>`,
				`<path d="M39.5 17.2L41.1 20.5L44.4 22.1L41.1 23.7L39.5 27L37.9 23.7L34.6 22.1L37.9 20.5Z" fill="${palette.accent}"/>`,
				`<path d="M39.5 19.6L40.3 21.3L42 22.1L40.3 22.9L39.5 24.6L38.7 22.9L37 22.1L38.7 21.3Z" fill="${palette.light}"/>`,
				`<circle cx="43.8" cy="29.8" r="1.4" fill="${palette.dark}"/>`,
				`<circle cx="43.8" cy="28.7" r="1.4" fill="${palette.light}"/>`,
				`<rect x="19" y="43.6" width="26" height="3.2" rx="1.6" fill="${palette.dark}"/>`,
				`<path d="M23 44.2V41.1C23 36.6 27 34.1 32 32.1C37 34.1 41 36.6 41 41.1V44.2Z" fill="${palette.dark}"/>`,
				`<path d="M23 42.6V39.5C23 35 27 32.5 32 30.5C37 32.5 41 35 41 39.5V42.6Z" fill="${palette.primary}"/>`,
				`<path d="M32 30.5C27 32.5 23 35 23 39.5V42.6H32Z" fill="${palette.light}" fill-opacity="0.28"/>`,
				`<path d="M32 30.5C37 32.5 41 35 41 39.5V42.6H32Z" fill="${palette.dark}" fill-opacity="0.18"/>`,
				`<path d="M29 42.6V39.2C29 37.5 30.3 36.2 32 35.4C33.7 36.2 35 37.5 35 39.2V42.6Z" fill="${palette.dark}"/>`,
				`<path d="M30.2 42.6V39.5C30.2 38.4 31 37.5 32 37C33 37.5 33.8 38.4 33.8 39.5V42.6Z" fill="${palette.accent}" fill-opacity="0.85"/>`,
				`<line x1="32" y1="27.4" x2="32" y2="30.8" stroke="${palette.dark}" stroke-width="2.4" stroke-linecap="round"/>`,
				`<line x1="32" y1="26.6" x2="32" y2="30" stroke="${palette.accent}" stroke-width="2" stroke-linecap="round"/>`,
				`<circle cx="32" cy="26.6" r="1.9" fill="${palette.light}"/>`,
				`<rect x="19" y="42" width="26" height="3.2" rx="1.6" fill="${palette.light}"/>`,
				`<rect x="19" y="42" width="26" height="1.2" rx="0.6" fill="${palette.accent}" fill-opacity="0.6"/>`,
			].join('');
		},
	},
	'extra-mile': {
		render(palette: BadgeEmblemPalette) {
			return [
				`<line x1="32" y1="17.8" x2="32" y2="20.4" stroke="${palette.dark}" stroke-width="2.6" stroke-linecap="round"/>`,
				`<line x1="22.8" y1="20.4" x2="24.6" y2="22.4" stroke="${palette.dark}" stroke-width="2.4" stroke-linecap="round"/>`,
				`<line x1="41.2" y1="20.4" x2="39.4" y2="22.4" stroke="${palette.dark}" stroke-width="2.4" stroke-linecap="round"/>`,
				`<line x1="18.2" y1="27.1" x2="20.8" y2="27.9" stroke="${palette.dark}" stroke-width="2.2" stroke-linecap="round"/>`,
				`<line x1="45.8" y1="27.1" x2="43.2" y2="27.9" stroke="${palette.dark}" stroke-width="2.2" stroke-linecap="round"/>`,
				`<line x1="32" y1="16.6" x2="32" y2="19.2" stroke="${palette.accent}" stroke-width="2.6" stroke-linecap="round"/>`,
				`<line x1="22.8" y1="19.2" x2="24.6" y2="21.2" stroke="${palette.accent}" stroke-width="2.4" stroke-linecap="round"/>`,
				`<line x1="41.2" y1="19.2" x2="39.4" y2="21.2" stroke="${palette.accent}" stroke-width="2.4" stroke-linecap="round"/>`,
				`<line x1="18.2" y1="25.9" x2="20.8" y2="26.7" stroke="${palette.light}" stroke-width="2.2" stroke-linecap="round"/>`,
				`<line x1="45.8" y1="25.9" x2="43.2" y2="26.7" stroke="${palette.light}" stroke-width="2.2" stroke-linecap="round"/>`,
				`<circle cx="32" cy="31.8" r="7.4" fill="${palette.dark}"/>`,
				`<circle cx="32" cy="30.2" r="7.4" fill="${palette.accent}"/>`,
				`<path d="M26.5 28.4A6.2 6.2 0 0 1 35.8 25.4L28.5 31.4A6.1 6.1 0 0 1 26.5 28.4Z" fill="${palette.light}" fill-opacity="0.72"/>`,
				`<polygon points="31,45.2 40.6,29.8 47.4,45.2" fill="${palette.dark}"/>`,
				`<polygon points="31,43.4 40.6,28 47.4,43.4" fill="${palette.secondary}"/>`,
				`<polygon points="40.6,28 47.4,43.4 40.8,43.4" fill="${palette.dark}" fill-opacity="0.28"/>`,
				`<polygon points="16.6,45.2 29.2,24.6 41.8,45.2" fill="${palette.dark}"/>`,
				`<polygon points="16.6,43.4 29.2,22.8 41.8,43.4" fill="${palette.primary}"/>`,
				`<polygon points="29.2,22.8 41.8,43.4 31.8,43.4" fill="${palette.dark}" fill-opacity="0.26"/>`,
				`<polygon points="29.2,22.8 34.4,31.3 31.4,30.2 29.2,33.1 27,30.2 24,31.3" fill="${palette.light}"/>`,
				`<polygon points="29.2,22.8 27,30.2 24,31.3" fill="${palette.light}" fill-opacity="0.9"/>`,
				`<polygon points="29.2,22.8 34.4,31.3 31.4,30.2 29.2,33.1" fill="${palette.secondary}" fill-opacity="0.45"/>`,
				`<line x1="29.2" y1="23.4" x2="29.2" y2="17" stroke="${palette.dark}" stroke-width="2.6" stroke-linecap="round"/>`,
				`<polygon points="29.2,17.8 38.4,20.8 29.2,23.8" fill="${palette.dark}"/>`,
				`<polygon points="29.2,16.4 38.4,19.4 29.2,22.4" fill="${palette.accent}"/>`,
				`<polygon points="29.2,16.4 35.6,18.5 29.2,19.4" fill="${palette.light}" fill-opacity="0.82"/>`,
				`<rect x="16.4" y="43.8" width="31.2" height="3" rx="1.5" fill="${palette.dark}"/>`,
				`<rect x="16.4" y="42.2" width="31.2" height="3" rx="1.5" fill="${palette.light}"/>`,
			].join('');
		},
	},
	'atlet-rpl': {
		render(palette: BadgeEmblemPalette) {
			return [
				`<path d="M29.4 31.2C24.4 24.4 20.2 22.2 16 22.4C17.8 26.8 20.8 29.6 26.2 31.4Z" fill="${palette.dark}"/>`,
				`<path d="M28.6 34.8C23.6 30.8 19.6 29.6 16.6 30.2C18.6 33.8 21.8 35.8 26.6 36.4Z" fill="${palette.dark}"/>`,
				`<path d="M28 38.2C24.2 36.4 20.8 36.2 18.6 37.2C20.4 39.8 23 41 26.8 40.8Z" fill="${palette.dark}"/>`,
				`<path d="M34.6 31.2C39.6 24.4 43.8 22.2 48 22.4C46.2 26.8 43.2 29.6 37.8 31.4Z" fill="${palette.dark}"/>`,
				`<path d="M35.4 34.8C40.4 30.8 44.4 29.6 47.4 30.2C45.4 33.8 42.2 35.8 37.4 36.4Z" fill="${palette.dark}"/>`,
				`<path d="M36 38.2C39.8 36.4 43.2 36.2 45.4 37.2C43.6 39.8 41 41 37.2 40.8Z" fill="${palette.dark}"/>`,
				`<path d="M29.4 29.4C24.4 22.6 20.2 20.4 16 20.6C17.8 25 20.8 27.8 26.2 29.6Z" fill="${palette.secondary}"/>`,
				`<path d="M28.6 33C23.6 29 19.6 27.8 16.6 28.4C18.6 32 21.8 34 26.6 34.6Z" fill="${palette.primary}"/>`,
				`<path d="M28 36.4C24.2 34.6 20.8 34.4 18.6 35.4C20.4 38 23 39.2 26.8 39Z" fill="${palette.light}"/>`,
				`<path d="M34.6 29.4C39.6 22.6 43.8 20.4 48 20.6C46.2 25 43.2 27.8 37.8 29.6Z" fill="${palette.secondary}"/>`,
				`<path d="M35.4 33C40.4 29 44.4 27.8 47.4 28.4C45.4 32 42.2 34 37.4 34.6Z" fill="${palette.primary}"/>`,
				`<path d="M36 36.4C39.8 34.6 43.2 34.4 45.4 35.4C43.6 38 41 39.2 37.2 39Z" fill="${palette.light}"/>`,
				`<path d="M26.2 26.8C22.6 23.6 19.8 22.4 17.6 22.2C19.6 24.4 22.4 26.4 26.2 28.1Z" fill="${palette.light}" fill-opacity="0.55"/>`,
				`<path d="M37.8 26.8C41.4 23.6 44.2 22.4 46.4 22.2C44.4 24.4 41.6 26.4 37.8 28.1Z" fill="${palette.light}" fill-opacity="0.55"/>`,
				`<polygon points="35.6,18.2 24,34 31.2,34 27.8,47.8 40.4,30.2 33.4,30.2" fill="${palette.dark}"/>`,
				`<polygon points="35.6,16.2 24,32 31.2,32 27.8,45.8 40.4,28.2 33.4,28.2" fill="${palette.accent}"/>`,
				`<polygon points="35.6,16.2 24,32 31.2,32 30.2,36.8 32.8,29.8 33.4,28.2" fill="${palette.light}" fill-opacity="0.72"/>`,
				`<polygon points="33.8,21.6 27.4,30.6 31.6,30.6" fill="${palette.light}" fill-opacity="0.9"/>`,
			].join('');
		},
	},
	'kutu-buku': {
		render(palette: BadgeEmblemPalette) {
			return [
				`<path d="M21.8 21.4L16.8 26L21.8 30.6" fill="none" stroke="${palette.dark}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`,
				`<path d="M42.2 21.4L47.2 26L42.2 30.6" fill="none" stroke="${palette.dark}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`,
				`<line x1="34.2" y1="18.8" x2="29.8" y2="27.8" stroke="${palette.dark}" stroke-width="3" stroke-linecap="round"/>`,
				`<path d="M21.8 19.6L16.8 24.2L21.8 28.8" fill="none" stroke="${palette.accent}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`,
				`<path d="M42.2 19.6L47.2 24.2L42.2 28.8" fill="none" stroke="${palette.accent}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>`,
				`<line x1="34.2" y1="17" x2="29.8" y2="26" stroke="${palette.light}" stroke-width="3" stroke-linecap="round"/>`,
				`<path d="M18 31.4C22.8 29.4 28 29.8 32 32.6C36 29.8 41.2 29.4 46 31.4V44.8C41.2 43 36 43.4 32 46C28 43.4 22.8 43 18 44.8Z" fill="${palette.dark}"/>`,
				`<path d="M18 29.8C22.8 27.8 28 28.2 32 31C36 28.2 41.2 27.8 46 29.8V43.2C41.2 41.4 36 41.8 32 44.4C28 41.8 22.8 41.4 18 43.2Z" fill="${palette.primary}"/>`,
				`<path d="M32 31.2C28.2 28.2 23.4 27.6 19.6 29.2V41.4C23.4 39.8 28.2 40.4 32 43.2Z" fill="${palette.light}"/>`,
				`<path d="M32 31.2C35.8 28.2 40.6 27.6 44.4 29.2V41.4C40.6 39.8 35.8 40.4 32 43.2Z" fill="${palette.secondary}"/>`,
				`<path d="M32 31.2C34 29.6 36.2 28.8 38.4 28.6L32 39.6Z" fill="${palette.light}" fill-opacity="0.4"/>`,
				`<line x1="22.4" y1="33.4" x2="29" y2="34.2" stroke="${palette.dark}" stroke-opacity="0.28" stroke-width="2" stroke-linecap="round"/>`,
				`<line x1="22.4" y1="37" x2="28.6" y2="37.8" stroke="${palette.dark}" stroke-opacity="0.28" stroke-width="2" stroke-linecap="round"/>`,
				`<line x1="35" y1="34.2" x2="41.6" y2="33.4" stroke="${palette.light}" stroke-opacity="0.72" stroke-width="2" stroke-linecap="round"/>`,
				`<line x1="35.4" y1="37.8" x2="41.6" y2="37" stroke="${palette.light}" stroke-opacity="0.72" stroke-width="2" stroke-linecap="round"/>`,
				`<line x1="32" y1="31.2" x2="32" y2="43.2" stroke="${palette.dark}" stroke-opacity="0.45" stroke-width="1.4"/>`,
				`<polygon points="30.2,42.2 33.8,42.2 33.8,47.8 32,46.4 30.2,47.8" fill="${palette.dark}"/>`,
				`<polygon points="30.2,41 33.8,41 33.8,46.8 32,45.2 30.2,46.8" fill="${palette.accent}"/>`,
			].join('');
		},
	},
	'penakluk-tugas': {
		render(palette: BadgeEmblemPalette) {
			return [
				`<rect x="19" y="21.6" width="26" height="25.6" rx="4.2" fill="${palette.dark}"/>`,
				`<rect x="19" y="19.6" width="26" height="25.6" rx="4.2" fill="${palette.primary}"/>`,
				`<rect x="22" y="22.8" width="20" height="19.6" rx="2.4" fill="${palette.secondary}"/>`,
				`<rect x="22" y="22.8" width="20" height="18.2" rx="2.4" fill="${palette.light}"/>`,
				`<path d="M24.4 22.8H35.2L22 33.8V25.2A2.4 2.4 0 0 1 24.4 22.8Z" fill="${palette.accent}" fill-opacity="0.22"/>`,
				`<rect x="26" y="18.4" width="12" height="5.8" rx="2.2" fill="${palette.dark}"/>`,
				`<rect x="26" y="16.8" width="12" height="5.8" rx="2.2" fill="${palette.secondary}"/>`,
				`<rect x="27.6" y="17.8" width="8.8" height="1.6" rx="0.8" fill="${palette.light}" fill-opacity="0.72"/>`,
				`<circle cx="32" cy="20.4" r="1.4" fill="${palette.dark}"/>`,
				`<rect x="24.8" y="36" width="2.8" height="2.4" rx="0.8" fill="${palette.primary}"/>`,
				`<line x1="29.4" y1="37.2" x2="39" y2="37.2" stroke="${palette.dark}" stroke-opacity="0.28" stroke-width="2" stroke-linecap="round"/>`,
				`<line x1="24.8" y1="40.2" x2="34.8" y2="40.2" stroke="${palette.dark}" stroke-opacity="0.2" stroke-width="1.8" stroke-linecap="round"/>`,
				`<path d="M24.8 30.8L30 35.8L45 21.8" fill="none" stroke="${palette.dark}" stroke-width="6.2" stroke-linecap="round" stroke-linejoin="round"/>`,
				`<path d="M24.8 29L30 34L45 20" fill="none" stroke="${palette.accent}" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round"/>`,
				`<path d="M25.4 28.6L30 33L44.2 19.6" fill="none" stroke="${palette.light}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>`,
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
