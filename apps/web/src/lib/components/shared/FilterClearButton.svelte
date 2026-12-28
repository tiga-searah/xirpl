<script lang="ts">
	import IconX from '@tabler/icons-svelte-runes/icons/x';
	import { cn } from '#lib/utils/cn.js';

	let {
		label = 'Reset filter',
		onclick,
		class: className,
	}: {
		label?: string;
		onclick: () => void;
		class?: string;
	} = $props();
</script>

<button
	type="button"
	{onclick}
	aria-label={label}
	title={label}
	class={cn(
		'inline-flex size-9.5 shrink-0 cursor-pointer items-center justify-center rounded-full border border-danger/45 bg-danger-soft/35 text-danger-ink transition-colors hover:bg-danger-soft/65 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
		className,
	)}
>
	<IconX class="size-4.5" stroke={2.5} />
</button>
