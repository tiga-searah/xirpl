<script lang="ts">
	import type { Treaty } from '@elysia/eden';
	import IconPencil from '@tabler/icons-svelte-runes/icons/pencil';
	import IconPlus from '@tabler/icons-svelte-runes/icons/plus';
	import IconRestore from '@tabler/icons-svelte-runes/icons/restore';
	import IconTrash from '@tabler/icons-svelte-runes/icons/trash';
	import IconUsers from '@tabler/icons-svelte-runes/icons/users';
	import type { api } from '#lib/api/client.js';
	import SectionHeader from '#lib/components/shared/SectionHeader.svelte';
	import UserAvatar from '#lib/components/shared/UserAvatar.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Checkbox } from '#lib/components/ui/checkbox/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import { cn } from '#lib/utils/cn.js';

	type MemberItem = Treaty.Data<typeof api.users.get>['data'][number];

	let {
		members,
		loading,
		error,
		search = $bindable(''),
		includeDeleted = $bindable(false),
		currentUserId,
		canListAdmin,
		canCreateUser,
		canUpdateUser,
		canDeleteUser,
		onRetry,
		onIncludeDeletedChange,
		onAdd,
		onEdit,
		onRestore,
		onRequestDelete,
	}: {
		members: MemberItem[];
		loading: boolean;
		error: string | null;
		search: string;
		includeDeleted: boolean;
		currentUserId: string | undefined;
		canListAdmin: boolean;
		canCreateUser: boolean;
		canUpdateUser: boolean;
		canDeleteUser: boolean;
		onRetry: () => void;
		onIncludeDeletedChange: () => void;
		onAdd: () => void;
		onEdit: (member: MemberItem) => void;
		onRestore: (member: MemberItem) => void;
		onRequestDelete: (member: MemberItem) => void;
	} = $props();

	let filteredMembers = $derived.by(() => {
		const keyword = search.trim().toLowerCase();
		if (!keyword) return members;
		return members.filter(
			(item) =>
				item.displayName.toLowerCase().includes(keyword) ||
				item.username.toLowerCase().includes(keyword) ||
				(item.nis?.toLowerCase().includes(keyword) ?? false) ||
				item.positions.some((p) => p.title.toLowerCase().includes(keyword)),
		);
	});
</script>

<section class="flex flex-col gap-4">
	<div class="flex flex-wrap items-center justify-between gap-3">
		<SectionHeader
			title="Semua Anggota"
			desc={`${members.length} anggota terdaftar di kelas.`}
		/>
		<div class="flex w-full flex-wrap items-center gap-3 sm:w-auto">
			{#if canListAdmin}
				<label
					for="members-include-deleted"
					class="flex cursor-pointer items-center gap-2 text-xs font-semibold text-muted-foreground"
				>
					<Checkbox
						id="members-include-deleted"
						bind:checked={includeDeleted}
						onCheckedChange={onIncludeDeletedChange}
					/>
					Tampilkan nonaktif
				</label>
			{/if}
			<Input
				type="search"
				bind:value={search}
				placeholder="Cari nama, username, atau NIS..."
				class="w-full sm:w-60"
			/>
			{#if canCreateUser}
				<Button size="sm" class="hidden md:inline-flex" onclick={onAdd}>
					<IconPlus data-icon="inline-start" stroke={1.75} />
					Tambah
				</Button>
			{/if}
		</div>
	</div>

	{#if error}
		<Alert.Root variant="destructive">
			<Alert.Description
				class="flex flex-wrap items-center justify-between gap-2"
			>
				<span>{error}</span>
				<Button variant="outline" size="sm" onclick={onRetry}>Coba lagi</Button>
			</Alert.Description>
		</Alert.Root>
	{:else if loading && members.length === 0}
		<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
			<Skeleton class="h-16 w-full rounded-xl" />
			<Skeleton class="h-16 w-full rounded-xl" />
			<Skeleton class="h-16 w-full rounded-xl" />
			<Skeleton class="h-16 w-full rounded-xl" />
			<Skeleton class="h-16 w-full rounded-xl" />
			<Skeleton class="h-16 w-full rounded-xl" />
		</div>
	{:else if filteredMembers.length === 0}
		<Empty.Root class="border-y border-dashed border-border py-10">
			<Empty.Header>
				<Empty.Media variant="icon"><IconUsers /></Empty.Media>
				<Empty.Title>Anggota tidak ditemukan</Empty.Title>
			</Empty.Header>
		</Empty.Root>
	{:else}
		<div class="grid border-y border-border sm:grid-cols-2 lg:grid-cols-3">
			{#each filteredMembers as member (member.id)}
				<div
					class={cn(
						'flex items-center gap-3 border-b border-border/70 px-4 py-3 transition-colors hover:bg-muted/35 sm:odd:border-r sm:odd:border-border/70 lg:odd:border-r-0 lg:not-[:nth-child(3n)]:border-r lg:not-[:nth-child(3n)]:border-border/70',
						member.deletedAt && 'opacity-65',
					)}
				>
					<a
						href={`/u/${member.username}`}
						class="flex min-w-0 flex-1 items-center gap-3"
					>
						<UserAvatar
							name={member.displayName}
							src={member.avatarUrl}
							size="default"
						/>
						<div class="min-w-0 flex-1">
							<div class="flex items-center gap-1.5">
								<p class="truncate text-sm font-semibold text-foreground">
									{member.displayName}
								</p>
								{#if member.deletedAt}
									<span class="shrink-0 text-xs font-medium text-danger-ink">
										Nonaktif
									</span>
								{/if}
							</div>
							<p class="truncate text-xs text-muted-foreground">
								@{member.username}
								{#if member.positions[0]}
									· {member.positions[0].title}
								{/if}
							</p>
						</div>
					</a>

					<div class="flex shrink-0 items-center gap-1">
						{#if typeof member.xp === 'number' &&
							!canUpdateUser &&
							!canDeleteUser}
							<span
								class="text-xs font-semibold text-muted-foreground tabular-nums"
							>
								{member.xp} XP
							</span>
						{/if}
						{#if canUpdateUser}
							<Tooltip.Root>
								<Tooltip.Trigger>
									{#snippet child({ props })}
										<Button
											{...props}
											type="button"
											variant="ghost"
											size="icon-sm"
											aria-label="Edit anggota"
											onclick={() => onEdit(member)}
										>
											<IconPencil />
										</Button>
									{/snippet}
								</Tooltip.Trigger>
								<Tooltip.Content>Edit anggota</Tooltip.Content>
							</Tooltip.Root>
						{/if}
						{#if member.deletedAt && canUpdateUser}
							<Tooltip.Root>
								<Tooltip.Trigger>
									{#snippet child({ props })}
										<Button
											{...props}
											type="button"
											variant="ghost"
											size="icon-sm"
											aria-label="Aktifkan kembali"
											onclick={() => onRestore(member)}
										>
											<IconRestore />
										</Button>
									{/snippet}
								</Tooltip.Trigger>
								<Tooltip.Content>Aktifkan kembali</Tooltip.Content>
							</Tooltip.Root>
						{:else if !member.deletedAt &&
							canDeleteUser &&
							currentUserId !== member.id}
							<Tooltip.Root>
								<Tooltip.Trigger>
									{#snippet child({ props })}
										<Button
											{...props}
											type="button"
											variant="ghost"
											size="icon-sm"
											aria-label="Nonaktifkan anggota"
											onclick={() => onRequestDelete(member)}
										>
											<IconTrash />
										</Button>
									{/snippet}
								</Tooltip.Trigger>
								<Tooltip.Content>Nonaktifkan</Tooltip.Content>
							</Tooltip.Root>
						{/if}
					</div>
				</div>
			{/each}
		</div>
	{/if}
</section>
