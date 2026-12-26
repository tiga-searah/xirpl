<script lang="ts">
	import type { Treaty } from '@elysia/eden';
	import { toast } from 'svelte-sonner';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import * as Select from '#lib/components/ui/select/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import { collectDescendantIds, type StructureNode } from './tree.js';

	const NONE_VALUE = '__none__';

	let {
		open = $bindable(false),
		node = null,
		members = [],
		allNodes = [],
		roots = [],
		onSaved,
	}: {
		open?: boolean;
		node?: EditableNode | null;
		members: MemberOption[];
		allNodes: NodeOption[];
		roots?: StructureNode[];
		onSaved: () => void;
	} = $props();

	let title = $state('');
	let userId = $state(NONE_VALUE);
	let parentId = $state(NONE_VALUE);
	let order = $state('0');
	let saving = $state(false);
	let formError = $state<string | null>(null);

	let isEdit = $derived(node !== null);
	let excludedParentIds = $derived.by(() => {
		const excluded = new Set<string>();
		if (!node) return excluded;
		excluded.add(node.id);
		for (const id of collectDescendantIds(roots, node.id)) {
			excluded.add(id);
		}
		return excluded;
	});
	let availableParents = $derived(
		allNodes.filter((item) => !excludedParentIds.has(item.id)),
	);
	let userLabel = $derived(
		userId === NONE_VALUE
			? 'Belum diisi'
			: (members.find((m) => m.id === userId)?.displayName ?? 'Pilih anggota'),
	);
	let parentLabel = $derived(
		parentId === NONE_VALUE
			? 'Tingkat atas (tanpa induk)'
			: (availableParents.find((p) => p.id === parentId)?.title ??
					'Pilih induk'),
	);

	$effect(() => {
		if (!open) return;
		formError = null;
		if (node) {
			title = node.title;
			userId = node.userId ?? NONE_VALUE;
			parentId = node.parentId ?? NONE_VALUE;
			order = String(node.order ?? 0);
		} else {
			title = '';
			userId = NONE_VALUE;
			parentId = NONE_VALUE;
			order = String(allNodes.length);
		}
	});

	async function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		saving = true;
		formError = null;
		const payload = {
			title: title.trim(),
			userId: userId === NONE_VALUE ? null : userId,
			parentId: parentId === NONE_VALUE ? null : parentId,
			order: Math.max(0, Number(order) || 0),
		};
		try {
			if (node) {
				unwrapApi(await api.users.structure({ id: node.id }).patch(payload));
				toast.success('Jabatan diperbarui.');
			} else {
				unwrapApi(await api.users.structure.post(payload));
				toast.success('Jabatan ditambahkan.');
			}
			open = false;
			onSaved();
		} catch (err) {
			formError =
				err instanceof ApiError ? err.message : 'Gagal menyimpan jabatan.';
		} finally {
			saving = false;
		}
	}

	export interface EditableNode {
		id: string;
		title: string;
		userId: string | null;
		parentId: string | null;
		order: number;
	}

	type MemberOption = Pick<
		Treaty.Data<typeof api.users.get>['data'][number],
		'id' | 'displayName' | 'username'
	>;

	interface NodeOption {
		id: string;
		title: string;
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="sm:max-w-md">
		<Dialog.Header>
			<Dialog.Title>
				{isEdit ? 'Edit Jabatan' : 'Tambah Jabatan'}
			</Dialog.Title>
			<Dialog.Description>
				Atur struktur organisasi kelas seperti Wali Kelas, Ketua Kelas, atau
				Bendahara.
			</Dialog.Description>
		</Dialog.Header>

		<form class="flex flex-col gap-4" onsubmit={handleSubmit}>
			{#if formError}
				<Alert.Root variant="destructive">
					<Alert.Description>{formError}</Alert.Description>
				</Alert.Root>
			{/if}

			<Field.FieldGroup>
				<Field.Field>
					<Field.FieldLabel for="pos-title">
						Nama Jabatan
						<span class="text-destructive" aria-hidden="true">*</span>
					</Field.FieldLabel>
					<Input
						id="pos-title"
						required
						bind:value={title}
						placeholder="Ketua Kelas"
					/>
				</Field.Field>

				<Field.Field>
					<Field.FieldLabel for="pos-user"
						>Pengurus (opsional)</Field.FieldLabel
					>
					<Select.Root
						type="single"
						value={userId}
						onValueChange={(value) => {
							if (value) userId = value;
						}}
					>
						<Select.Trigger id="pos-user">{userLabel}</Select.Trigger>
						<Select.Content class="max-h-64">
							<Select.Group>
								<Select.Item value={NONE_VALUE} label="Belum diisi">
									Belum diisi
								</Select.Item>
								{#each members as member (member.id)}
									<Select.Item
										value={member.id}
										label={`${member.displayName} (@${member.username})`}
									>
										{member.displayName} (@{member.username})
									</Select.Item>
								{/each}
							</Select.Group>
						</Select.Content>
					</Select.Root>
				</Field.Field>

				<div class="grid gap-3 sm:grid-cols-[1fr_100px]">
					<Field.Field>
						<Field.FieldLabel for="pos-parent"
							>Induk (opsional)</Field.FieldLabel
						>
						<Select.Root
							type="single"
							value={parentId}
							onValueChange={(value) => {
								if (value) parentId = value;
							}}
						>
							<Select.Trigger id="pos-parent">{parentLabel}</Select.Trigger>
							<Select.Content class="max-h-64">
								<Select.Group>
									<Select.Item
										value={NONE_VALUE}
										label="Tingkat atas (tanpa induk)"
									>
										Tingkat atas (tanpa induk)
									</Select.Item>
									{#each availableParents as parent (parent.id)}
										<Select.Item value={parent.id} label={parent.title}>
											{parent.title}
										</Select.Item>
									{/each}
								</Select.Group>
							</Select.Content>
						</Select.Root>
					</Field.Field>

					<Field.Field>
						<Field.FieldLabel for="pos-order">Urutan</Field.FieldLabel>
						<Input
							id="pos-order"
							type="number"
							min="0"
							max="1000"
							bind:value={order}
						/>
					</Field.Field>
				</div>
			</Field.FieldGroup>

			<Dialog.Footer>
				<Button
					type="button"
					variant="outline"
					disabled={saving}
					onclick={() => (open = false)}
				>
					Batal
				</Button>
				<Button type="submit" disabled={saving}>
					{#if saving}
						<Spinner data-icon="inline-start" />
					{/if}
					{isEdit ? 'Simpan' : 'Tambah'}
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
