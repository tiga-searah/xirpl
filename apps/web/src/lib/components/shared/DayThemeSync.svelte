<script lang="ts">
import { getDayTheme } from '#lib/day-theme.ts';

$effect(() => {
  const apply = () => {
    document.documentElement.dataset.dayTheme = getDayTheme();
  };
  apply();
  const timer = setInterval(apply, 60_000);
  return () => clearInterval(timer);
});
</script>
