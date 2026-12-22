<script lang="ts">
	import * as Avatar from '#lib/components/ui/avatar/index.js';
	import { cn } from '#lib/utils/cn.js';
	import { getInitials } from '#lib/utils/format.js';

	let {
		name,
		src = null,
		color = null,
		size = 'default',
		class: className,
	}: {
		name: string;
		src?: string | null;
		color?: string | null;
		size?: 'sm' | 'default' | 'lg';
		class?: string;
	} = $props();

	let initials = $derived(getInitials(name));
	let sizeClass = $derived(
		size === 'sm'
			? 'size-8 text-xs'
			: size === 'lg'
				? 'size-12 text-base'
				: 'size-9 text-sm',
	);
</script>

<Avatar.Root
	class={cn(
		'border-border shrink-0 rounded-full border-2',
		sizeClass,
		className,
	)}
>
	{#if src}
		<Avatar.Image {src} alt={name} class="object-cover" />
	{/if}
	<Avatar.Fallback
		class="font-display bg-brand-soft text-brand-ink font-semibold"
		style={color ? `background-color: ${color}; color: #ffffff;` : undefined}
	>
		{initials}
	</Avatar.Fallback>
</Avatar.Root>
