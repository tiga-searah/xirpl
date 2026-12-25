<script lang="ts">
	import ActiveIndicator from '#lib/components/shared/ActiveIndicator.svelte';

	let {
		container,
		activeKey,
		visible = $bindable(false),
		class: className,
	}: {
		container: HTMLElement | null;
		activeKey: string;
		visible?: boolean;
		class?: string;
	} = $props();
</script>

<ActiveIndicator
	{container}
	{activeKey}
	bind:visible
	activeSelector='[data-sidebar="menu-button"][data-active="true"], [data-sidebar="menu-sub-button"][data-active="true"]'
	itemSelector='[data-sidebar="menu-button"], [data-sidebar="menu-sub-button"]'
	class={className}
/>
