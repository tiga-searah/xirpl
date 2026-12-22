<script lang="ts">
	import IconLoader from '@tabler/icons-svelte-runes/icons/loader';
	import type { SVGAttributes } from 'svelte/elements';
	import { cn } from '#lib/utils/cn.js';

	let {
		class: className,
		role = 'status',
		// we add name, color, and stroke for compatibility with different icon libraries props.
		// only forward them when set, otherwise `stroke: undefined` overrides the icon's `currentColor`
		name,
		color,
		stroke,
		className: legacyClassName,
		'aria-label': ariaLabel = 'Memuat',
		...restProps
	}: SVGAttributes<SVGSVGElement> = $props();
</script>

<IconLoader
	{role}
	{...name != null ? { name } : {}}
	{...color != null ? { color } : {}}
	{...stroke != null ? { stroke } : {}}
	{...legacyClassName != null ? { className: legacyClassName } : {}}
	aria-label={ariaLabel}
	class={cn('size-4 animate-spin', className)}
	{...restProps}
/>
