<script lang="ts">
	import { Calendar as CalendarPrimitive } from 'bits-ui';
	import { cn } from '#lib/utils/cn.js';

	let {
		ref = $bindable(null),
		class: className,
		...restProps
	}: CalendarPrimitive.DayProps = $props();
</script>

<CalendarPrimitive.Day
	bind:ref
	class={cn(
		'flex size-(--cell-size) flex-col items-center justify-center gap-1 rounded-(--cell-radius) p-0 leading-none font-semibold whitespace-nowrap select-none',
		'[&:last-child[data-selected=true]_button]:rounded-r-(--cell-radius)',
		'not-data-selected:hover:bg-accent/60 not-data-selected:hover:text-accent-foreground',
		'[&[data-today]:not([data-selected])]:bg-brand-soft [&[data-today]:not([data-selected])]:text-brand-ink [&[data-today][data-disabled]]:text-muted-foreground',
		'data-selected:bg-brand data-selected:text-brand-fg data-selected:hover:text-brand-fg',
		'[&[data-outside-month]:not([data-selected])]:text-muted-foreground [&[data-outside-month]:not([data-selected])]:hover:text-accent-foreground',
		'data-disabled:pointer-events-none data-disabled:text-muted-foreground data-disabled:opacity-50',
		'data-unavailable:text-muted-foreground data-unavailable:line-through',
		'focus:relative focus:border-ring focus:ring-ring/50',
		'[&>span]:text-xs [&>span]:opacity-70',
		className,
	)}
	{...restProps}
/>
