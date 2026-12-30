<script lang="ts">
	import IconPlus from '@tabler/icons-svelte-runes/icons/plus';
	import IconTrash from '@tabler/icons-svelte-runes/icons/trash';
	import IconUpload from '@tabler/icons-svelte-runes/icons/upload';
	import { toast } from 'svelte-sonner';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import { uploadPublicFile } from '#lib/api/upload.js';
	import DateTimePicker from '#lib/components/shared/DateTimePicker.svelte';
	import MarkdownEditor from '#lib/components/shared/MarkdownEditor.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Checkbox } from '#lib/components/ui/checkbox/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Progress } from '#lib/components/ui/progress/index.js';
	import * as Select from '#lib/components/ui/select/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import type {
		AssignmentAttachment,
		AssignmentItem,
		WorkType,
	} from './types.js';

	interface StudentOption {
		id: string;
		displayName: string;
		username: string;
	}

	let {
		open = $bindable(false),
		assignment = null,
		onSaved,
	}: {
		open: boolean;
		assignment?: AssignmentItem | null;
		onSaved: (saved: AssignmentItem) => void;
	} = $props();

	let type = $state<WorkType>('assignment');
	let title = $state('');
	let description = $state('');
	let topic = $state('');
	let maxPointsInput = $state('');
	let deadlineLocal = $state('');
	let attachments = $state<AssignmentAttachment[]>([]);
	let assignAll = $state(true);
	let selectedRecipientIds = $state<string[]>([]);
	let students = $state<StudentOption[]>([]);
	let studentsLoaded = $state(false);
	let studentsLoading = $state(false);
	let uploadingFile = $state(false);
	let uploadStage = $state<'idle' | 'compressing' | 'uploading'>('idle');
	let uploadProgress = $state(0);
	let saving = $state(false);
	let error = $state<string | null>(null);
	let fileInputEl = $state<HTMLInputElement | null>(null);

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

	async function loadStudents() {
		if (studentsLoaded || studentsLoading) return;
		studentsLoading = true;
		try {
			const res = await api.users.get({
				query: { role: 'student', limit: 100 },
			});
			students = unwrapApi(res).data.map((u) => ({
				id: u.id,
				displayName: u.displayName,
				username: u.username,
			}));
			studentsLoaded = true;
		} catch {
			students = [];
		} finally {
			studentsLoading = false;
		}
	}

	$effect(() => {
		if (!open) return;
		type = assignment?.type ?? 'assignment';
		title = assignment?.title ?? '';
		description = assignment?.description ?? '';
		topic = assignment?.topic ?? '';
		maxPointsInput =
			assignment?.maxPoints !== null && assignment?.maxPoints !== undefined
				? String(assignment.maxPoints)
				: '';
		deadlineLocal = toLocalDateTimeInput(assignment?.deadline ?? null);
		attachments = (assignment?.attachments ?? []).map((item) => ({ ...item }));
		const existingRecipients = assignment?.recipientUserIds ?? [];
		assignAll = existingRecipients.length === 0;
		selectedRecipientIds = [...existingRecipients];
		error = null;
	});

	$effect(() => {
		if (open && !assignAll) {
			void loadStudents();
		}
	});

	function toggleRecipient(userId: string) {
		if (selectedRecipientIds.includes(userId)) {
			selectedRecipientIds = selectedRecipientIds.filter((id) => id !== userId);
		} else {
			selectedRecipientIds = [...selectedRecipientIds, userId];
		}
	}

	function addAttachment() {
		attachments = [...attachments, { title: '', url: '', type: 'link' }];
	}

	function removeAttachment(index: number) {
		attachments = attachments.filter((_, idx) => idx !== index);
	}

	async function handleFileSelected(event: Event) {
		const input = event.currentTarget as HTMLInputElement;
		const file = input.files?.[0];
		input.value = '';
		if (!file) return;

		uploadingFile = true;
		uploadStage = 'compressing';
		uploadProgress = 0;
		error = null;
		try {
			const uploaded = await uploadPublicFile(file, 'attachment', {
				onStageChange: (nextStage) => {
					uploadStage = nextStage;
				},
				onCompressProgress: (pct) => {
					uploadProgress = pct;
				},
				onProgress: (pct) => {
					uploadProgress = pct;
				},
			});
			if (!uploaded.publicUrl) {
				throw new Error('URL publik file tidak tersedia.');
			}
			attachments = [
				...attachments,
				{
					title: file.name,
					url: uploaded.publicUrl,
					type: 'file',
				},
			];
			toast.success(`File "${file.name}" berhasil diunggah.`);
		} catch (err) {
			error =
				err instanceof ApiError
					? err.message
					: err instanceof Error
						? err.message
						: 'File belum bisa diunggah.';
		} finally {
			uploadingFile = false;
			uploadStage = 'idle';
			uploadProgress = 0;
		}
	}

	async function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		if (!title.trim()) {
			error = 'Judul tugas wajib diisi.';
			return;
		}
		if (!assignAll && selectedRecipientIds.length === 0) {
			error = 'Pilih minimal 1 siswa atau pilih Semua siswa.';
			return;
		}

		const trimmedPoints = maxPointsInput.trim();
		let maxPoints: number | null = null;
		if (trimmedPoints !== '') {
			const parsed = Number(trimmedPoints);
			if (!Number.isInteger(parsed) || parsed < 0 || parsed > 1000) {
				error = 'Poin maksimal harus bilangan bulat antara 0 sampai 1000.';
				return;
			}
			maxPoints = parsed;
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
			type,
			title: title.trim(),
			description: description.trim() || null,
			topic: topic.trim() || null,
			maxPoints,
			recipientUserIds: assignAll ? [] : selectedRecipientIds,
			deadline: fromLocalDateTimeInput(deadlineLocal),
			attachments: cleanedAttachments,
		};

		try {
			const response = assignment
				? await api.works({ id: assignment.id }).patch(payload)
				: await api.works.post(payload);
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
	<Dialog.Content class="max-h-[90svh] overflow-y-auto sm:max-w-xl">
		<Dialog.Header>
			<Dialog.Title
				>{assignment ? 'Edit Tugas' : 'Tambah Tugas Baru'}</Dialog.Title
			>
			<Dialog.Description>
				Lengkapi judul, topik, poin, penerima, batas waktu WIB, dan lampiran.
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
					<Field.FieldLabel for="work-type">Jenis</Field.FieldLabel>
					<Select.Root
						type="single"
						value={type}
						onValueChange={(next) => {
							if (next) type = next as WorkType;
						}}
					>
						<Select.Trigger id="work-type" class="h-10 rounded-xl">
							{type === 'question'
								? 'Pertanyaan'
								: type === 'material'
									? 'Materi'
									: 'Tugas'}
						</Select.Trigger>
						<Select.Content>
							<Select.Group>
								<Select.Item value="assignment" label="Tugas">
									Tugas
								</Select.Item>
								<Select.Item value="question" label="Pertanyaan">
									Pertanyaan
								</Select.Item>
								<Select.Item value="material" label="Materi">
									Materi
								</Select.Item>
							</Select.Group>
						</Select.Content>
					</Select.Root>
				</Field.Field>

				<Field.Field>
					<Field.FieldLabel for="assignment-title">
						Judul Tugas
						<span class="text-destructive" aria-hidden="true">*</span>
					</Field.FieldLabel>
					<Input
						id="assignment-title"
						bind:value={title}
						placeholder="Latihan REST API Elysia"
						maxlength={200}
						required
					/>
				</Field.Field>

				<Field.Field>
					<Field.FieldLabel for="assignment-desc"> Instruksi </Field.FieldLabel>
					<MarkdownEditor
						id="assignment-desc"
						bind:value={description}
						placeholder="Instruksi singkat pengerjaan tugas (Ctrl+B tebal, Ctrl+I miring)..."
						rows={4}
					/>
				</Field.Field>

				<div class="grid gap-4 sm:grid-cols-2">
					<Field.Field>
						<Field.FieldLabel for="assignment-topic">
							Topik / Mapel
						</Field.FieldLabel>
						<Input
							id="assignment-topic"
							bind:value={topic}
							placeholder="RPL-PWeb"
							maxlength={100}
						/>
					</Field.Field>

					<Field.Field>
						<Field.FieldLabel for="assignment-points">
							Poin Maksimal
						</Field.FieldLabel>
						<Input
							id="assignment-points"
							type="number"
							min="0"
							max="1000"
							step="1"
							bind:value={maxPointsInput}
							placeholder="100"
						/>
					</Field.Field>
				</div>

				<Field.Field>
					<Field.FieldLabel for="assignment-deadline">
						Batas waktu
					</Field.FieldLabel>
					<DateTimePicker id="assignment-deadline" bind:value={deadlineLocal} />
				</Field.Field>
			</Field.FieldGroup>

			<div class="flex flex-col gap-2">
				<div class="flex items-center justify-between gap-2">
					<span class="text-sm font-semibold text-foreground">
						Ditujukan kepada
					</span>
					<div class="flex items-center gap-1.5">
						<Button
							type="button"
							variant={assignAll ? 'default' : 'outline'}
							size="xs"
							onclick={() => (assignAll = true)}
						>
							Semua siswa
						</Button>
						<Button
							type="button"
							variant={!assignAll ? 'default' : 'outline'}
							size="xs"
							onclick={() => (assignAll = false)}
						>
							Siswa tertentu
						</Button>
					</div>
				</div>

				{#if !assignAll}
					<div
						class="max-h-44 overflow-y-auto rounded-xl border border-border p-2"
					>
						{#if studentsLoading}
							<div
								class="text-muted-foreground flex items-center gap-2 p-2 text-xs"
							>
								<Spinner class="size-3.5" />
								<span>Memuat daftar siswa...</span>
							</div>
						{:else if students.length === 0}
							<p class="text-muted-foreground p-2 text-xs">
								Daftar siswa belum tersedia.
							</p>
						{:else}
							<div class="flex flex-col gap-1">
								{#each students as student (student.id)}
									<label
										for={`dialog-recipient-${student.id}`}
										class="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm hover:bg-muted/60"
									>
										<Checkbox
											id={`dialog-recipient-${student.id}`}
											checked={selectedRecipientIds.includes(student.id)}
											onCheckedChange={() => toggleRecipient(student.id)}
										/>
										<span class="truncate">{student.displayName}</span>
										<span class="text-muted-foreground text-xs">
											@{student.username}
										</span>
									</label>
								{/each}
							</div>
						{/if}
					</div>
					<p class="text-muted-foreground text-xs">
						{selectedRecipientIds.length} siswa dipilih.
					</p>
				{/if}
			</div>

			<div class="flex flex-col gap-2">
				<div class="flex flex-wrap items-center justify-between gap-2">
					<span class="text-sm font-semibold text-foreground">Lampiran</span>
					<div class="flex items-center gap-2">
						<input
							bind:this={fileInputEl}
							type="file"
							class="sr-only"
							aria-label="Unggah file lampiran"
							onchange={handleFileSelected}
						>
						<Button
							type="button"
							variant="outline"
							size="sm"
							disabled={uploadingFile}
							onclick={() => fileInputEl?.click()}
						>
							{#if uploadingFile}
								<Spinner data-icon="inline-start" />
								{uploadStage === 'compressing'
									? `Mengompres ${uploadProgress}%`
									: `Mengunggah ${uploadProgress}%`}
							{:else}
								<IconUpload data-icon="inline-start" />
								Upload
							{/if}
						</Button>
						<Button
							type="button"
							variant="outline"
							size="sm"
							onclick={addAttachment}
						>
							<IconPlus data-icon="inline-start" />
							Tautan
						</Button>
					</div>
				</div>

				{#if uploadingFile}
					<div class="flex items-center gap-3">
						<span class="text-xs font-medium text-muted-foreground">
							{uploadStage === 'compressing'
								? 'Mengompres gambar...'
								: 'Mengunggah file...'}
						</span>
						<Progress value={uploadProgress} max={100} class="h-1.5 flex-1" />
						<span
							class="text-xs font-medium text-muted-foreground tabular-nums"
						>
							{uploadProgress}%
						</span>
					</div>
				{/if}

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
					disabled={saving || uploadingFile}
					onclick={() => (open = false)}
				>
					Batal
				</Button>
				<Button type="submit" disabled={saving || uploadingFile}>
					{#if saving}
						<Spinner data-icon="inline-start" />
					{/if}
					{assignment ? 'Simpan' : 'Buat'}
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
