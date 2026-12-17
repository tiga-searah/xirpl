<script lang="ts">
import { getDayTheme } from '#lib/day-theme.ts';

$effect(() => {
  const apply = () => {
    delete document.documentElement.dataset.appTheme;
    document.documentElement.dataset.dayTheme = getDayTheme();
  };
  apply();
  const timer = setInterval(apply, 60_000);
  window.addEventListener('day-theme-change', apply);
  window.addEventListener('storage', apply);
  return () => {
    clearInterval(timer);
    window.removeEventListener('day-theme-change', apply);
    window.removeEventListener('storage', apply);
  };
});
</script>
