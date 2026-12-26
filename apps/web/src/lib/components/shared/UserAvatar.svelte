<script lang="ts">
	import * as Avatar from '#lib/components/ui/avatar/index.js';
	import { getFrameRingClass } from '#lib/features/profile/decorations.js';
	import { cn } from '#lib/utils/cn.js';
	import { getInitials } from '#lib/utils/format.js';

	const SIZE_CLASSES = {
		sm: 'size-8 text-xs',
		default: 'size-9 text-sm',
		lg: 'size-12 text-base',
		xl: 'size-20 text-2xl',
		'2xl': 'size-24 text-3xl sm:size-28',
	} as const;

	let {
		name,
		src = null,
		color = null,
		size = 'default',
		frameSlug = null,
		frameClass,
		class: className,
	}: {
		name: string;
		src?: string | null;
		color?: string | null;
		size?: 'sm' | 'default' | 'lg' | 'xl' | '2xl';
		frameSlug?: string | null;
		frameClass?: string;
		class?: string;
	} = $props();

	let initials = $derived(getInitials(name));
	let sizeClass = $derived(SIZE_CLASSES[size]);
	let resolvedFrameClass = $derived(frameClass ?? getFrameRingClass(frameSlug));
</script>

<Avatar.Root
	class={cn(
		'shrink-0 rounded-full border-2',
		sizeClass,
		resolvedFrameClass,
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
