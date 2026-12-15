<script lang="ts">
import SectionHeader from '#lib/components/shared/SectionHeader.svelte';
import XiRplMascot from '#lib/components/shared/XiRplMascot.svelte';
import AlbumPreview from '#lib/features/home/AlbumPreview.svelte';
import Banner from '#lib/features/home/Banner.svelte';
import TodaySchedule from '#lib/features/home/TodaySchedule.svelte';
</script>

<Banner />
<div class="mx-auto flex max-w-360 flex-col gap-10 px-4 pb-16">
  <TodaySchedule />

  <AlbumPreview />

  <section id="assigments" class="scroll-mt-20">
    <SectionHeader
      title="Informasi"
      desc="Informasi terbaru akan segera hadir!"
    />
    <div
      class="border-border bg-card flex flex-col items-center gap-3 rounded-3xl border-2 border-dashed px-6 py-10 text-center"
    >
      <XiRplMascot
        pose="cozy"
        size={160}
        class="h-auto w-full max-w-40"
      />
      <p class="text-muted-foreground font-bold uppercase">
        Belum ada informasi yang terbaru.
      </p>
    </div>
  </section>
</div>
