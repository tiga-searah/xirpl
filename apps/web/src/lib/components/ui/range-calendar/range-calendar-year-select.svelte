<script lang="ts">
	import { RangeCalendar as RangeCalendarPrimitive } from 'bits-ui';
	import * as Select from '#lib/components/ui/select/index.js';
	import { cn, type WithoutChildrenOrChild } from '#lib/utils/cn.js';

	let {
		ref = $bindable(null),
		class: className,
		value,
		onchange,
		...restProps
	}: WithoutChildrenOrChild<RangeCalendarPrimitive.YearSelectProps> = $props();
</script>

<RangeCalendarPrimitive.YearSelect bind:ref {...restProps}>
	{#snippet child({ props, yearItems, selectedYearItem })}
		<Select.Root
			type="single"
			value={String(value ?? selectedYearItem?.value ?? '')}
			onValueChange={(nextVal) => {
				if (!nextVal) return;
				const synthetic = {
					currentTarget: { value: nextVal },
					target: { value: nextVal },
				} as unknown as Event & {
					currentTarget: EventTarget & HTMLSelectElement;
				};
				(props.onchange as ((e: typeof synthetic) => void) | undefined)?.(
					synthetic,
				);
				onchange?.(synthetic);
			}}
		>
			<Select.Trigger
				size="sm"
				aria-label={props['aria-label'] as string | undefined}
				class={cn(
					'h-(--cell-size) gap-1 rounded-md border-input bg-card ps-2 pe-1.5 text-sm font-medium shadow-xs',
					className,
				)}
			>
				{yearItems.find((item) => item.value === value)?.label ||
					selectedYearItem?.label ||
					value}
			</Select.Trigger>
			<Select.Content
				align="start"
				sideOffset={6}
				portalProps={{ disabled: true }}
				class="z-60 max-h-60 min-w-24"
			>
				<Select.Group>
					{#each yearItems as yearItem (yearItem.value)}
						<Select.Item value={String(yearItem.value)} label={yearItem.label}>
							{yearItem.label}
						</Select.Item>
					{/each}
				</Select.Group>
			</Select.Content>
		</Select.Root>
	{/snippet}
</RangeCalendarPrimitive.YearSelect>
