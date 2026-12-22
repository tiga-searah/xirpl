<script lang="ts">
	import type { AuthUser } from '#lib/api/types.js';
	import * as Command from '#lib/components/ui/command/index.js';
	import { getUiContext } from '#lib/stores/ui.svelte.js';
	import { goto } from '$app/navigation';
	import { getVisibleNavGroups, QUICK_LINKS } from './nav-config.js';

	let { user }: { user: AuthUser } = $props();

	const ui = getUiContext();
	let groups = $derived(
		getVisibleNavGroups(user.role, user.effectivePermissions),
	);

	function handleKeydown(event: KeyboardEvent): void {
		if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
			event.preventDefault();
			ui.commandOpen = !ui.commandOpen;
		}
	}

	async function jump(href: string): Promise<void> {
		ui.commandOpen = false;
		await goto(href);
	}
</script>

<svelte:window onkeydown={handleKeydown} />

<Command.Dialog bind:open={ui.commandOpen}>
	<Command.Input placeholder="Buka halaman..." />
	<Command.List>
		<Command.Empty>Halaman tidak ditemukan.</Command.Empty>
		{#each groups as group (group.id)}
			<Command.Group heading={group.label}>
				{#each group.items as item (item.href)}
					<Command.Item
						value={`${group.label} ${item.label}`}
						onSelect={() => void jump(item.href)}
					>
						<item.icon stroke={2} />
						<span>{item.label}</span>
					</Command.Item>
				{/each}
			</Command.Group>
		{/each}
		<Command.Group heading="Akun">
			{#each QUICK_LINKS as item (item.href)}
				<Command.Item
					value={`Akun ${item.label}`}
					onSelect={() => void jump(item.href)}
				>
					<item.icon class="size-4" stroke={2} />
					<span>{item.label}</span>
				</Command.Item>
			{/each}
		</Command.Group>
	</Command.List>
</Command.Dialog>
