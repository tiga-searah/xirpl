<script lang="ts">
	import { Combobox as ComboboxPrimitive } from 'bits-ui';
	import { cn } from '#lib/utils/cn.js';

	let {
		ref = $bindable(null),
		class: className,
		side = 'bottom',
		sideOffset = 6,
		align = 'start',
		alignOffset = 0,
		children,
		...restProps
	}: ComboboxPrimitive.ContentProps = $props();
</script>

<ComboboxPrimitive.Portal>
	<ComboboxPrimitive.Content
		bind:ref
		data-slot="combobox-content"
		{side}
		{sideOffset}
		{align}
		{alignOffset}
		class={cn(
			'elevation-1 border-border bg-popover text-popover-foreground data-open:animate-in data-closed:animate-out data-closed:fade-out-0 data-open:fade-in-0 data-closed:zoom-out-95 data-open:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 group/combobox-content z-50 max-h-(--bits-combobox-content-available-height) w-(--bits-combobox-anchor-width) min-w-[calc(var(--bits-combobox-anchor-width)+1.75rem)] origin-(--bits-combobox-content-transform-origin) overflow-hidden rounded-2xl duration-100',
			className,
		)}
		{...restProps}
	>
		{@render children?.()}
	</ComboboxPrimitive.Content>
</ComboboxPrimitive.Portal>
