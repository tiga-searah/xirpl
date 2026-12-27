<script lang="ts">
	import { cn } from '#lib/utils/cn.js';
	import OrgChartNode from './OrgChartNode.svelte';
	import {
		buildOrgTiers,
		groupAdministrasiColumns,
		type StructureNode,
	} from './tree.js';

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

<!-- Centered top-down hierarchy chart; horizontally scrollable on narrow screens -->
<div class="-mx-4 overflow-x-auto touch-pan-x px-4 pb-4 sm:mx-0 sm:px-0">
	<div class="mx-auto flex min-w-fit flex-col items-center px-2 pt-1 pb-2">
		{#each tiers as tier, tierIndex (tier.id)}
			{const isFirst = $derived(tierIndex === 0)}
			{const isLast = $derived(tierIndex === tiers.length - 1)}
			{const isPeerRow = $derived(tier.nodes.length > 1)}

			<div class="flex flex-col items-center">
				{#if tier.id === 'administrasi'}
					{const columns = $derived(groupAdministrasiColumns(tier.nodes))}
					{const isMultiCol = $derived(columns.length > 1)}
					<div class="flex items-start justify-center">
						{#each columns as column, colIndex (column.id)}
							<div
								class={cn(
									'relative flex flex-col items-center px-3',
									!isFirst && isMultiCol && 'pt-6',
								)}
							>
								{#if !isFirst && isMultiCol}
									<span
										aria-hidden="true"
										class={cn(
											'bg-border absolute top-0 h-0.5',
											colIndex === 0
												? 'right-0 left-1/2'
												: colIndex === columns.length - 1
													? 'right-1/2 left-0'
													: 'inset-x-0',
										)}
									></span>
									<span
										aria-hidden="true"
										class="bg-border absolute top-0 left-1/2 h-6 w-0.5 -translate-x-1/2"
									></span>
								{/if}

								<div class="flex flex-col items-center">
									{#each column.nodes as node, nodeIndex (node.id)}
										<OrgChartNode
											{node}
											depth={tier.depth}
											{canManage}
											{onEdit}
											{onDelete}
										/>
										{#if nodeIndex < column.nodes.length - 1}
											<div
												class="bg-border h-5 w-0.5 shrink-0"
												aria-hidden="true"
											></div>
										{/if}
									{/each}
								</div>
							</div>
						{/each}
					</div>
				{:else}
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
				{/if}
			</div>

			{#if !isLast}
				<div class="bg-border h-7 w-0.5 shrink-0" aria-hidden="true"></div>
			{/if}
		{/each}
	</div>
</div>
