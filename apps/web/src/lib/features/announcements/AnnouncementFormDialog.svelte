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
	import { Switch } from '#lib/components/ui/switch/index.js';
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import type { AnnouncementItem } from './types.js';

	let {
		open = $bindable(false),
		announcement = null,
		onSaved,
	}: {
		open: boolean;
		announcement?: AnnouncementItem | null;
		onSaved: () => void;
	} = $props();

	let title = $state('');
	let content = $state('');
	let rsvpEnabled = $state(false);
	let reminderLocal = $state('');
	let todos = $state<{ id?: string; label: string }[]>([]);
	let saving = $state(false);
	let error = $state<string | null>(null);

	function toLocalDateTimeInput(value: string | Date | null) {
		if (!value) return '';
		const date = value instanceof Date ? value : new Date(value);
		if (Number.isNaN(date.getTime())) return '';
		return new Date(date.getTime() + 7 * 60 * 60 * 1000)
			.toISOString()
			.slice(0, 16);
	}

	$effect(() => {
		if (!open) return;
		title = announcement?.title ?? '';
		content = announcement?.content ?? '';
		rsvpEnabled = announcement?.rsvpEnabled ?? false;
		reminderLocal = toLocalDateTimeInput(announcement?.reminderAt ?? null);
		todos = (announcement?.todos ?? []).map((todo) => ({
			id: todo.id,
			label: todo.label,
		}));
		error = null;
	});

	function addTodo() {
		if (todos.length >= 50) return;
		todos = [...todos, { label: '' }];
	}

	function removeTodo(index: number) {
		todos = todos.filter((_, idx) => idx !== index);
	}

	async function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		if (!title.trim() || !content.trim()) {
			error = 'Judul dan isi pengumuman wajib diisi.';
			return;
		}
		saving = true;
		error = null;
		const cleanedTodos = todos
			.map((todo, sortOrder) => ({
				...(todo.id ? { id: todo.id } : {}),
				label: todo.label.trim(),
				sortOrder,
			}))
			.filter((todo) => todo.label);

		const reminderAt = reminderLocal.trim()
			? `${reminderLocal.trim()}:00+07:00`
			: null;

		try {
			if (announcement) {
				unwrapApi(
					await api.announcements({ id: announcement.id }).patch({
						title: title.trim(),
						content: content.trim(),
						rsvpEnabled,
						reminderAt,
						todos: cleanedTodos,
					}),
				);
				toast.success('Pengumuman diperbarui.');
			} else {
				unwrapApi(
					await api.announcements.post({
						title: title.trim(),
						content: content.trim(),
						rsvpEnabled,
						reminderAt,
						todos: cleanedTodos.map(({ label, sortOrder }) => ({
							label,
							sortOrder,
						})),
					}),
				);
				toast.success('Pengumuman dikirim ke kelas.');
			}
			open = false;
			onSaved();
		} catch (err) {
			error =
				err instanceof ApiError
					? err.message
					: 'Pengumuman belum bisa disimpan.';
		} finally {
			saving = false;
		}
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="max-h-[90svh] overflow-y-auto sm:max-w-lg">
		<Dialog.Header>
			<Dialog.Title>
				{announcement ? 'Edit Pengumuman' : 'Buat Pengumuman Baru'}
			</Dialog.Title>
			<Dialog.Description>
				Pengumuman baru otomatis muncul di notifikasi seluruh anggota kelas.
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
					<Field.FieldLabel for="ann-title">
						Judul <span class="text-destructive" aria-hidden="true">*</span>
					</Field.FieldLabel>
					<Input
						id="ann-title"
						bind:value={title}
						placeholder="Contoh: Jadwal Praktikum Jumat"
						required
					/>
				</Field.Field>

				<Field.Field>
					<Field.FieldLabel for="ann-content">
						Isi Pengumuman
						<span class="text-destructive" aria-hidden="true">*</span>
					</Field.FieldLabel>
					<Textarea
						id="ann-content"
						bind:value={content}
						placeholder="Tulis informasi lengkap di sini..."
						rows={4}
						required
					/>
				</Field.Field>

				<Field.Field>
					<Field.FieldLabel for="ann-reminder">
						Pengingat (WIB, opsional)
					</Field.FieldLabel>
					<DateTimePicker id="ann-reminder" bind:value={reminderLocal} />
				</Field.Field>

				<Field.Field orientation="horizontal">
					<Switch id="ann-rsvp" bind:checked={rsvpEnabled} />
					<Field.FieldLabel for="ann-rsvp" class="font-semibold">
						Aktifkan konfirmasi kehadiran (RSVP "Ikut")
					</Field.FieldLabel>
				</Field.Field>
			</Field.FieldGroup>

			<div class="flex flex-col gap-2">
				<div class="flex items-center justify-between gap-2">
					<span class="text-sm font-semibold text-foreground"
						>Daftar Ceklis (opsional)</span
					>
					<Button type="button" variant="outline" size="sm" onclick={addTodo}>
						<IconPlus data-icon="inline-start" />
						Tambah
					</Button>
				</div>

				{#each todos as todo, index (index)}
					<div class="flex items-center gap-2">
						<Input
							bind:value={todo.label}
							placeholder="Item persiapan..."
							aria-label="Item ceklis"
						/>
						<Button
							type="button"
							variant="ghost"
							size="icon-sm"
							aria-label="Hapus ceklis"
							onclick={() => removeTodo(index)}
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
					{announcement ? 'Simpan' : 'Kirim Pengumuman'}
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
