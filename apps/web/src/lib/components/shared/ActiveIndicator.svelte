<script lang="ts">
	import { tick } from 'svelte';
	import { cn } from '#lib/utils/cn.js';

	type PillRect = {
		top: number;
		left: number;
		width: number;
		height: number;
	};

	let {
		container,
		activeKey = '',
		activeSelector,
		itemSelector,
		orientation = 'vertical',
		observeAttributes = false,
		visible = $bindable(false),
		class: className,
	}: {
		container: HTMLElement | null;
		activeKey?: string;
		activeSelector: string;
		itemSelector: string;
		orientation?: 'vertical' | 'horizontal';
		observeAttributes?: boolean;
		visible?: boolean;
		class?: string;
	} = $props();

	let rect = $state<PillRect | null>(null);
	let animate = $state(false);
	let transitionDurationMs = $state(300);
	let hasPositioned = false;
	let lastContainer: HTMLElement | null = null;
	let rafId: number | null = null;

	function measureEl(target: HTMLElement, el: HTMLElement): PillRect | null {
		const containerRect = target.getBoundingClientRect();
		const elRect = el.getBoundingClientRect();
		if (elRect.width === 0 || elRect.height === 0) return null;

		return {
			top: elRect.top - containerRect.top - target.clientTop + target.scrollTop,
			left:
				elRect.left -
				containerRect.left -
				target.clientLeft +
				target.scrollLeft,
			width: elRect.width,
			height: elRect.height,
		};
	}

	$effect(() => {
		const target = container;
		void activeKey;
		void activeSelector;
		void itemSelector;
		void orientation;

		if (!target) {
			rect = null;
			animate = false;
			hasPositioned = false;
			lastContainer = null;
			visible = false;
			return;
		}

		const containerChanged = target !== lastContainer;
		if (containerChanged) {
			hasPositioned = false;
			lastContainer = target;
		}

		let cancelled = false;

		const setIndicatorAttr = (ready: boolean) => {
			if (ready) target.dataset.indicatorReady = 'true';
			else delete target.dataset.indicatorReady;
		};

		const sync = async (forceImmediate = false) => {
			await tick();
			if (cancelled) return;

			const activeEl = target.querySelector<HTMLElement>(activeSelector);
			const next = activeEl ? measureEl(target, activeEl) : null;
			if (!activeEl || !next) {
				rect = null;
				animate = false;
				hasPositioned = false;
				visible = false;
				setIndicatorAttr(false);
				return;
			}

			const reducedMotion =
				typeof window !== 'undefined' &&
				window.matchMedia('(prefers-reduced-motion: reduce)').matches;

			const shouldJump = reducedMotion || forceImmediate || !hasPositioned;
			if (shouldJump) {
				animate = false;
			} else if (rect) {
				const distance = Math.hypot(next.left - rect.left, next.top - rect.top);
				const scale = orientation === 'horizontal' ? 1.1 : 0.85;
				transitionDurationMs = Math.round(
					Math.min(620, Math.max(260, 220 + distance * scale)),
				);
			}

			rect = next;
			hasPositioned = true;
			visible = true;
			setIndicatorAttr(true);

			if (!reducedMotion && (shouldJump || !animate)) {
				if (rafId !== null) cancelAnimationFrame(rafId);
				rafId = requestAnimationFrame(() => {
					if (!cancelled) animate = true;
				});
			}
		};

		void sync(containerChanged);

		const resizeObserver = new ResizeObserver(() => {
			if (!cancelled) void sync(false);
		});
		resizeObserver.observe(target);
		for (const child of target.children) {
			if (
				child instanceof HTMLElement &&
				child.dataset.slot !== 'active-indicator'
			) {
				resizeObserver.observe(child);
			}
		}

		let mutationObserver: MutationObserver | null = null;
		if (observeAttributes) {
			mutationObserver = new MutationObserver(() => {
				if (!cancelled) void sync(false);
			});
			mutationObserver.observe(target, {
				subtree: true,
				attributes: true,
				attributeFilter: ['data-state', 'data-active'],
			});
		}

		return () => {
			cancelled = true;
			resizeObserver.disconnect();
			mutationObserver?.disconnect();
			setIndicatorAttr(false);
			if (rafId !== null) {
				cancelAnimationFrame(rafId);
				rafId = null;
			}
		};
	});
</script>

{#if rect}
	<span
		aria-hidden="true"
		data-slot="active-indicator"
		class={cn(
			'pointer-events-none absolute top-0 left-0 z-0 rounded-xl border-2 border-brand/45 bg-brand-soft shadow-[0_2px_0_0_color-mix(in_srgb,var(--brand)_28%,var(--ledge))] will-change-[transform,width,height]',
			animate &&
				'transition-[transform,width,height,opacity] ease-[cubic-bezier(0.25,0.9,0.3,1)]',
			className,
		)}
		style="width: {rect.width}px; height: {rect.height}px; transform: translate3d({rect.left}px, {rect.top}px, 0);{animate
			? ` transition-duration: ${transitionDurationMs}ms;`
			: ''}"
	></span>
{/if}
