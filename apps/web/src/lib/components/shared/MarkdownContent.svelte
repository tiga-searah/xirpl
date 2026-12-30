<script lang="ts">
	import { cn } from '#lib/utils/cn.js';
	import { renderSafeMarkdown } from './markdown.js';

	let {
		content,
		size = 'sm',
		class: className,
	}: {
		content: string;
		size?: 'sm' | 'base';
		class?: string;
	} = $props();

	let html = $derived(renderSafeMarkdown(content));
</script>

<div
	class={cn(
		'prose dark:prose-invert max-w-none wrap-break-word text-foreground/90 prose-a:text-brand-ink prose-p:my-1.5 prose-ul:my-1.5 prose-ol:my-1.5 prose-li:my-0.5',
		size === 'base' ? 'prose-base' : 'prose-sm',
		className,
	)}
>
	<!-- eslint-disable-next-line svelte/no-at-html-tags -->
	{@html html}
</div>
