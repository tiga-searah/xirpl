<script lang="ts">
import '@fontsource-variable/dm-sans';
import '@fontsource-variable/fredoka';
import '@fontsource/lexend/400.css';
import '@fontsource/lexend/700.css';
import '@fontsource/funnel-display/400.css';
import '@fontsource/funnel-display/700.css';
import '../app.css';
import { ModeWatcher } from 'mode-watcher';
import DayThemeSync from '#lib/components/shared/DayThemeSync.svelte';
import { TooltipProvider } from '#lib/components/ui/tooltip/index.ts';
import { onNavigate } from '$app/navigation';

let { children } = $props();

onNavigate((navigation) => {
  if (!document.startViewTransition) return;
  const fromAdmin = navigation.from?.url.pathname.startsWith('/admin') ?? false;
  const toAdmin = navigation.to?.url.pathname.startsWith('/admin') ?? false;
  if (fromAdmin === toAdmin) return;

  const direction = toAdmin ? 'to-admin' : 'from-admin';
  document.documentElement.dataset.navDirection = direction;

  return new Promise((resolve) => {
    const transition = document.startViewTransition(async () => {
      resolve();
      await navigation.complete;
    });
    transition.finished.finally(() => {
      delete document.documentElement.dataset.navDirection;
    });
  });
});
</script>

<ModeWatcher defaultMode="system" synchronousModeChanges={true} />
<DayThemeSync />
<TooltipProvider>
  {@render children()}
</TooltipProvider>
