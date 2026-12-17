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

let { children } = $props();
</script>

<ModeWatcher defaultMode="system" synchronousModeChanges={true} />
<DayThemeSync />
<TooltipProvider>
  {@render children()}
</TooltipProvider>
