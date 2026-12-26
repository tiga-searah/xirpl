<script lang="ts">
	import IconEye from '@tabler/icons-svelte-runes/icons/eye';
	import IconEyeOff from '@tabler/icons-svelte-runes/icons/eye-off';
	import * as InputGroup from '#lib/components/ui/input-group/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import { cn } from '#lib/utils/cn.js';

	let {
		value = $bindable(''),
		id,
		name,
		autocomplete,
		placeholder = '••••••••',
		minlength,
		required = false,
		disabled = false,
		ariaInvalid,
		class: className,
	}: {
		value?: string;
		id?: string;
		name?: string;
		autocomplete?: HTMLInputElement['autocomplete'];
		placeholder?: string;
		minlength?: number;
		required?: boolean;
		disabled?: boolean;
		ariaInvalid?: boolean;
		class?: string;
	} = $props();

	let visible = $state(false);
</script>

<InputGroup.Root
	class={cn('h-10 overflow-hidden rounded-xl border-2', className)}
>
	<InputGroup.Input
		{id}
		{name}
		type={visible ? 'text' : 'password'}
		{autocomplete}
		{placeholder}
		{minlength}
		{required}
		{disabled}
		aria-invalid={ariaInvalid ? true : undefined}
		bind:value
	/>
	<InputGroup.Addon align="inline-end">
		<Tooltip.Root>
			<Tooltip.Trigger>
				{#snippet child({ props })}
					<InputGroup.Button
						{...props}
						type="button"
						size="icon-xs"
						{disabled}
						aria-label={visible
							? 'Sembunyikan kata sandi'
							: 'Tampilkan kata sandi'}
						onclick={() => (visible = !visible)}
					>
						{#if visible}
							<IconEyeOff stroke={2} />
						{:else}
							<IconEye stroke={2} />
						{/if}
					</InputGroup.Button>
				{/snippet}
			</Tooltip.Trigger>
			<Tooltip.Content>
				{visible ? 'Sembunyikan' : 'Tampilkan'}
			</Tooltip.Content>
		</Tooltip.Root>
	</InputGroup.Addon>
</InputGroup.Root>
