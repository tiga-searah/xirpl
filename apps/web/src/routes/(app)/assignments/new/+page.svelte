<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import DateTimePicker from '#lib/components/shared/DateTimePicker.svelte';
	import MarkdownEditor from '#lib/components/shared/MarkdownEditor.svelte';
	import PageHero from '#lib/components/shared/PageHero.svelte';
	import XiRplMascot from '#lib/components/shared/XiRplMascot.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import AssignmentAttachmentsField from '#lib/features/assignments/AssignmentAttachmentsField.svelte';
	import AssignmentRecipientsPicker from '#lib/features/assignments/AssignmentRecipientsPicker.svelte';
	import type {
		AssignmentAttachment,
		AssignmentItem,
	} from '#lib/features/assignments/types.js';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { can } from '#lib/utils/permissions.js';
	import { goto } from '$app/navigation';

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
	let uploadingFile = $state(false);
	let saving = $state(false);
	let error = $state<string | null>(null);

	let canCreate = $derived(
		can(auth.user?.role, auth.user?.effectivePermissions, 'assignments.create'),
	);

	function fromLocalDateTimeInput(value: string) {
		const trimmed = value.trim();
		if (!trimmed) return null;
		return `${trimmed}:00+07:00`;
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
			class="grid grid-cols-1 gap-8 pt-6 lg:grid-cols-12 lg:items-start"
			onsubmit={handleSubmit}
		>
			<div class="flex flex-col divide-y divide-border lg:col-span-8">
				{#if error}
					<div class="pb-6">
						<Alert.Root variant="destructive">
							<Alert.Description>{error}</Alert.Description>
						</Alert.Root>
					</div>
				{/if}

				<section class="pb-6">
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

				<AssignmentAttachmentsField
					bind:attachments
					bind:uploading={uploadingFile}
					disabled={saving}
					onError={(msg) => (error = msg)}
				/>
			</div>

			<aside
				class="flex flex-col gap-6 rounded-2xl border border-border bg-card p-6 lg:sticky lg:top-20 lg:col-span-4"
			>
				<Field.FieldGroup class="gap-5">
					<AssignmentRecipientsPicker
						bind:assignAll
						bind:selectedRecipientIds
						disabled={saving}
					/>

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
