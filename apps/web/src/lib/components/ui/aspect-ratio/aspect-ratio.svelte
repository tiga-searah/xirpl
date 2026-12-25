<script lang="ts">
	import { AspectRatio as AspectRatioPrimitive } from 'bits-ui';

	let {
		ref = $bindable(null),
		children,
		...restProps
	}: AspectRatioPrimitive.RootProps = $props();
</script>

<AspectRatioPrimitive.Root bind:ref data-slot="aspect-ratio" {...restProps}>
	{@render children?.()}
</AspectRatioPrimitive.Root>
