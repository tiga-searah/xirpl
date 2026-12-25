<script lang="ts">
	import banner1 from '#lib/assets/images/banner-1.jpg?enhanced';
	import banner2 from '#lib/assets/images/banner-2.jpg?enhanced';
	import { animatedImage } from '#lib/assets/images.js';
	import XiRplMascot from '#lib/components/shared/XiRplMascot.svelte';
	import { resolveDayTheme } from '#lib/utils/day-theme.js';

	let isYellow = $state(false);
	$effect(() => {
		const update = () => {
			isYellow = resolveDayTheme() === 'yellow';
		};
		update();
		window.addEventListener('day-theme-change', update);
		window.addEventListener('storage', update);
		return () => {
			window.removeEventListener('day-theme-change', update);
			window.removeEventListener('storage', update);
		};
	});

	let sectionEl = $state<HTMLElement | null>(null);
	let reducedMotion = false;
	let isFinePointer = false;

	let scrollOffset = $state(0);
	let pointerX = $state(0);
	let pointerY = $state(0);

	let targetScroll = 0;
	let targetPointerX = 0;
	let targetPointerY = 0;
	let scheduleTick: (() => void) | null = null;

	$effect(() => {
		const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
		const pointerQuery = window.matchMedia('(pointer: fine)');

		const syncQueries = () => {
			reducedMotion = motionQuery.matches;
			isFinePointer = pointerQuery.matches;
			if (reducedMotion) {
				scrollOffset = 0;
				pointerX = 0;
				pointerY = 0;
			}
		};

		syncQueries();
		motionQuery.addEventListener('change', syncQueries);
		pointerQuery.addEventListener('change', syncQueries);

		let rafId = 0;
		let running = false;

		const tick = () => {
			if (reducedMotion) {
				running = false;
				return;
			}

			const ds = targetScroll - scrollOffset;
			const dx = targetPointerX - pointerX;
			const dy = targetPointerY - pointerY;

			scrollOffset += ds * 0.14;
			pointerX += dx * 0.12;
			pointerY += dy * 0.12;

			if (Math.abs(ds) > 0.1 || Math.abs(dx) > 0.002 || Math.abs(dy) > 0.002) {
				rafId = requestAnimationFrame(tick);
			} else {
				scrollOffset = targetScroll;
				pointerX = targetPointerX;
				pointerY = targetPointerY;
				running = false;
			}
		};

		scheduleTick = () => {
			if (!running && !reducedMotion) {
				running = true;
				rafId = requestAnimationFrame(tick);
			}
		};

		return () => {
			scheduleTick = null;
			cancelAnimationFrame(rafId);
			motionQuery.removeEventListener('change', syncQueries);
			pointerQuery.removeEventListener('change', syncQueries);
		};
	});

	function handleScroll(): void {
		if (reducedMotion) return;
		targetScroll = Math.min(window.scrollY, 640);
		scheduleTick?.();
	}

	function handlePointerMove(event: PointerEvent): void {
		if (reducedMotion || !isFinePointer || !sectionEl) return;
		const rect = sectionEl.getBoundingClientRect();
		if (!rect.width || !rect.height) return;
		const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
		const ny = ((event.clientY - rect.top) / rect.height) * 2 - 1;
		targetPointerX = Math.max(-1, Math.min(1, nx));
		targetPointerY = Math.max(-1, Math.min(1, ny));
		scheduleTick?.();
	}

	function handlePointerLeave(): void {
		targetPointerX = 0;
		targetPointerY = 0;
		scheduleTick?.();
	}

	function layerStyle(
		scrollFactor: number,
		pxFactor: number,
		pyFactor: number,
		extra = '',
	): string {
		return `transform: translate3d(${(pointerX * pxFactor).toFixed(2)}px, ${(scrollOffset * scrollFactor + pointerY * pyFactor).toFixed(2)}px, 0)${extra};`;
	}
</script>

<svelte:window onscroll={handleScroll} />

<section
	bind:this={sectionEl}
	id="banner"
	aria-label="Banner utama XI RPL"
	onpointermove={handlePointerMove}
	onpointerleave={handlePointerLeave}
	class="relative mb-8 w-full overflow-hidden border-b-4 border-[var(--banner-border)] bg-[var(--banner-bg)] py-12 text-[var(--banner-fg)] transition-colors duration-300 sm:mb-12 sm:py-16 md:py-20 lg:py-24"
>
	<div
		class="banner-stripes pointer-events-none absolute -inset-8 will-change-transform"
		style={layerStyle(0.14, -10, -10)}
		aria-hidden="true"
	></div>

	<div
		class="pointer-events-none absolute -top-24 left-1/2 size-180 -translate-x-1/2 rounded-full bg-white/12 blur-3xl will-change-transform md:left-[68%]"
		style={layerStyle(0.08, 14, 10, ' translateX(-50%)')}
		aria-hidden="true"
	></div>

	<svg
		class="pointer-events-none absolute -bottom-48 -left-48 size-145 text-[var(--banner-ring)] will-change-transform sm:size-170"
		style={layerStyle(0.24, -24, -20)}
		viewBox="0 0 600 600"
		fill="none"
		aria-hidden="true"
	>
		<circle cx="300" cy="300" r="270" stroke="currentColor" stroke-width="36" />
		<circle cx="300" cy="300" r="190" stroke="currentColor" stroke-width="36" />
		<circle cx="300" cy="300" r="110" stroke="currentColor" stroke-width="36" />
	</svg>

	<svg
		class="pointer-events-none absolute -top-48 -right-48 size-145 text-[var(--banner-ring)] will-change-transform sm:size-170"
		style={layerStyle(-0.18, 28, 24)}
		viewBox="0 0 600 600"
		fill="none"
		aria-hidden="true"
	>
		<circle cx="300" cy="300" r="270" stroke="currentColor" stroke-width="36" />
		<circle cx="300" cy="300" r="190" stroke="currentColor" stroke-width="36" />
		<circle cx="300" cy="300" r="110" stroke="currentColor" stroke-width="36" />
	</svg>

	<div
		class="pointer-events-none absolute top-10 left-[8%] hidden font-mono text-2xl font-black text-[var(--banner-ring)] select-none will-change-transform md:block"
		style={layerStyle(0.3, -18, -14)}
		aria-hidden="true"
	>
		&#123; &#125;
	</div>
	<div
		class="pointer-events-none absolute top-14 right-[44%] hidden size-4 rotate-12 rounded-sm border-2 border-[var(--banner-ring)] select-none will-change-transform md:block"
		style={layerStyle(-0.15, 20, 16)}
		aria-hidden="true"
	></div>

	<div class="relative z-10 mx-auto max-w-360 px-4 sm:px-8 lg:px-12">
		<div
			class="grid items-center gap-12 md:grid-cols-[1.1fr_1fr] md:gap-8 lg:gap-14"
		>
			<div
				class="flex flex-col items-center text-center will-change-transform md:items-start md:text-left"
				style={layerStyle(0.08, 6, 5)}
			>
				<div class="banner-item mb-4 sm:mb-6" style="--delay: 0ms;">
					<span
						class="inline-flex items-center gap-2 rounded-full border-2 border-[#0a2540] bg-[var(--banner-pill-bg)] px-4 py-1.5 text-xs font-black tracking-[0.14em] text-[var(--banner-pill-fg)] uppercase shadow-[0_3px_0_0_#0a2540]"
					>
						<span class="font-mono text-[11px] font-black" aria-hidden="true">
							&gt;_
						</span>
						CLASS PORTAL
					</span>
				</div>

				<p
					class="banner-item font-display text-lg font-bold tracking-tight uppercase sm:text-xl md:text-2xl lg:text-3xl"
					style="--delay: 120ms;"
				>
					Welcome to the class of
				</p>

				<h1
					class="banner-item font-display my-2 text-6xl leading-none font-black tracking-tight drop-shadow-md sm:text-7xl md:my-3 md:text-8xl lg:text-9xl"
					style="--delay: 240ms;"
				>
					XI RPL
				</h1>

				<p
					class="banner-item font-display text-lg font-bold sm:text-xl md:text-2xl lg:text-3xl"
					style="--delay: 360ms;"
				>
					of{' '}
					<strong
						class="font-black text-[var(--banner-highlight)] drop-shadow-xs"
					>
						SMK N 1 Kandeman
					</strong>
				</p>
			</div>

			<div
				class="banner-item flex items-center justify-center px-2 pt-3 pb-2 sm:px-0 sm:pt-0 sm:pb-0 md:justify-end"
				style="--delay: 480ms;"
			>
				<div
					class="relative w-full max-w-80 will-change-transform sm:max-w-110 md:max-w-120 lg:max-w-130"
					style={layerStyle(-0.07, 8, 6)}
				>
					<div class="polaroid-float relative">
						<div
							class="absolute inset-0 rounded-3xl bg-[var(--banner-shadow-plate)] opacity-80 will-change-transform sm:rounded-[2.25rem]"
							style="transform: translate3d({(12 - pointerX * 12).toFixed(
								2,
							)}px, {(12 + scrollOffset * 0.03 - pointerY * 12).toFixed(
								2,
							)}px, 0);"
							aria-hidden="true"
						></div>

						<div
							class="relative rounded-3xl border-3 border-[#0a2540] bg-white p-3 pb-4 shadow-2xl will-change-transform sm:rounded-[2.25rem] sm:p-4 sm:pb-5"
							style="transform: perspective(1000px) rotate(-3deg) rotateX({(
								-pointerY * 5
							).toFixed(2)}deg) rotateY({(pointerX * 6).toFixed(2)}deg);"
						>
							{#if isYellow}
								<div
									class="nailong-pop pointer-events-none absolute -top-10 -left-1 z-30 w-20 -rotate-12 will-change-transform sm:-top-18 sm:-left-6 sm:w-32"
									aria-hidden="true"
								>
									<img
										src={animatedImage('/images/nailong-1.webp')}
										alt=""
										class="h-auto w-full drop-shadow-[0_10px_18px_rgba(0,0,0,0.28)]"
									>
								</div>
							{/if}
							<div
								class="relative aspect-16/11 w-full overflow-hidden rounded-2xl border-2 border-[#0a2540] bg-slate-900 shadow-inner"
							>
								<enhanced:img
									src={banner1}
									alt="Foto Bersama Siswa XI RPL"
									fetchpriority="high"
									decoding="async"
									class="absolute inset-0 size-full scale-105 object-cover will-change-transform"
									style="transform: translate3d({(-pointerX * 6).toFixed(
										2,
									)}px, {(-pointerY * 6).toFixed(2)}px, 0) scale(1.06);"
								/>

								<div
									class="absolute bottom-3 left-3 z-20 will-change-transform"
									style={layerStyle(-0.03, 12, 10)}
								>
									<span
										class="inline-flex -rotate-6 items-center gap-1 rounded-xl border-2 border-[#0a2540] bg-[#ffc93c] px-3 py-1 text-xs font-black text-[#0a2540] shadow-[0_3px_0_0_#0a2540] sm:text-sm"
									>
										&lt;/&gt; RPL
									</span>
								</div>
							</div>

							<div
								class="absolute top-1/2 -right-1.5 z-30 -translate-y-8 will-change-transform sm:-right-3.5"
								style={layerStyle(-0.04, 16, 12)}
							>
								<span
									class="inline-flex rotate-12 items-center justify-center rounded-xl border-2 border-[#0a2540] bg-[#ffc93c] px-2.5 py-1.5 text-xs font-black text-[#0a2540] shadow-[0_3px_0_0_#0a2540] sm:px-3 sm:py-2 sm:text-sm"
								>
									&lt;/&gt;
								</span>
							</div>

							<div
								class="pointer-events-none absolute -right-1 -bottom-4 z-30 w-[44%] will-change-transform sm:-right-6 sm:-bottom-8 sm:w-[52%] md:-right-8 md:-bottom-10"
								style={layerStyle(-0.06, 20, 16)}
							>
								<XiRplMascot
									size={360}
									withLaptop
									class="h-auto w-full drop-shadow-[0_15px_25px_rgba(0,0,0,0.35)]"
								/>
							</div>

							<div
								class="flex items-center justify-between px-1.5 pt-3 sm:pt-4"
							>
								<p
									class="text-sm font-black tracking-tight text-slate-800 sm:text-base"
								>
									SMK N 1 Kandeman
								</p>
								<div
									class="relative size-10 overflow-hidden rounded-xl border-2 border-[#0a2540] shadow-sm sm:size-12"
								>
									<enhanced:img
										src={banner2}
										alt="Thumbnail kegiatan"
										class="absolute inset-0 size-full object-cover"
									/>
								</div>
							</div>
						</div>
					</div>
				</div>
			</div>
		</div>
	</div>
	{#if isYellow}
		<div
			class="nailong-rise pointer-events-none absolute bottom-0 left-4 z-10 hidden w-28 will-change-transform lg:block xl:left-10 xl:w-36"
			aria-hidden="true"
		>
			<img
				src={animatedImage('/images/nailong-2.webp')}
				alt=""
				class="h-auto w-full"
			>
		</div>
	{/if}
</section>

<style>
	@keyframes banner-enter {
		from {
			opacity: 0;
			transform: translateY(18px);
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}

	@keyframes polaroid-float {
		0%,
		100% {
			transform: translateY(0);
		}
		50% {
			transform: translateY(-8px);
		}
	}

	@keyframes nailong-pop {
		from {
			opacity: 0;
			transform: scale(0.7) rotate(-20deg);
		}
		to {
			opacity: 1;
			transform: scale(1) rotate(-12deg);
		}
	}

	@keyframes nailong-rise {
		from {
			opacity: 0;
			transform: translateY(24px);
		}
		to {
			opacity: 1;
			transform: translateY(0);
		}
	}

	.banner-item {
		animation: banner-enter 0.5s cubic-bezier(0.16, 1, 0.3, 1) both;
		animation-delay: var(--delay, 0ms);
	}

	.polaroid-float {
		animation: polaroid-float 5s ease-in-out infinite;
	}

	.nailong-pop {
		animation: nailong-pop 0.45s cubic-bezier(0.34, 1.56, 0.64, 1) both;
	}

	.nailong-rise {
		animation: nailong-rise 0.6s ease-out 0.2s both;
	}

	@media (prefers-reduced-motion: reduce) {
		.banner-item,
		.polaroid-float,
		.nailong-pop,
		.nailong-rise {
			animation: none;
		}
	}
</style>
