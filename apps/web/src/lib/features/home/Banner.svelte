<script lang="ts">
import { SITE_NAME } from '@xirpl/shared';
import XiRplMascot from '#lib/components/shared/XiRplMascot.svelte';
import { getDayTheme } from '#lib/day-theme.ts';

let isYellow = $state(false);

$effect(() => {
  const update = () => {
    isYellow = getDayTheme() === 'yellow';
  };
  update();
  const timer = setInterval(update, 60_000);
  return () => clearInterval(timer);
});
</script>

<section
  id="banner"
  class="relative mb-8 w-full overflow-hidden border-b-4 border-[var(--banner-border)] bg-[var(--banner-bg)] py-10 transition-colors duration-300 sm:mb-12 sm:py-14 md:py-18 lg:py-22"
>
  <!-- Repeating diagonal line stripes (-45deg) for the entire banner width -->
  <div
    class="pointer-events-none absolute inset-0 opacity-20"
    style="background-image: repeating-linear-gradient(-45deg, #ffffff 0, #ffffff 1px, transparent 2px, transparent 26px)"
    aria-hidden="true"
  ></div>

  <!-- Decorative wide-band concentric circles at bottom-left -->
  <svg
    class="pointer-events-none absolute -bottom-48 -left-48 size-[580px] text-white/10 sm:size-[680px]"
    viewBox="0 0 600 600"
    fill="none"
    aria-hidden="true"
  >
    <circle cx="300" cy="300" r="270" stroke="currentColor" stroke-width="36" />
    <circle cx="300" cy="300" r="190" stroke="currentColor" stroke-width="36" />
    <circle cx="300" cy="300" r="110" stroke="currentColor" stroke-width="36" />
  </svg>

  <!-- Decorative wide-band concentric circles at top-right -->
  <svg
    class="pointer-events-none absolute -top-48 -right-48 size-[580px] text-white/10 sm:size-[680px]"
    viewBox="0 0 600 600"
    fill="none"
    aria-hidden="true"
  >
    <circle cx="300" cy="300" r="270" stroke="currentColor" stroke-width="36" />
    <circle cx="300" cy="300" r="190" stroke="currentColor" stroke-width="36" />
    <circle cx="300" cy="300" r="110" stroke="currentColor" stroke-width="36" />
  </svg>

  <!-- Content Container -->
  <div class="relative z-10 mx-auto max-w-360 px-4 sm:px-8 lg:px-12">
    <div
      class="grid items-center gap-10 md:grid-cols-[1.1fr_1fr] md:gap-8 lg:gap-14"
    >
      <!-- Left Column: Heading & Branding -->
      <div
        class="flex flex-col items-center text-center md:items-start md:text-left"
      >
        <!-- Pill badge -->
        <div class="banner-item mb-4 sm:mb-6" style="--delay: 0ms">
          <span
            class="inline-flex items-center gap-2 rounded-full border-2 border-[#0a2540] bg-[var(--banner-pill-bg)] px-4 py-1.5 text-xs font-black tracking-[0.14em] text-[var(--banner-pill-fg)] uppercase shadow-[0_3px_0_0_#0a2540]"
          >
            <span class="font-mono text-[11px] font-black" aria-hidden="true">
              &gt;_
            </span>
            CLASS PORTAL
          </span>
        </div>

        <!-- Subheading -->
        <p
          class="banner-item font-display text-lg font-bold tracking-tight text-[var(--banner-fg)] uppercase sm:text-xl md:text-2xl lg:text-3xl"
          style="--delay: 120ms"
        >
          Welcome to the class of
        </p>

        <!-- Dominant Display Heading -->
        <h1
          class="banner-item font-display my-2 text-6xl leading-none font-black tracking-tight text-[var(--banner-fg)] drop-shadow-md sm:text-7xl md:my-3 md:text-8xl lg:text-9xl"
          style="--delay: 240ms"
        >
          {SITE_NAME}
        </h1>

        <!-- Subline -->
        <p
          class="banner-item font-display text-lg font-bold text-[var(--banner-fg)] sm:text-xl md:text-2xl lg:text-3xl"
          style="--delay: 360ms"
        >
          of{' '}
          <strong class="font-black text-[var(--banner-highlight)] drop-shadow-xs">
            SMK N 1 Kandeman
          </strong>
        </p>
      </div>

      <!-- Right Column: Polaroid Photo Frame with Stickers & Robot Terminal -->
      <div
        class="banner-item flex items-center justify-center md:justify-end"
        style="--delay: 480ms"
      >
        <div
          class="polaroid-float relative w-full max-w-[360px] sm:max-w-[440px] md:max-w-[480px] lg:max-w-[520px]"
        >
          <!-- Dark Shadow Plate / Backing Layer -->
          <div
            class="absolute inset-0 translate-x-3 translate-y-3 rounded-3xl bg-[var(--banner-shadow-plate)] opacity-80 sm:rounded-[2.25rem]"
          ></div>

          <!-- White Polaroid Card -->
          <div
            class="relative rotate-[-3deg] rounded-3xl border-[3px] border-[#0a2540] bg-white p-3 pb-4 shadow-2xl sm:rounded-[2.25rem] sm:p-4 sm:pb-5 dark:bg-white"
          >
            {#if isYellow}
              <div
                class="nailong-pop pointer-events-none absolute -top-14 -left-4 z-30 w-24 -rotate-12 sm:-top-18 sm:-left-6 sm:w-32"
              >
                <enhanced:img
                  src="#lib/assets/images/nailong-1.webp"
                  alt="Nailong"
                  width="130"
                  height="130"
                  loading="eager"
                  class="h-auto w-full drop-shadow-[0_6px_12px_rgba(10,37,64,0.28)]"
                />
              </div>
            {/if}

            <!-- Main Photo -->
            <div
              class="relative aspect-[16/11] w-full overflow-hidden rounded-2xl border-2 border-[#0a2540] bg-slate-900 shadow-inner"
            >
              <enhanced:img
                src="#lib/assets/images/banner-1.jpg"
                alt="Foto Bersama Siswa XI RPL"
                fetchpriority="high"
                decoding="async"
                class="absolute inset-0 size-full object-cover"
              />

              <!-- Bottom-left sticker on photo: </> RPL -->
              <div class="absolute bottom-3 left-3 z-20">
                <span
                  class="bg-brand-yellow text-brand-navy inline-flex -rotate-6 items-center gap-1 rounded-xl border-2 border-[#0a2540] px-3 py-1 text-xs font-black shadow-[0_3px_0_0_#0a2540] sm:text-sm"
                >
                  &lt;/&gt; RPL
                </span>
              </div>
            </div>

            <!-- Sticker on right edge of polaroid: </> -->
            <div class="absolute top-1/2 -right-3.5 z-30 -translate-y-8">
              <span
                class="bg-brand-yellow text-brand-navy inline-flex rotate-12 items-center justify-center rounded-xl border-2 border-[#0a2540] px-2.5 py-1.5 text-xs font-black shadow-[0_3px_0_0_#0a2540] sm:px-3 sm:py-2 sm:text-sm"
              >
                &lt;/&gt;
              </span>
            </div>

            <!-- Overlapping Mascot on bottom right -->
            <div
              class="pointer-events-none absolute -right-4 -bottom-6 z-30 w-[52%] sm:-right-6 sm:-bottom-8 md:-right-8 md:-bottom-10"
            >
              <XiRplMascot
                size={360}
                withLaptop
                class="h-auto w-full drop-shadow-[0_15px_25px_rgba(0,0,0,0.35)]"
              />
            </div>

            <!-- Polaroid Frame Footer -->
            <div class="flex items-center justify-between px-1.5 pt-3 sm:pt-4">
              <p
                class="text-sm font-black tracking-tight text-slate-800 sm:text-base"
              >
                SMK N 1 Kandeman
              </p>

              <div
                class="relative size-10 overflow-hidden rounded-xl border-2 border-[#0a2540] shadow-sm sm:size-12"
              >
                <enhanced:img
                  src="#lib/assets/images/banner-2.jpg"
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

  {#if isYellow}
    <div
      class="nailong-rise pointer-events-none absolute bottom-0 left-4 z-10 hidden w-28 lg:block xl:left-10 xl:w-36"
    >
      <enhanced:img
        src="#lib/assets/images/nailong-2.webp"
        alt="Nailong"
        width="150"
        height="150"
        loading="eager"
        class="h-auto w-full drop-shadow-[0_10px_18px_rgba(10,37,64,0.25)]"
      />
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
    transform: translateY(12px) scale(0.9);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@keyframes nailong-rise {
  from {
    opacity: 0;
    transform: translateY(20px);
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
</style>
