<script lang="ts">
	import IconInfoCircle from '@tabler/icons-svelte-runes/icons/info-circle';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';

	let {
		label,
		text,
	}: {
		label: string;
		text: string;
	} = $props();

	let open = $state(false);
</script>

<Tooltip.Root bind:open disableCloseOnTriggerClick>
	<Tooltip.Trigger>
		{#snippet child({ props })}
			<button
				{...props}
				type="button"
				aria-label={`Info: ${label}`}
				onclick={(e) => {
					(props.onclick as ((ev: MouseEvent) => void) | undefined)?.(e);
					open = !open;
				}}
				class="text-muted-foreground hover:text-foreground inline-flex shrink-0 cursor-pointer items-center justify-center self-center leading-none transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
			>
				<IconInfoCircle class="size-5" stroke={1.75} />
			</button>
		{/snippet}
	</Tooltip.Trigger>
	<Tooltip.Content side="top" class="max-w-64 leading-relaxed">
		{text}
	</Tooltip.Content>
</Tooltip.Root>
