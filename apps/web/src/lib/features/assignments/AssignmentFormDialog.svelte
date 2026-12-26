<script lang="ts">
	import IconPlus from '@tabler/icons-svelte-runes/icons/plus';
	import IconTrash from '@tabler/icons-svelte-runes/icons/trash';
	import { toast } from 'svelte-sonner';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import DateTimePicker from '#lib/components/shared/DateTimePicker.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import type { AssignmentAttachment, AssignmentItem } from './types.js';

	let {
		open = $bindable(false),
		assignment = null,
		onSaved,
	}: {
		open: boolean;
		assignment?: AssignmentItem | null;
		onSaved: (saved: AssignmentItem) => void;
	} = $props();

	let title = $state('');
	let description = $state('');
	let deadlineLocal = $state('');
	let classroomUrl = $state('');
	let attachments = $state<AssignmentAttachment[]>([]);
	let saving = $state(false);
	let error = $state<string | null>(null);

	function toLocalDateTimeInput(iso: string | Date | null) {
		if (!iso) return '';
		const date = iso instanceof Date ? iso : new Date(iso);
		if (Number.isNaN(date.getTime())) return '';
		const wib = new Date(date.getTime() + 7 * 60 * 60 * 1000);
		return wib.toISOString().slice(0, 16);
	}

	function fromLocalDateTimeInput(value: string) {
		const trimmed = value.trim();
		if (!trimmed) return null;
		return `${trimmed}:00+07:00`;
	}

	$effect(() => {
		if (!open) return;
		title = assignment?.title ?? '';
		description = assignment?.description ?? '';
		deadlineLocal = toLocalDateTimeInput(assignment?.deadline ?? null);
		classroomUrl = assignment?.classroomUrl ?? '';
		attachments = (assignment?.attachments ?? []).map((item) => ({ ...item }));
		error = null;
	});

	function addAttachment() {
		attachments = [...attachments, { title: '', url: '', type: 'link' }];
	}

	function removeAttachment(index: number) {
		attachments = attachments.filter((_, idx) => idx !== index);
	}

	async function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		if (!title.trim()) {
			error = 'Judul tugas wajib diisi.';
			return;
		}
		saving = true;
		error = null;
		const cleanedAttachments = attachments
			.map((item) => ({
				title: item.title.trim(),
				url: item.url.trim(),
				type: item.type ?? 'link',
			}))
			.filter((item) => item.title && item.url);

		const payload = {
			title: title.trim(),
			description: description.trim() || null,
			deadline: fromLocalDateTimeInput(deadlineLocal),
			classroomUrl: classroomUrl.trim() || null,
			attachments: cleanedAttachments,
		};

		try {
			const response = assignment
				? await api.assignments({ id: assignment.id }).patch(payload)
				: await api.assignments.post({ ...payload, source: 'internal' });
			const saved = unwrapApi(response).data as AssignmentItem;
			toast.success(assignment ? 'Tugas diperbarui.' : 'Tugas dibuat.');
			open = false;
			onSaved(saved);
		} catch (err) {
			error =
				err instanceof ApiError ? err.message : 'Tugas belum bisa disimpan.';
		} finally {
			saving = false;
		}
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="max-h-[90svh] overflow-y-auto sm:max-w-lg">
		<Dialog.Header>
			<Dialog.Title
				>{assignment ? 'Edit Tugas' : 'Tambah Tugas Baru'}</Dialog.Title
			>
			<Dialog.Description>
				Lengkapi judul, tenggat waktu WIB, dan tautan lampiran bila ada.
			</Dialog.Description>
		</Dialog.Header>

		<form class="flex flex-col gap-4" onsubmit={handleSubmit}>
			{#if error}
				<Alert.Root variant="destructive">
					<Alert.Description>{error}</Alert.Description>
				</Alert.Root>
			{/if}

			<Field.FieldGroup>
				<Field.Field>
					<Field.FieldLabel for="assignment-title">
						Judul Tugas
						<span class="text-destructive" aria-hidden="true">*</span>
					</Field.FieldLabel>
					<Input
						id="assignment-title"
						bind:value={title}
						placeholder="Contoh: Latihan REST API Elysia"
						maxlength={200}
						required
					/>
				</Field.Field>

				<Field.Field>
					<Field.FieldLabel for="assignment-desc">Deskripsi</Field.FieldLabel>
					<Textarea
						id="assignment-desc"
						bind:value={description}
						placeholder="Instruksi singkat pengerjaan tugas..."
						rows={4}
					/>
				</Field.Field>

				<Field.Field>
					<Field.FieldLabel for="assignment-deadline">
						Tenggat (WIB)
					</Field.FieldLabel>
					<DateTimePicker id="assignment-deadline" bind:value={deadlineLocal} />
				</Field.Field>

				<Field.Field>
					<Field.FieldLabel for="assignment-url">
						Tautan Eksternal / Classroom (opsional)
					</Field.FieldLabel>
					<Input
						id="assignment-url"
						type="url"
						bind:value={classroomUrl}
						placeholder="https://classroom.google.com/..."
					/>
				</Field.Field>
			</Field.FieldGroup>

			<div class="flex flex-col gap-2">
				<div class="flex items-center justify-between gap-2">
					<span class="text-sm font-semibold text-foreground">Lampiran</span>
					<Button
						type="button"
						variant="outline"
						size="sm"
						onclick={addAttachment}
					>
						<IconPlus data-icon="inline-start" />
						Tambah
					</Button>
				</div>

				{#each attachments as attachment, index (index)}
					<div
						class="grid gap-2 border-b border-dashed border-border pb-3 last:border-b-0 last:pb-0 sm:grid-cols-[1fr_1fr_auto]"
					>
						<Input
							bind:value={attachment.title}
							placeholder="Judul lampiran"
							aria-label="Judul lampiran"
						/>
						<Input
							bind:value={attachment.url}
							type="url"
							placeholder="https://..."
							aria-label="URL lampiran"
						/>
						<Button
							type="button"
							variant="ghost"
							size="icon-sm"
							aria-label="Hapus lampiran"
							onclick={() => removeAttachment(index)}
						>
							<IconTrash />
						</Button>
					</div>
				{/each}
			</div>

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
					{assignment ? 'Simpan' : 'Buat'}
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
