<script lang="ts">
	import type { Component } from 'svelte';
	import * as Command from '#lib/components/ui/command/index.js';

	export interface SearchableItem {
		id: string;
		title: string;
		subtitle?: string;
		href: string;
		haystack: string;
	}

	let {
		heading,
		valuePrefix,
		items,
		icon: Icon,
		onSelect,
	}: {
		heading: string;
		valuePrefix: string;
		items: SearchableItem[];
		icon: Component<{ stroke?: number }>;
		onSelect: (href: string) => void;
	} = $props();
</script>

{#if items.length > 0}
	<Command.Group {heading}>
		{#each items as item (item.id)}
			<Command.Item
				value={`${valuePrefix}:${item.id}`}
				onSelect={() => onSelect(item.href)}
			>
				<Icon stroke={2} />
				<div class="flex min-w-0 flex-1 flex-col">
					<span class="truncate">{item.title}</span>
					{#if item.subtitle}
						<span class="text-muted-foreground truncate text-xs">
							{item.subtitle}
						</span>
					{/if}
				</div>
			</Command.Item>
		{/each}
	</Command.Group>
{/if}
