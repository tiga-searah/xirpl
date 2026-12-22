import { mode, setMode } from 'mode-watcher';
import { flushSync } from 'svelte';

/**
 * Resolves the circle reveal center from a click event, falling back to the
 * target element's bounding-rect center for keyboard activations (`0, 0`).
 * @param event Optional mouse event from the theme toggle trigger.
 */
function resolveOrigin(event?: MouseEvent) {
	if (!event) return null;
	if (event.clientX !== 0 || event.clientY !== 0) {
		return { x: event.clientX, y: event.clientY };
	}
	if (event.currentTarget instanceof Element) {
		const rect = event.currentTarget.getBoundingClientRect();
		return {
			x: rect.left + rect.width / 2,
			y: rect.top + rect.height / 2,
		};
	}
	return null;
}

/**
 * Toggles light/dark mode with a circular View Transitions clip-path reveal
 * originating from the trigger button. Falls back to an instant switch when
 * View Transitions are unavailable or reduced motion is requested.
 * @param event Optional mouse event from the theme toggle trigger.
 */
export function toggleThemeWithReveal(event?: MouseEvent) {
	const apply = () => {
		flushSync(() => {
			setMode(mode.current === 'dark' ? 'light' : 'dark');
		});
	};

	const origin = resolveOrigin(event);
	if (
		!origin ||
		(typeof window !== 'undefined' &&
			window.matchMedia('(prefers-reduced-motion: reduce)').matches) ||
		!document.startViewTransition
	) {
		apply();
		return;
	}

	const { x, y } = origin;
	const radius = Math.hypot(
		Math.max(x, window.innerWidth - x),
		Math.max(y, window.innerHeight - y),
	);

	// Freeze transitions during snapshot so the new theme paints with final colors immediately.
	document.documentElement.classList.add('vt-active');
	const transition = document.startViewTransition(apply);
	transition.finished.finally(() => {
		document.documentElement.classList.remove('vt-active');
	});
	transition.ready.then(() => {
		document.documentElement.animate(
			{
				clipPath: [
					`circle(0px at ${x}px ${y}px)`,
					`circle(${radius}px at ${x}px ${y}px)`,
				],
			},
			{
				duration: 450,
				easing: 'ease-in-out',
				pseudoElement: '::view-transition-new(root)',
			},
		);
	});
}
