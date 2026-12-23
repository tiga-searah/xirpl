<script lang="ts">
	import IconChevronRight from '@tabler/icons-svelte-runes/icons/chevron-right';
	import { Calendar as CalendarPrimitive } from 'bits-ui';
	import {
		type ButtonVariant,
		buttonVariants,
	} from '#lib/components/ui/button/index.js';
	import { cn } from '#lib/utils/cn.js';

	let {
		ref = $bindable(null),
		class: className,
		children,
		variant = 'ghost',
		...restProps
	}: CalendarPrimitive.NextButtonProps & {
		variant?: ButtonVariant;
	} = $props();
</script>

{#snippet Fallback()}
	<IconChevronRight class="cn-rtl-flip" stroke={2} />
{/snippet}

<CalendarPrimitive.NextButton
	bind:ref
	class={cn(
		buttonVariants({ variant }),
		'size-(--cell-size) bg-transparent p-0 select-none disabled:opacity-50',
		'rtl:rotate-180',
		className,
	)}
	{...restProps}
>
	{#if children}
		{@render children?.()}
	{:else}
		{@render Fallback()}
	{/if}
</CalendarPrimitive.NextButton>
