<script lang="ts">
	import type {
		HTMLInputAttributes,
		HTMLInputTypeAttribute,
	} from 'svelte/elements';
	import { cn, type WithElementRef } from '#lib/utils/cn.js';

	type InputType = Exclude<HTMLInputTypeAttribute, 'file'>;

	type Props = WithElementRef<
		Omit<HTMLInputAttributes, 'type'> &
			(
				| { type: 'file'; files?: FileList | null }
				| { type?: InputType; files?: undefined }
			)
	>;

	let {
		ref = $bindable(null),
		value = $bindable(),
		type,
		files = $bindable(),
		class: className,
		'data-slot': dataSlot = 'input',
		...restProps
	}: Props = $props();
</script>

{#if type === 'file'}
	<input
		bind:this={ref}
		data-slot={dataSlot}
		class={cn(
			'elevation-0 border-input bg-card focus-visible:border-brand focus-visible:ring-brand/25 aria-invalid:ring-danger/25 aria-invalid:border-danger disabled:bg-muted h-10 rounded-xl px-3 py-1.5 text-sm font-medium transition-colors file:h-6 file:text-sm file:font-medium focus-visible:ring-3 aria-invalid:ring-3 w-full min-w-0 outline-none file:inline-flex file:border-0 file:bg-transparent file:text-foreground placeholder:text-muted-foreground disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50',
			className,
		)}
		type="file"
		bind:files
		bind:value
		{...restProps}
	>
{:else}
	<input
		bind:this={ref}
		data-slot={dataSlot}
		class={cn(
			'elevation-0 border-input bg-card focus-visible:border-brand focus-visible:ring-brand/25 aria-invalid:ring-danger/25 aria-invalid:border-danger disabled:bg-muted h-10 rounded-xl px-3 py-1.5 text-sm font-medium transition-colors file:h-6 file:text-sm file:font-medium focus-visible:ring-3 aria-invalid:ring-3 w-full min-w-0 outline-none file:inline-flex file:border-0 file:bg-transparent file:text-foreground placeholder:text-muted-foreground disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50',
			className,
		)}
		{type}
		bind:value
		{...restProps}
	>
{/if}
