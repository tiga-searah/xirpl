<script lang="ts">
	import banner1 from '#lib/assets/images/banner-1.jpg?enhanced';
	import banner2 from '#lib/assets/images/banner-2.jpg?enhanced';
	import XiRplMascot from '#lib/components/shared/XiRplMascot.svelte';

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
	class="relative w-full overflow-hidden border-b-4 border-[var(--banner-border)] bg-[var(--banner-bg)] py-14 text-[var(--banner-fg)] transition-colors duration-300 sm:py-18 md:py-20 lg:py-22"
>
	<div
		class="banner-stripes pointer-events-none absolute -inset-8 will-change-transform"
		style={layerStyle(0.14, -10, -10)}
		aria-hidden="true"
	></div>

	<svg
		class="pointer-events-none absolute -bottom-40 -left-40 size-120 text-[var(--banner-ring)] will-change-transform sm:size-140"
		style={layerStyle(0.22, -22, -18)}
		viewBox="0 0 600 600"
		fill="none"
		aria-hidden="true"
	>
		<circle cx="300" cy="300" r="270" stroke="currentColor" stroke-width="36" />
		<circle cx="300" cy="300" r="190" stroke="currentColor" stroke-width="36" />
		<circle cx="300" cy="300" r="110" stroke="currentColor" stroke-width="36" />
	</svg>

	<svg
		class="pointer-events-none absolute -top-40 -right-40 size-120 text-[var(--banner-ring)] will-change-transform sm:size-140"
		style={layerStyle(-0.16, 24, 20)}
		viewBox="0 0 600 600"
		fill="none"
		aria-hidden="true"
	>
		<circle cx="300" cy="300" r="270" stroke="currentColor" stroke-width="36" />
		<circle cx="300" cy="300" r="190" stroke="currentColor" stroke-width="36" />
		<circle cx="300" cy="300" r="110" stroke="currentColor" stroke-width="36" />
	</svg>

	<div
		class="pointer-events-none absolute top-8 left-[6%] hidden font-mono text-2xl font-bold text-[var(--banner-ring)] select-none will-change-transform md:block"
		style={layerStyle(0.28, -16, -12)}
		aria-hidden="true"
	>
		&#123; &#125;
	</div>
	<div
		class="pointer-events-none absolute top-12 right-[44%] hidden size-4 rotate-12 rounded-sm border-2 border-[var(--banner-ring)] select-none will-change-transform md:block"
		style={layerStyle(-0.14, 18, 14)}
		aria-hidden="true"
	></div>

	<div
		class="relative z-10 mx-auto grid w-full max-w-360 items-center gap-10 px-4 md:grid-cols-[1.05fr_1fr] md:gap-8 lg:gap-12"
	>
		<div
			class="flex flex-col items-center text-center will-change-transform md:items-start md:text-left"
			style={layerStyle(0.06, 5, 4)}
		>
			<div class="banner-item mb-4" style="--delay: 0ms;">
				<span
					class="inline-flex items-center gap-2 rounded-full border-2 border-[#0a2540] bg-[var(--banner-pill-bg)] px-4 py-1.5 text-xs font-bold text-[var(--banner-pill-fg)] shadow-[0_3px_0_0_#0a2540]"
				>
					<span class="font-mono text-[11px] font-bold" aria-hidden="true">
						&gt;_
					</span>
					Portal Kelas
				</span>
			</div>

			<p
				class="banner-item font-display text-lg font-bold tracking-tight sm:text-xl lg:text-[1.7rem]"
				style="--delay: 100ms;"
			>
				Selamat datang di kelas
			</p>

			<h1
				class="banner-item font-display my-2 text-6xl leading-none font-bold tracking-tight sm:text-7xl md:text-[5.5rem] lg:text-[6.75rem]"
				style="--delay: 180ms;"
			>
				XI RPL
			</h1>

			<p
				class="banner-item font-display text-lg font-bold sm:text-xl lg:text-[1.7rem]"
				style="--delay: 260ms;"
			>
				<strong class="font-bold text-[var(--banner-highlight)]">
					SMK N 1 Kandeman
				</strong>
			</p>
		</div>

		<div
			class="banner-item flex items-center justify-center md:justify-end"
			style="--delay: 340ms;"
		>
			<div
				class="relative w-full max-w-90 will-change-transform sm:max-w-105 lg:max-w-120"
				style={layerStyle(-0.06, 8, 6)}
			>
				<div class="polaroid-float relative">
					<div
						class="absolute inset-0 rounded-3xl bg-[var(--banner-shadow-plate)] opacity-85 will-change-transform"
						style="transform: translate3d({(10 - pointerX * 10).toFixed(
							2,
						)}px, {(10 + scrollOffset * 0.03 - pointerY * 10).toFixed(
							2,
						)}px, 0);"
						aria-hidden="true"
					></div>

					<div
						class="relative rounded-3xl border-[3px] border-[#0a2540] bg-white p-3 pb-4 will-change-transform sm:p-3.5 sm:pb-4"
						style="transform: perspective(1000px) rotate(-2.5deg) rotateX({(
							-pointerY * 4.5
						).toFixed(2)}deg) rotateY({(pointerX * 5.5).toFixed(2)}deg);"
					>
						<div
							class="relative aspect-16/11 w-full overflow-hidden rounded-2xl border-2 border-[#0a2540] bg-[#0a2540]"
						>
							<enhanced:img
								src={banner1}
								alt="Foto bersama siswa XI RPL"
								fetchpriority="high"
								decoding="async"
								class="absolute inset-0 size-full scale-105 object-cover will-change-transform"
								style="transform: translate3d({(-pointerX * 5).toFixed(2)}px, {(
									-pointerY * 5
								).toFixed(2)}px, 0) scale(1.06);"
							/>

							<div
								class="absolute bottom-2.5 left-2.5 z-20 will-change-transform"
								style={layerStyle(-0.03, 10, 8)}
							>
								<span
									class="inline-flex -rotate-6 items-center gap-1 rounded-xl border-2 border-[#0a2540] bg-[#ffc93c] px-2.5 py-1 text-xs font-bold text-[#0a2540] shadow-[0_3px_0_0_#0a2540]"
								>
									&lt;/&gt; RPL
								</span>
							</div>
						</div>

						<div
							class="absolute top-1/2 -right-3 z-30 -translate-y-8 will-change-transform"
							style={layerStyle(-0.04, 14, 10)}
						>
							<span
								class="inline-flex rotate-12 items-center justify-center rounded-xl border-2 border-[#0a2540] bg-[#ffc93c] px-2.5 py-1.5 text-xs font-bold text-[#0a2540] shadow-[0_3px_0_0_#0a2540]"
							>
								&lt;/&gt;
							</span>
						</div>

						<div
							class="pointer-events-none absolute -right-4 -bottom-5 z-30 w-[50%] will-change-transform sm:-right-6 sm:-bottom-7"
							style={layerStyle(-0.05, 18, 14)}
						>
							<XiRplMascot
								size={320}
								withLaptop
								class="h-auto w-full drop-shadow-[0_12px_20px_rgba(10,37,64,0.3)]"
							/>
						</div>

						<div class="flex items-center justify-between px-1 pt-3">
							<p
								class="font-display text-sm font-bold text-[#0a2540] sm:text-base"
							>
								SMK N 1 Kandeman
							</p>
							<div
								class="relative size-9 overflow-hidden rounded-xl border-2 border-[#0a2540] sm:size-11"
							>
								<enhanced:img
									src={banner2}
									alt="Dokumentasi kegiatan XI RPL"
									class="absolute inset-0 size-full object-cover"
								/>
							</div>
						</div>
					</div>
				</div>
			</div>
		</div>
	</div>
</section>

<style>
	@keyframes banner-enter {
		from {
			opacity: 0;
			transform: translateY(16px);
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
			transform: translateY(-7px);
		}
	}

	.banner-item {
		animation: banner-enter 0.45s cubic-bezier(0.16, 1, 0.3, 1) both;
		animation-delay: var(--delay, 0ms);
	}

	.polaroid-float {
		animation: polaroid-float 5s ease-in-out infinite;
	}

	@media (prefers-reduced-motion: reduce) {
		.banner-item,
		.polaroid-float {
			animation: none;
		}
	}
</style>
