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
	let stepping = $state(false);
	let prevPos: number | null = null;
	let rafId: number | null = null;
	let stepTimer: ReturnType<typeof setTimeout> | null = null;

	function axisPos(r: PillRect): number {
		return orientation === 'horizontal' ? r.left : r.top;
	}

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

	function measureAll(
		target: HTMLElement,
	): { el: HTMLElement; rect: PillRect }[] {
		const nodes = target.querySelectorAll<HTMLElement>(itemSelector);
		const items: { el: HTMLElement; rect: PillRect }[] = [];
		for (const el of nodes) {
			const r = measureEl(target, el);
			if (r) items.push({ el, rect: r });
		}
		items.sort((a, b) => axisPos(a.rect) - axisPos(b.rect));
		return items;
	}

	function clearStepTimer(): void {
		if (stepTimer !== null) {
			clearTimeout(stepTimer);
			stepTimer = null;
		}
	}

	$effect(() => {
		const target = container;
		void activeKey;
		void activeSelector;
		void itemSelector;
		void orientation;

		if (!target) {
			clearStepTimer();
			rect = null;
			animate = false;
			stepping = false;
			prevPos = null;
			visible = false;
			return;
		}

		let cancelled = false;
		let settleTimer: ReturnType<typeof setTimeout> | null = null;

		const setIndicatorAttr = (ready: boolean) => {
			if (ready) target.dataset.indicatorReady = 'true';
			else delete target.dataset.indicatorReady;
		};

		const snapToActive = () => {
			if (cancelled) return;
			const activeEl = target.querySelector<HTMLElement>(activeSelector);
			const next = activeEl ? measureEl(target, activeEl) : null;
			clearStepTimer();
			stepping = false;
			if (!next) {
				prevPos = null;
				rect = null;
				visible = false;
				setIndicatorAttr(false);
				return;
			}
			prevPos = axisPos(next);
			rect = next;
			visible = true;
			setIndicatorAttr(true);
		};

		const sync = async () => {
			await tick();
			if (cancelled) return;

			clearStepTimer();
			if (settleTimer !== null) {
				clearTimeout(settleTimer);
				settleTimer = null;
			}

			const activeEl = target.querySelector<HTMLElement>(activeSelector);
			const next = activeEl ? measureEl(target, activeEl) : null;
			if (!activeEl || !next) {
				rect = null;
				animate = false;
				stepping = false;
				prevPos = null;
				visible = false;
				setIndicatorAttr(false);
				return;
			}

			const reducedMotion =
				typeof window !== 'undefined' &&
				window.matchMedia('(prefers-reduced-motion: reduce)').matches;
			const nextPos = axisPos(next);

			if (
				reducedMotion ||
				!animate ||
				prevPos === null ||
				Math.abs(nextPos - prevPos) < 1
			) {
				stepping = false;
				prevPos = nextPos;
				rect = next;
				visible = true;
				setIndicatorAttr(true);

				if (!animate) {
					if (rafId !== null) cancelAnimationFrame(rafId);
					rafId = requestAnimationFrame(() => {
						if (!cancelled) animate = true;
					});
				}
				if (!reducedMotion) {
					settleTimer = setTimeout(snapToActive, 200);
				}
				return;
			}

			const startPos = rect ? axisPos(rect) : prevPos;
			const items = measureAll(target);

			let fromIndex = -1;
			let bestDist = Number.POSITIVE_INFINITY;
			for (let i = 0; i < items.length; i += 1) {
				const dist = Math.abs(axisPos(items[i].rect) - startPos);
				if (dist < bestDist) {
					bestDist = dist;
					fromIndex = i;
				}
			}

			let toIndex = items.findIndex((item) => item.el === activeEl);
			if (toIndex === -1) {
				let bestToDist = Number.POSITIVE_INFINITY;
				for (let i = 0; i < items.length; i += 1) {
					const dist = Math.abs(axisPos(items[i].rect) - nextPos);
					if (dist < bestToDist) {
						bestToDist = dist;
						toIndex = i;
					}
				}
			}

			const distance = Math.abs(toIndex - fromIndex);
			if (fromIndex === -1 || toIndex === -1 || distance <= 1) {
				stepping = false;
				prevPos = nextPos;
				rect = next;
				visible = true;
				setIndicatorAttr(true);
				settleTimer = setTimeout(snapToActive, 200);
				return;
			}

			const delta = toIndex > fromIndex ? 1 : -1;
			const queue: PillRect[] = [];
			for (let idx = fromIndex + delta; idx !== toIndex + delta; idx += delta) {
				queue.push(items[idx].rect);
			}

			const stepDelay = Math.min(
				85,
				Math.max(55, Math.round(280 / queue.length)),
			);
			let stepIndex = 0;
			stepping = true;
			visible = true;
			setIndicatorAttr(true);

			const advance = () => {
				if (cancelled || stepIndex >= queue.length) {
					stepping = false;
					return;
				}

				if (stepIndex === queue.length - 1) {
					snapToActive();
					settleTimer = setTimeout(snapToActive, 200);
					return;
				}

				const current = queue[stepIndex];
				prevPos = axisPos(current);
				rect = current;
				stepIndex += 1;
				stepTimer = setTimeout(advance, stepDelay);
			};

			advance();
		};

		void sync();

		const resizeObserver = new ResizeObserver(() => {
			if (cancelled) return;
			snapToActive();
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
				if (!cancelled) void sync();
			});
			mutationObserver.observe(target, {
				subtree: true,
				attributes: true,
				attributeFilter: ['data-state', 'data-active'],
			});
		}

		return () => {
			cancelled = true;
			clearStepTimer();
			if (settleTimer !== null) {
				clearTimeout(settleTimer);
				settleTimer = null;
			}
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
			'pointer-events-none absolute top-0 left-0 z-0 rounded-xl border-2 border-brand/45 bg-brand-soft shadow-[0_2px_0_0_color-mix(in_srgb,var(--brand)_28%,var(--ledge))]',
			animate &&
				(stepping
					? 'transition-[transform,width,height,opacity] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)]'
					: 'transition-[transform,width,height,opacity] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]'),
			className,
		)}
		style="width: {rect.width}px; height: {rect.height}px; transform: translate3d({rect.left}px, {rect.top}px, 0);"
	></span>
{/if}
