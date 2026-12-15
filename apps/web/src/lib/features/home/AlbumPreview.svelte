<script lang="ts">
import { enhancedImage } from '#lib/assets/images.ts';
import SectionHeader from '#lib/components/shared/SectionHeader.svelte';
import XiRplMascot from '#lib/components/shared/XiRplMascot.svelte';
import { AspectRatio } from '#lib/components/ui/aspect-ratio/index.ts';
import { albums } from '#lib/constants/albums.ts';

// The last four albums, newest first. Data still comes from the existing source.
const recent = albums.slice(-4).reverse();
</script>

<section id="pictures" class="scroll-mt-20">
  <SectionHeader
    title="Album"
    desc="Foto kita adalah kenangan kita di masa lampau. Bernostalgialah!"
  />

  {#if recent.length}
    <div class="grid grid-cols-2 gap-4 md:grid-cols-4">
      {#each recent as a, i (a.id)}
        <div class="album-card" style="--delay: {i * 60}ms">
          <a
            href="/albums"
            class="group focus-visible:ring-ring flex flex-col gap-2 rounded-3xl focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none"
          >
            <AspectRatio
              ratio={4 / 5}
              class="border-border duo-card duo-press overflow-hidden rounded-2xl"
            >
              <enhanced:img
                src={enhancedImage(a.cover)}
                alt={`Album ${a.title}`}
                loading="lazy"
                class="absolute inset-0 size-full object-cover object-center"
              />
            </AspectRatio>
            <div class="px-1">
              <p
                class="text-sm font-extrabold tracking-wide uppercase md:text-base"
              >
                {a.title}
              </p>
              <p class="text-muted-foreground text-xs font-bold">
                {a.date}
              </p>
            </div>
          </a>
        </div>
      {/each}
    </div>
  {:else}
    <div
      class="border-border bg-card duo-card flex flex-col items-center gap-3 rounded-3xl px-6 py-8 text-center"
    >
      <XiRplMascot
        pose="cozy"
        size={160}
        class="h-auto w-full max-w-40"
      />
      <p class="text-muted-foreground font-medium">
        Belum ada album. Momen pertama menunggu untuk diabadikan!
      </p>
    </div>
  {/if}

  <a
    href="/albums"
    class="border-brand-blue/40 bg-card duo-card duo-press mt-5 inline-flex h-11 items-center rounded-2xl px-5 text-sm font-extrabold tracking-wide text-[var(--brand-ink)] uppercase"
  >
    Lihat semua album →
  </a>
</section>

<style>
@keyframes album-card-enter {
  from {
    opacity: 0;
    transform: translateY(16px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.album-card {
  animation: album-card-enter 0.4s cubic-bezier(0.16, 1, 0.3, 1) both;
  animation-delay: var(--delay, 0ms);
}
</style>
