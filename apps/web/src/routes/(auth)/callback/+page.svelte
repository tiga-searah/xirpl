<script lang="ts">
import { goto } from '$app/navigation';
import { page } from '$app/state';
import { safeTarget } from '#lib/features/auth/redirect.ts';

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

<h1 class="text-xl font-bold">Signin in{'.'.repeat(dots)}</h1>
