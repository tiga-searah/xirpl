<script lang="ts">
	import { cn } from '#lib/utils/cn.js';
	import OrgChartNode from './OrgChartNode.svelte';
	import type { StructureNode } from './tree.js';

	let {
		nodes = [],
		canManage = false,
		onEdit,
		onDelete,
	}: {
		nodes: StructureNode[];
		canManage?: boolean;
		onEdit: (node: StructureNode) => void;
		onDelete: (node: StructureNode) => void;
	} = $props();
</script>

{#snippet desktopBranch(node: StructureNode, depth: number)}
	{@const children = node.children ?? []}
	<div class="flex flex-col items-center">
		<OrgChartNode {node} {depth} {canManage} {onEdit} {onDelete} />

		{#if children.length > 0}
			<div class="bg-border h-6 w-0.5 shrink-0" aria-hidden="true"></div>
			<div class="flex items-start justify-center">
				{#each children as child, index (child.id)}
					<div class="relative flex flex-col items-center px-3 pt-6">
						{#if children.length > 1}
							<span
								aria-hidden="true"
								class={cn(
									'bg-border absolute top-0 h-0.5',
									index === 0
										? 'right-0 left-1/2'
										: index === children.length - 1
											? 'right-1/2 left-0'
											: 'inset-x-0',
								)}
							></span>
						{/if}
						<span
							aria-hidden="true"
							class="bg-border absolute top-0 left-1/2 h-6 w-0.5 -translate-x-1/2"
						></span>
						{@render desktopBranch(child, depth + 1)}
					</div>
				{/each}
			</div>
		{/if}
	</div>
{/snippet}

{#snippet mobileBranch(node: StructureNode, depth: number)}
	{@const children = node.children ?? []}
	<div class="flex flex-col gap-3">
		<OrgChartNode {node} {depth} {canManage} {onEdit} {onDelete} />

		{#if children.length > 0}
			<div class="border-border ml-5 flex flex-col gap-3 border-l-2 pl-4">
				{#each children as child (child.id)}
					<div class="relative">
						<span
							aria-hidden="true"
							class="bg-border absolute top-7 -left-4 h-0.5 w-4"
						></span>
						{@render mobileBranch(child, depth + 1)}
					</div>
				{/each}
			</div>
		{/if}
	</div>
{/snippet}

<!-- Desktop / tablet centered top-down org chart -->
<div class="hidden overflow-x-auto pb-4 md:block">
	<div
		class="mx-auto flex min-w-fit items-start justify-center gap-10 px-2 pt-1 pb-2"
	>
		{#each nodes as root (root.id)}
			{@render desktopBranch(root, 0)}
		{/each}
	</div>
</div>

<!-- Mobile readable vertical hierarchy -->
<div class="flex flex-col gap-6 pb-2 md:hidden">
	{#each nodes as root (root.id)}
		{@render mobileBranch(root, 0)}
	{/each}
</div>
