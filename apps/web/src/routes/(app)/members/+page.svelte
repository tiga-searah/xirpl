<script lang="ts">
	import IconUsers from '@tabler/icons-svelte-runes/icons/users';
	import { onMount } from 'svelte';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import PageHero from '#lib/components/shared/PageHero.svelte';
	import SectionHeader from '#lib/components/shared/SectionHeader.svelte';
	import UserAvatar from '#lib/components/shared/UserAvatar.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';

	interface PositionRef {
		id: string;
		title: string;
	}

	interface MemberItem {
		id: string;
		username: string;
		displayName: string;
		role: string;
		avatarUrl: string | null;
		positions: PositionRef[];
		xp?: number;
		streakCount?: number;
	}

	interface StructureNode {
		id: string;
		title: string;
		user?: {
			username: string;
			displayName: string;
			avatarUrl: string | null;
		} | null;
		children?: StructureNode[];
	}

	function flattenStructure(nodes: StructureNode[]): StructureNode[] {
		const out: StructureNode[] = [];
		for (const node of nodes) {
			out.push(node);
			if (node.children?.length) {
				out.push(...flattenStructure(node.children));
			}
		}
		return out;
	}

	let members = $state<MemberItem[]>([]);
	let officers = $state<StructureNode[]>([]);
	let search = $state('');
	let loading = $state(true);
	let error = $state<string | null>(null);

	let filteredMembers = $derived.by(() => {
		const keyword = search.trim().toLowerCase();
		if (!keyword) return members;
		return members.filter(
			(item) =>
				item.displayName.toLowerCase().includes(keyword) ||
				item.username.toLowerCase().includes(keyword) ||
				item.positions.some((p) => p.title.toLowerCase().includes(keyword)),
		);
	});

	async function load() {
		loading = true;
		error = null;
		try {
			const [usersRes, structRes] = await Promise.all([
				api.users.get({ query: { limit: 100 } }),
				api.users.structure.get(),
			]);
			members = unwrapApi(usersRes).data as MemberItem[];
			const tree = unwrapApi(structRes).data as StructureNode[];
			officers = Array.isArray(tree) ? flattenStructure(tree) : [];
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) return;
			error =
				err instanceof ApiError
					? err.message
					: 'Daftar anggota belum bisa dimuat.';
		} finally {
			loading = false;
		}
	}

	onMount(() => {
		void load();
	});
</script>

<svelte:head>
	<title>Anggota · XI RPL</title>
</svelte:head>

<div class="flex flex-col gap-10">
	<PageHero
		pill="Anggota"
		title="Struktur & Anggota Kelas"
		desc="Pengurus kelas, wali kelas, dan seluruh siswa XI RPL beserta profil dan pencapaiannya."
	/>

	{#if error}
		<Alert.Root variant="destructive">
			<Alert.Description
				class="flex flex-wrap items-center justify-between gap-2"
			>
				<span>{error}</span>
				<Button variant="outline" size="sm" onclick={load}>Coba lagi</Button>
			</Alert.Description>
		</Alert.Root>
	{:else if loading && members.length === 0}
		<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
			<Skeleton class="h-28 w-full rounded-2xl" />
			<Skeleton class="h-28 w-full rounded-2xl" />
			<Skeleton class="h-28 w-full rounded-2xl" />
		</div>
	{:else}
		{#if officers.length > 0}
			<section class="flex flex-col gap-4">
				<SectionHeader
					title="Struktur Kelas"
					desc="Wali kelas dan jajaran pengurus XI RPL."
				/>
				<div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
					{#each officers as node (node.id)}
						<a
							href={node.user ? `/users/${node.user.username}` : '#'}
							class="block"
						>
							<Card.Root class="h-full transition-colors hover:border-brand">
								<Card.Header class="flex flex-row items-center gap-3">
									<UserAvatar
										name={node.user?.displayName ?? node.title}
										src={node.user?.avatarUrl ?? null}
										size="lg"
									/>
									<div class="min-w-0">
										<Badge class="mb-1">{node.title}</Badge>
										<Card.Title class="truncate text-base">
											{node.user?.displayName ?? 'Belum diisi'}
										</Card.Title>
										{#if node.user}
											<Card.Description class="truncate">
												@{node.user.username}
											</Card.Description>
										{/if}
									</div>
								</Card.Header>
							</Card.Root>
						</a>
					{/each}
				</div>
			</section>
		{/if}

		<section class="flex flex-col gap-4">
			<div class="flex flex-wrap items-center justify-between gap-3">
				<SectionHeader
					title="Semua Anggota"
					desc={`${members.length} anggota terdaftar di kelas.`}
				/>
				<Input
					type="search"
					bind:value={search}
					placeholder="Cari nama atau username..."
					class="w-60"
				/>
			</div>

			{#if filteredMembers.length === 0}
				<Empty.Root
					class="rounded-2xl border-2 border-dashed border-border py-10"
				>
					<Empty.Header>
						<Empty.Media variant="icon"><IconUsers /></Empty.Media>
						<Empty.Title>Anggota tidak ditemukan</Empty.Title>
					</Empty.Header>
				</Empty.Root>
			{:else}
				<div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
					{#each filteredMembers as member (member.id)}
						<a href={`/users/${member.username}`} class="block">
							<Card.Root class="h-full transition-colors hover:border-brand">
								<Card.Header class="flex flex-row items-center gap-3">
									<UserAvatar
										name={member.displayName}
										src={member.avatarUrl}
										size="default"
									/>
									<div class="min-w-0 flex-1">
										<Card.Title class="truncate text-base">
											{member.displayName}
										</Card.Title>
										<Card.Description class="truncate">
											@{member.username}
											{#if member.positions[0]}
												· {member.positions[0].title}
											{/if}
										</Card.Description>
									</div>
									{#if typeof member.xp === 'number'}
										<Badge variant="outline" class="shrink-0 tabular-nums">
											{member.xp} XP
										</Badge>
									{/if}
								</Card.Header>
							</Card.Root>
						</a>
					{/each}
				</div>
			{/if}
		</section>
	{/if}
</div>
