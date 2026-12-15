<script lang="ts">
import '@fontsource-variable/dm-sans';
import '@fontsource-variable/fredoka';
import '@fontsource/lexend/400.css';
import '@fontsource/lexend/700.css';
import '@fontsource/funnel-display/400.css';
import '@fontsource/funnel-display/700.css';
import '../app.css';
import { ModeWatcher } from 'mode-watcher';

let { children } = $props();
</script>

<ModeWatcher defaultMode="system" synchronousModeChanges={true} />
{@render children()}
