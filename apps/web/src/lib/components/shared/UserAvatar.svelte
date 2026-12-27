<script lang="ts">
	import * as Avatar from '#lib/components/ui/avatar/index.js';
	import { getFrameRingClass } from '#lib/features/profile/decorations.js';
	import { cn } from '#lib/utils/cn.js';

	const AVATAR_COLORS = [
		'#2563eb',
		'#059669',
		'#d97706',
		'#dc2626',
		'#7c3aed',
		'#0891b2',
		'#db2777',
		'#4f46e5',
		'#0d9488',
		'#ea580c',
		'#65a30d',
		'#9333ea',
		'#0284c7',
		'#e11d48',
	] as const;

	function getAvatarInitial(name: string) {
		const trimmed = name.trim();
		return trimmed ? trimmed.charAt(0).toUpperCase() : '?';
	}

	function getAvatarColor(name: string) {
		const normalized = name.trim().toLowerCase();
		if (!normalized) return AVATAR_COLORS[0];
		let hash = 0;
		for (let i = 0; i < normalized.length; i++) {
			hash = (hash * 31 + normalized.charCodeAt(i)) >>> 0;
		}
		return AVATAR_COLORS[hash % AVATAR_COLORS.length];
	}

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

	let initial = $derived(getAvatarInitial(name));
	let fallbackColor = $derived(color ?? getAvatarColor(name));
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
		class="font-display font-semibold text-white"
		style={`background-color: ${fallbackColor}; color: #ffffff;`}
	>
		{initial}
	</Avatar.Fallback>
</Avatar.Root>
