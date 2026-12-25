<script lang="ts">
	import IconPencil from '@tabler/icons-svelte-runes/icons/pencil';
	import IconTrash from '@tabler/icons-svelte-runes/icons/trash';
	import UserAvatar from '#lib/components/shared/UserAvatar.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import { cn } from '#lib/utils/cn.js';
	import type { StructureNode } from './tree.js';

	let {
		node,
		depth = 0,
		canManage = false,
		onEdit,
		onDelete,
	}: {
		node: StructureNode;
		depth?: number;
		canManage?: boolean;
		onEdit: (node: StructureNode) => void;
		onDelete: (node: StructureNode) => void;
	} = $props();

	let isRoot = $derived(depth === 0);
	let isSecondary = $derived(depth === 1);
	let displayName = $derived(node.user?.displayName ?? 'Belum diisi');
</script>

<article
	class={cn(
		'group/org-node elevation-1 relative flex w-full min-w-0 items-center gap-3 rounded-2xl px-3.5 py-3 transition-colors sm:min-w-[220px] md:w-[236px] md:shrink-0',
		isRoot
			? 'border-brand/45 bg-brand-soft/65 [--ledge-color:color-mix(in_srgb,var(--brand)_32%,var(--ledge))] dark:bg-brand-soft/45'
			: isSecondary
				? 'border-brand/30 bg-card hover:bg-muted/40'
				: 'border-border bg-card hover:bg-muted/40',
	)}
>
	{#if node.user}
		<a
			href={`/users/${node.user.username}`}
			class="flex min-w-0 flex-1 items-center gap-3 rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
		>
			<UserAvatar
				name={displayName}
				src={node.user.avatarUrl}
				color={node.user.profileColor}
				size={isRoot ? 'lg' : 'default'}
			/>
			<div class="min-w-0 flex-1">
				<p
					class={cn(
						'truncate text-xs font-semibold',
						isRoot ? 'text-brand-ink' : 'text-brand-ink/90',
					)}
				>
					{node.title}
				</p>
				<p class="truncate text-sm font-semibold text-foreground">
					{displayName}
				</p>
				<p class="truncate text-xs text-muted-foreground">
					@{node.user.username}
				</p>
			</div>
		</a>
	{:else}
		<div class="flex min-w-0 flex-1 items-center gap-3">
			<UserAvatar
				name={node.title}
				src={null}
				color={null}
				size={isRoot ? 'lg' : 'default'}
			/>
			<div class="min-w-0 flex-1">
				<p class="truncate text-xs font-semibold text-brand-ink">
					{node.title}
				</p>
				<p class="truncate text-sm font-medium italic text-muted-foreground">
					Belum diisi
				</p>
			</div>
		</div>
	{/if}

	{#if canManage}
		<div
			class="flex shrink-0 flex-col items-center gap-0.5 md:opacity-75 md:transition-opacity md:group-hover/org-node:opacity-100 md:group-focus-within/org-node:opacity-100"
		>
			<Tooltip.Root>
				<Tooltip.Trigger>
					{#snippet child({ props })}
						<Button
							{...props}
							type="button"
							variant="ghost"
							size="icon-xs"
							aria-label={`Edit jabatan ${node.title}`}
							onclick={(event) => {
								event.preventDefault();
								event.stopPropagation();
								onEdit(node);
							}}
						>
							<IconPencil stroke={2} />
						</Button>
					{/snippet}
				</Tooltip.Trigger>
				<Tooltip.Content>Edit jabatan</Tooltip.Content>
			</Tooltip.Root>
			<Tooltip.Root>
				<Tooltip.Trigger>
					{#snippet child({ props })}
						<Button
							{...props}
							type="button"
							variant="ghost"
							size="icon-xs"
							aria-label={`Hapus jabatan ${node.title}`}
							onclick={(event) => {
								event.preventDefault();
								event.stopPropagation();
								onDelete(node);
							}}
						>
							<IconTrash stroke={2} />
						</Button>
					{/snippet}
				</Tooltip.Trigger>
				<Tooltip.Content>Hapus jabatan</Tooltip.Content>
			</Tooltip.Root>
		</div>
	{/if}
</article>
