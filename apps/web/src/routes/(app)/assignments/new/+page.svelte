<script lang="ts">
	import IconLink from '@tabler/icons-svelte-runes/icons/link';
	import IconTrash from '@tabler/icons-svelte-runes/icons/trash';
	import IconUpload from '@tabler/icons-svelte-runes/icons/upload';
	import { toast } from 'svelte-sonner';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import { uploadPublicFile } from '#lib/api/upload.js';
	import DateTimePicker from '#lib/components/shared/DateTimePicker.svelte';
	import MarkdownEditor from '#lib/components/shared/MarkdownEditor.svelte';
	import PageHero from '#lib/components/shared/PageHero.svelte';
	import XiRplMascot from '#lib/components/shared/XiRplMascot.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import { Checkbox } from '#lib/components/ui/checkbox/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import type {
		AssignmentAttachment,
		AssignmentItem,
	} from '#lib/features/assignments/types.js';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { can } from '#lib/utils/permissions.js';
	import { goto } from '$app/navigation';

	interface StudentOption {
		id: string;
		displayName: string;
		username: string;
	}

	const auth = getAuthContext();

	let title = $state('');
	let description = $state('');
	let topic = $state('');
	let maxPointsInput = $state('');
	let deadlineLocal = $state('');
	let classroomUrl = $state('');
	let attachments = $state<AssignmentAttachment[]>([]);
	let assignAll = $state(true);
	let selectedRecipientIds = $state<string[]>([]);
	let students = $state<StudentOption[]>([]);
	let studentsLoaded = $state(false);
	let studentsLoading = $state(false);
	let uploadingFile = $state(false);
	let saving = $state(false);
	let error = $state<string | null>(null);
	let fileInputEl = $state<HTMLInputElement | null>(null);

	let canCreate = $derived(
		can(auth.user?.role, auth.user?.effectivePermissions, 'assignments.create'),
	);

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
		if (!assignAll) {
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
		error = null;
		try {
			const uploaded = await uploadPublicFile(file, 'attachment');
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
		}
	}

	async function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		if (!title.trim()) {
			error = 'Judul tugas wajib diisi';
			return;
		}
		if (!assignAll && selectedRecipientIds.length === 0) {
			error = 'Pilih minimal 1 siswa atau pilih Semua siswa';
			return;
		}

		const trimmedPoints = maxPointsInput.trim();
		let maxPoints: number | null = null;
		if (trimmedPoints !== '') {
			const parsed = Number(trimmedPoints);
			if (!Number.isInteger(parsed) || parsed < 0 || parsed > 1000) {
				error = 'Poin maksimal harus bilangan bulat antara 0 sampai 1000';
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

		try {
			const response = await api.assignments.post({
				title: title.trim(),
				description: description.trim() || null,
				topic: topic.trim() || null,
				maxPoints,
				recipientUserIds: assignAll ? [] : selectedRecipientIds,
				deadline: fromLocalDateTimeInput(deadlineLocal),
				classroomUrl: classroomUrl.trim() || null,
				attachments: cleanedAttachments,
				source: 'internal',
			});
			const saved = unwrapApi(response).data as AssignmentItem;
			toast.success('Tugas dibuat');
			void goto(`/assignments/${saved.id}`);
		} catch (err) {
			error = err instanceof ApiError ? err.message : 'Tugas belum bisa dibuat';
		} finally {
			saving = false;
		}
	}
</script>

<svelte:head>
	<title>Buat Tugas | XI RPL</title>
</svelte:head>

<div class="flex min-h-[calc(100svh-8rem)] flex-col">
	<PageHero title="Buat Tugas">
		<XiRplMascot
			pose="study"
			tool="book"
			showBubble={false}
			size={136}
			class="hidden h-auto w-24 shrink-0 sm:block sm:w-32"
		/>
	</PageHero>

	{#if auth.user && !canCreate}
		<div class="pt-6">
			<Alert.Root variant="destructive">
				<Alert.Description
					class="flex flex-wrap items-center justify-between gap-2"
				>
					<span>Kamu tidak punya izin untuk membuat tugas baru</span>
					<Button variant="outline" size="sm" href="/assignments">
						Kembali ke tugas
					</Button>
				</Alert.Description>
			</Alert.Root>
		</div>
	{:else}
		<form
			class="ml-[calc(50%-50cqi)] flex w-[100cqi] flex-1 flex-col border-t border-border lg:flex-row"
			onsubmit={handleSubmit}
		>
			<div class="flex-1 bg-background px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
				<div class="mx-auto flex w-full max-w-3xl flex-col gap-6">
					{#if error}
						<Alert.Root variant="destructive">
							<Alert.Description>{error}</Alert.Description>
						</Alert.Root>
					{/if}

					<section
						class="flex flex-col gap-5 rounded-2xl border border-border bg-card p-6"
					>
						<Field.FieldGroup class="gap-5">
							<Field.Field>
								<Field.FieldLabel for="assignment-title">
									Judul
									<span class="text-destructive" aria-hidden="true">*</span>
								</Field.FieldLabel>
								<Input
									id="assignment-title"
									bind:value={title}
									placeholder="Latihan REST API Elysia"
									maxlength={200}
									disabled={saving}
									class="h-11 text-base font-medium"
									required
								/>
							</Field.Field>

							<Field.Field>
								<Field.FieldLabel for="assignment-desc">
									Instruksi (Markdown, opsional)
								</Field.FieldLabel>
								<MarkdownEditor
									id="assignment-desc"
									bind:value={description}
									placeholder="Instruksi pengerjaan (Ctrl+B tebal, Ctrl+I miring)..."
									rows={6}
								/>
							</Field.Field>
						</Field.FieldGroup>
					</section>

					<section
						class="flex flex-col gap-4 rounded-2xl border border-border bg-card p-6"
					>
						<div class="flex flex-wrap items-center justify-between gap-3">
							<div class="flex items-center gap-2">
								<h2 class="text-sm font-semibold text-foreground">Lampiran</h2>
								{#if attachments.length > 0}
									<span class="text-xs text-muted-foreground tabular-nums">
										{attachments.length}
									</span>
								{/if}
							</div>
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
									disabled={saving || uploadingFile}
									onclick={() => fileInputEl?.click()}
								>
									{#if uploadingFile}
										<Spinner data-icon="inline-start" />
									{:else}
										<IconUpload data-icon="inline-start" stroke={1.75} />
									{/if}
									Upload
								</Button>
								<Button
									type="button"
									variant="outline"
									size="sm"
									disabled={saving}
									onclick={addAttachment}
								>
									<IconLink data-icon="inline-start" stroke={1.75} />
									Tautan
								</Button>
							</div>
						</div>

						{#if attachments.length === 0}
							<p class="text-xs text-muted-foreground">
								Belum ada file atau tautan lampiran
							</p>
						{:else}
							<div
								class="divide-y divide-border/70 border-t border-border/70 pt-1"
							>
								{#each attachments as attachment, index (index)}
									<div
										class="grid gap-3 py-3 last:pb-0 sm:grid-cols-[1fr_1.4fr_auto] sm:items-center"
									>
										<Input
											bind:value={attachment.title}
											placeholder="Judul lampiran"
											aria-label="Judul lampiran"
											disabled={saving}
										/>
										<Input
											bind:value={attachment.url}
											type="url"
											placeholder="https://example.com/materi"
											aria-label="URL lampiran"
											disabled={saving}
										/>
										<Button
											type="button"
											variant="ghost"
											size="icon-sm"
											aria-label="Hapus lampiran"
											disabled={saving}
											class="text-muted-foreground hover:text-destructive"
											onclick={() => removeAttachment(index)}
										>
											<IconTrash stroke={1.75} />
										</Button>
									</div>
								{/each}
							</div>
						{/if}
					</section>
				</div>
			</div>

			<aside
				class="flex w-full shrink-0 flex-col gap-6 border-t border-border bg-background p-6 lg:w-80 lg:border-t-0 lg:border-l"
			>
				<Field.FieldGroup class="gap-5">
					<div class="flex flex-col gap-2">
						<span class="text-sm font-medium text-foreground">
							Ditujukan kepada
						</span>
						<div class="grid grid-cols-2 gap-1.5">
							<Button
								type="button"
								variant={assignAll ? 'default' : 'outline'}
								size="xs"
								disabled={saving}
								onclick={() => (assignAll = true)}
							>
								Semua siswa
							</Button>
							<Button
								type="button"
								variant={!assignAll ? 'default' : 'outline'}
								size="xs"
								disabled={saving}
								onclick={() => (assignAll = false)}
							>
								Siswa tertentu
							</Button>
						</div>

						{#if !assignAll}
							<div
								class="max-h-48 overflow-y-auto rounded-xl border border-border p-2"
							>
								{#if studentsLoading}
									<div
										class="text-muted-foreground flex items-center gap-2 p-2 text-xs"
									>
										<Spinner class="size-3.5" />
										<span>Memuat siswa...</span>
									</div>
								{:else if students.length === 0}
									<p class="text-muted-foreground p-2 text-xs">
										Daftar siswa belum tersedia
									</p>
								{:else}
									<div class="flex flex-col gap-1">
										{#each students as student (student.id)}
											<label
												class="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-xs hover:bg-muted/60"
											>
												<Checkbox
													checked={selectedRecipientIds.includes(student.id)}
													onCheckedChange={() => toggleRecipient(student.id)}
												/>
												<span class="truncate">{student.displayName}</span>
											</label>
										{/each}
									</div>
								{/if}
							</div>
							<p class="text-muted-foreground text-xs">
								{selectedRecipientIds.length} siswa dipilih
							</p>
						{/if}
					</div>

					<Field.Field>
						<Field.FieldLabel for="assignment-points">
							Poin maksimal
						</Field.FieldLabel>
						<Input
							id="assignment-points"
							type="number"
							min="0"
							max="1000"
							step="1"
							bind:value={maxPointsInput}
							placeholder="100"
							disabled={saving}
						/>
						<Field.FieldDescription>
							Kosongkan jika tanpa nilai
						</Field.FieldDescription>
					</Field.Field>

					<Field.Field>
						<Field.FieldLabel for="assignment-deadline">
							Tenggat waktu (WIB)
						</Field.FieldLabel>
						<DateTimePicker
							id="assignment-deadline"
							bind:value={deadlineLocal}
						/>
						<Field.FieldDescription>
							Kosongkan jika tanpa batas waktu
						</Field.FieldDescription>
					</Field.Field>

					<Field.Field>
						<Field.FieldLabel for="assignment-topic">
							Topik / Mapel
						</Field.FieldLabel>
						<Input
							id="assignment-topic"
							bind:value={topic}
							placeholder="Contoh: RPL-PWeb"
							maxlength={100}
							disabled={saving}
						/>
					</Field.Field>

					<Field.Field>
						<Field.FieldLabel for="assignment-url">
							Tautan eksternal
						</Field.FieldLabel>
						<Input
							id="assignment-url"
							type="url"
							bind:value={classroomUrl}
							placeholder="https://classroom.google.com"
							disabled={saving}
						/>
						<Field.FieldDescription>
							Link Classroom atau sumber lain
						</Field.FieldDescription>
					</Field.Field>
				</Field.FieldGroup>

				<div class="flex flex-col gap-2 border-t border-border/70 pt-5">
					<Button
						type="submit"
						class="w-full"
						disabled={saving || uploadingFile || !title.trim()}
					>
						{#if saving}
							<Spinner data-icon="inline-start" />
							Menyimpan
						{:else}
							Buat tugas
						{/if}
					</Button>
					<Button
						type="button"
						variant="outline"
						class="w-full"
						disabled={saving || uploadingFile}
						href="/assignments"
					>
						Batal
					</Button>
				</div>
			</aside>
		</form>
	{/if}
</div>
