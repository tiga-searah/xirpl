<script lang="ts">
import XiRplMascot from '#lib/components/shared/XiRplMascot.svelte';

let { dayWeekend }: { dayWeekend: string } = $props();
</script>

<div
  class="weekend-card border-border bg-card duo-card flex flex-col items-center gap-4 rounded-3xl p-8 text-center sm:p-12"
>
  <div class="w-full max-w-70">
    <XiRplMascot size={320} pose="sleep" class="h-auto w-full" />
  </div>
  <h2 class="text-brand-navy text-3xl font-semibold dark:text-white">
    Happy {dayWeekend}
  </h2>
  <p class="text-muted-foreground max-w-md text-lg font-medium">
    Ngapain lihat jadwal pas hari {dayWeekend || 'libur'}? Pengen sekolah tah?
  </p>
</div>

<style>
@keyframes weekend-enter {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.weekend-card {
  animation: weekend-enter 0.35s cubic-bezier(0.22, 1, 0.36, 1) 0.15s both;
}
</style>
