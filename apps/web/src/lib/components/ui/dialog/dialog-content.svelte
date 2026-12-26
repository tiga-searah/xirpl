<script lang="ts">
	import IconX from '@tabler/icons-svelte-runes/icons/x';
	import { Dialog as DialogPrimitive } from 'bits-ui';
	import type { ComponentProps, Snippet } from 'svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import { cn, type WithoutChildrenOrChild } from '#lib/utils/cn.js';
	import DialogOverlay from './dialog-overlay.svelte';
	import DialogPortal from './dialog-portal.svelte';

	let {
		ref = $bindable(null),
		class: className,
		portalProps,
		children,
		showCloseButton = true,
		...restProps
	}: WithoutChildrenOrChild<DialogPrimitive.ContentProps> & {
		portalProps?: WithoutChildrenOrChild<ComponentProps<typeof DialogPortal>>;
		children: Snippet;
		showCloseButton?: boolean;
	} = $props();
</script>

<DialogPortal {...portalProps}>
	<DialogOverlay />
	<DialogPrimitive.Content
		bind:ref
		data-slot="dialog-content"
		class={cn(
			'elevation-1 border-border bg-popover text-popover-foreground data-open:animate-in data-closed:animate-out data-closed:fade-out-0 data-open:fade-in-0 data-open:slide-in-from-bottom data-closed:slide-out-to-bottom fixed inset-x-0 bottom-0 z-50 flex max-h-[85svh] w-full max-w-full flex-col gap-0 overflow-hidden rounded-t-3xl rounded-b-none p-0 text-sm duration-300 data-closed:duration-200 ease-out outline-none sm:inset-x-auto sm:top-1/2 sm:bottom-auto sm:left-1/2 sm:max-h-[90svh] sm:max-w-md sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-3xl sm:data-open:slide-in-from-bottom-0 sm:data-closed:slide-out-to-bottom-0 sm:data-closed:zoom-out-95 sm:data-open:zoom-in-95',
			className,
		)}
		{...restProps}
	>
		<div
			class="flex shrink-0 justify-center pt-2.5 pb-1 sm:hidden"
			aria-hidden="true"
		>
			<span class="h-1 w-9 rounded-full bg-border"></span>
		</div>
		{#if showCloseButton}
			<DialogPrimitive.Close data-slot="dialog-close">
				{#snippet child({ props })}
					<Button
						variant="ghost"
						class="absolute top-3 right-3 z-20"
						size="icon-sm"
						{...props}
					>
						<IconX />
						<span class="sr-only">Tutup</span>
					</Button>
				{/snippet}
			</DialogPrimitive.Close>
		{/if}
		<div
			class="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 pt-4 pb-[calc(1.25rem+var(--safe-bottom))] sm:pt-5 sm:pb-5"
		>
			{@render children?.()}
		</div>
	</DialogPrimitive.Content>
</DialogPortal>
