<script lang="ts">
	import {
		Combobox as ComboboxPrimitive,
		type Separator as SeparatorPrimitive,
	} from 'bits-ui';
	import { cn } from '#lib/utils/cn.js';

	let {
		ref = $bindable(null),
		class: className,
		...restProps
	}: SeparatorPrimitive.RootProps = $props();
</script>

<ComboboxPrimitive.Separator
	bind:ref
	data-slot="combobox-separator"
	class={cn('-mx-1 my-1 h-px bg-border', className)}
	{...restProps}
/>
