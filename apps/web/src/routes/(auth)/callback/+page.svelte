<script lang="ts">
import { safeTarget } from '#lib/features/auth/redirect.ts';
import { goto } from '$app/navigation';
import { page } from '$app/state';

let dots = $state(0);

$effect(() => {
  const loop = setInterval(() => {
    dots = (dots + 1) % 4;
  }, 500);
  const to = safeTarget(
    page.url.searchParams.get('redirect'),
    window.location.origin,
  );
  if (/^https?:\/\//i.test(to)) {
    window.location.replace(to);
  } else {
    void goto(to, { replaceState: true });
  }
  return () => {
    clearInterval(loop);
  };
});
</script>

<h1 class="text-xl font-semibold">Signing in{'.'.repeat(dots)}</h1>
