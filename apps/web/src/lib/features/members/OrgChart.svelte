<script lang="ts">
	import { cn } from '#lib/utils/cn.js';
	import OrgChartNode from './OrgChartNode.svelte';
	import { buildOrgTiers, type StructureNode } from './tree.js';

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

	let tiers = $derived(buildOrgTiers(nodes));
</script>

<!-- Desktop (lg+): Centered top-down peer rows with bus-bar & stem connectors -->
<div class="hidden overflow-x-auto pb-4 lg:block">
	<div class="mx-auto flex min-w-fit flex-col items-center px-2 pt-1 pb-2">
		{#each tiers as tier, tierIndex (tier.id)}
			{const isFirst = $derived(tierIndex === 0)}
			{const isLast = $derived(tierIndex === tiers.length - 1)}
			{const isPeerRow = $derived(tier.nodes.length > 1)}

			<div class="flex flex-col items-center">
				<div class="flex items-start justify-center">
					{#each tier.nodes as node, nodeIndex (node.id)}
						<div
							class={cn(
								'relative flex flex-col items-center px-3',
								!isFirst && isPeerRow && 'pt-6',
								!isLast && isPeerRow && 'pb-6',
							)}
						>
							{#if !isFirst && isPeerRow}
								<span
									aria-hidden="true"
									class={cn(
										'bg-border absolute top-0 h-0.5',
										nodeIndex === 0
											? 'right-0 left-1/2'
											: nodeIndex === tier.nodes.length - 1
												? 'right-1/2 left-0'
												: 'inset-x-0',
									)}
								></span>
								<span
									aria-hidden="true"
									class="bg-border absolute top-0 left-1/2 h-6 w-0.5 -translate-x-1/2"
								></span>
							{/if}

							<OrgChartNode
								{node}
								depth={tier.depth}
								{canManage}
								{onEdit}
								{onDelete}
							/>

							{#if !isLast && isPeerRow}
								<span
									aria-hidden="true"
									class="bg-border absolute bottom-0 left-1/2 h-6 w-0.5 -translate-x-1/2"
								></span>
								<span
									aria-hidden="true"
									class={cn(
										'bg-border absolute bottom-0 h-0.5',
										nodeIndex === 0
											? 'right-0 left-1/2'
											: nodeIndex === tier.nodes.length - 1
												? 'right-1/2 left-0'
												: 'inset-x-0',
									)}
								></span>
							{/if}
						</div>
					{/each}
				</div>
			</div>

			{#if !isLast}
				<div class="bg-border h-7 w-0.5 shrink-0" aria-hidden="true"></div>
			{/if}
		{/each}
	</div>
</div>

<!-- Tablet (md–lg): Balanced wrapped rows with centered tier connectors -->
<div class="hidden flex-col items-center pb-3 md:flex lg:hidden">
	{#each tiers as tier, tierIndex (tier.id)}
		{const isLast = $derived(tierIndex === tiers.length - 1)}
		<div class="flex w-full flex-col items-center">
			<div
				class={cn(
					'flex w-full flex-wrap items-stretch justify-center gap-3',
					tier.nodes.length === 1 && 'max-w-[280px]',
				)}
			>
				{#each tier.nodes as node (node.id)}
					<div class="flex w-[240px] shrink-0">
						<OrgChartNode
							{node}
							depth={tier.depth}
							{canManage}
							{onEdit}
							{onDelete}
						/>
					</div>
				{/each}
			</div>
		</div>

		{#if !isLast}
			<div class="bg-border my-1 h-7 w-0.5 shrink-0" aria-hidden="true"></div>
		{/if}
	{/each}
</div>

<!-- Mobile (<md): Vertical stacked hierarchy per level with connecting rail -->
<div class="flex flex-col pb-2 md:hidden">
	{#each tiers as tier, tierIndex (tier.id)}
		{const isLast = $derived(tierIndex === tiers.length - 1)}
		<div class="flex flex-col gap-2.5">
			<div class="border-border ml-3 flex flex-col gap-2.5 border-l-2 pl-3.5">
				{#each tier.nodes as node (node.id)}
					<div class="relative">
						<span
							aria-hidden="true"
							class="bg-border absolute top-7 -left-3.5 h-0.5 w-3.5"
						></span>
						<OrgChartNode
							{node}
							depth={tier.depth}
							{canManage}
							{onEdit}
							{onDelete}
						/>
					</div>
				{/each}
			</div>
		</div>

		{#if !isLast}
			<div class="bg-border ml-3 h-5 w-0.5" aria-hidden="true"></div>
		{/if}
	{/each}
</div>
