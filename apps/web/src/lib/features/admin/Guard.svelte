<script lang="ts">
import type { Snippet } from 'svelte';
import LayoutGuard from '#lib/components/layout/Guard.svelte';

let {
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: Snippet;
} = $props();
</script>

<LayoutGuard {title} {body} {action} />
