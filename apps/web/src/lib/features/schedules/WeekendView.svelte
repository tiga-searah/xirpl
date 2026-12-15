<script lang="ts">
import XiRplMascot from '#lib/components/shared/XiRplMascot.svelte';

let { dayWeekend }: { dayWeekend: string } = $props();
</script>

<div
  class="weekend-card border-border bg-card duo-card flex flex-col items-center gap-4 rounded-3xl p-8 text-center sm:p-12"
>
  <div class="w-full max-w-[280px]">
    <XiRplMascot size={320} pose="sleep" class="h-auto w-full" />
  </div>
  <h2
    class="text-brand-navy text-3xl font-black tracking-tight uppercase dark:text-white"
  >
    Happy {dayWeekend}!
  </h2>
  <p class="text-muted-foreground max-w-md text-lg font-bold">
    Ngapain lihat jadwal pas hari {dayWeekend || 'libur'}? Pengen sekolah tah?
  </p>
</div>

<style>
@keyframes weekend-enter {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.weekend-card {
  animation: weekend-enter 0.5s ease-out 0.4s both;
}
</style>
