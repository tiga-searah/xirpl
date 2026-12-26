<script lang="ts">
	import type { Treaty } from '@elysia/eden';
	import { toast } from 'svelte-sonner';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import PasswordInput from '#lib/components/shared/PasswordInput.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import * as Select from '#lib/components/ui/select/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';

	const ROLE_OPTIONS = [
		{ value: 'student', label: 'Siswa' },
		{ value: 'teacher', label: 'Guru' },
		{ value: 'admin', label: 'Admin' },
	] as const;

	const GENDER_OPTIONS = [
		{ value: '', label: 'Tidak diatur' },
		{ value: 'male', label: 'Laki-laki' },
		{ value: 'female', label: 'Perempuan' },
	] as const;

	let {
		open = $bindable(false),
		member = null,
		onSaved,
	}: {
		open?: boolean;
		member?: EditableMember | null;
		onSaved: () => void;
	} = $props();

	let email = $state('');
	let username = $state('');
	let displayName = $state('');
	let nis = $state('');
	let role = $state<'student' | 'teacher' | 'admin'>('student');
	let gender = $state<'' | 'male' | 'female'>('');
	let password = $state('');
	let rfidUid = $state('');
	let saving = $state(false);
	let formError = $state<string | null>(null);

	let isEdit = $derived(member !== null);
	let roleLabel = $derived(
		ROLE_OPTIONS.find((item) => item.value === role)?.label ?? role,
	);
	let genderLabel = $derived(
		GENDER_OPTIONS.find((item) => item.value === gender)?.label ??
			'Tidak diatur',
	);

	$effect(() => {
		if (!open) return;
		formError = null;
		if (member) {
			email = member.email ?? '';
			username = member.username;
			displayName = member.displayName;
			nis = member.nis ?? '';
			role = member.role;
			gender = member.gender ?? '';
			password = '';
			rfidUid = member.rfidUid ?? '';
		} else {
			email = '';
			username = '';
			displayName = '';
			nis = '';
			role = 'student';
			gender = '';
			password = '';
			rfidUid = '';
		}
	});

	async function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		saving = true;
		formError = null;
		try {
			if (member) {
				const body: {
					email?: string;
					username?: string;
					displayName?: string;
					nis?: string | null;
					role?: 'student' | 'teacher' | 'admin';
					gender?: 'male' | 'female' | null;
					password?: string;
					rfidUid?: string | null;
				} = {
					username: username.trim().toLowerCase(),
					displayName: displayName.trim(),
					nis: nis.trim() || null,
					role,
					gender: gender || null,
					rfidUid: rfidUid.trim() || null,
				};
				if (email.trim()) body.email = email.trim();
				if (password.trim()) body.password = password;
				unwrapApi(await api.users({ id: member.id }).patch(body));
				toast.success('Data anggota diperbarui.');
			} else {
				unwrapApi(
					await api.users.post({
						email: email.trim(),
						username: username.trim().toLowerCase(),
						displayName: displayName.trim(),
						nis: nis.trim() || null,
						role,
						gender: gender || null,
						...(password.trim() ? { password } : {}),
						rfidUid: rfidUid.trim() || null,
					}),
				);
				toast.success('Anggota baru ditambahkan.');
			}
			open = false;
			onSaved();
		} catch (err) {
			formError =
				err instanceof ApiError ? err.message : 'Gagal menyimpan data anggota.';
		} finally {
			saving = false;
		}
	}

	export type EditableMember = Treaty.Data<
		typeof api.users.get
	>['data'][number];
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="max-h-[85svh] overflow-y-auto sm:max-w-md">
		<Dialog.Header>
			<Dialog.Title>
				{isEdit ? 'Edit Anggota' : 'Tambah Anggota'}
			</Dialog.Title>
			<Dialog.Description>
				{isEdit
					? 'Perbarui data akun anggota. Kosongkan kata sandi jika tidak diubah.'
					: 'Kata sandi opsional untuk akun Google OAuth.'}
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
					<Field.FieldLabel for="usr-display-name">
						Nama Lengkap
						<span class="text-destructive" aria-hidden="true">*</span>
					</Field.FieldLabel>
					<Input
						id="usr-display-name"
						required
						bind:value={displayName}
						placeholder="Budi Santoso"
					/>
				</Field.Field>

				<div class="grid gap-3 sm:grid-cols-2">
					<Field.Field>
						<Field.FieldLabel for="usr-username">
							Username
							<span class="text-destructive" aria-hidden="true">*</span>
						</Field.FieldLabel>
						<Input
							id="usr-username"
							required
							autocomplete="off"
							bind:value={username}
							placeholder="budi.santoso"
						/>
					</Field.Field>

					<Field.Field>
						<Field.FieldLabel for="usr-role">Peran</Field.FieldLabel>
						<Select.Root
							type="single"
							value={role}
							onValueChange={(value) => {
								if (
									value === 'student' ||
									value === 'teacher' ||
									value === 'admin'
								) {
									role = value;
								}
							}}
						>
							<Select.Trigger id="usr-role">{roleLabel}</Select.Trigger>
							<Select.Content>
								<Select.Group>
									{#each ROLE_OPTIONS as opt (opt.value)}
										<Select.Item value={opt.value} label={opt.label}>
											{opt.label}
										</Select.Item>
									{/each}
								</Select.Group>
							</Select.Content>
						</Select.Root>
					</Field.Field>
				</div>

				<Field.Field>
					<Field.FieldLabel for="usr-email">
						Email{#if !isEdit}
							<span class="text-destructive" aria-hidden="true">*</span>
						{/if}
					</Field.FieldLabel>
					<Input
						id="usr-email"
						type="email"
						required={!isEdit}
						bind:value={email}
						placeholder="budi@sekolah.sch.id"
					/>
				</Field.Field>

				<Field.Field>
					<Field.FieldLabel for="usr-gender">
						Jenis Kelamin (opsional)
					</Field.FieldLabel>
					<Select.Root
						type="single"
						value={gender}
						onValueChange={(value) => {
							if (value === '' || value === 'male' || value === 'female') {
								gender = value;
							}
						}}
					>
						<Select.Trigger id="usr-gender">{genderLabel}</Select.Trigger>
						<Select.Content>
							<Select.Group>
								{#each GENDER_OPTIONS as opt (opt.value)}
									<Select.Item value={opt.value} label={opt.label}>
										{opt.label}
									</Select.Item>
								{/each}
							</Select.Group>
						</Select.Content>
					</Select.Root>
				</Field.Field>

				<div class="grid gap-3 sm:grid-cols-2">
					<Field.Field>
						<Field.FieldLabel for="usr-nis">NIS (opsional)</Field.FieldLabel>
						<Input id="usr-nis" bind:value={nis} placeholder="24101" />
					</Field.Field>

					<Field.Field>
						<Field.FieldLabel for="usr-rfid">
							RFID UID (opsional)
						</Field.FieldLabel>
						<Input id="usr-rfid" bind:value={rfidUid} placeholder="A1B2C3D4" />
					</Field.Field>
				</div>

				<Field.Field>
					<Field.FieldLabel for="usr-password">
						Kata Sandi {isEdit ? '(opsional)' : '(min. 8 karakter)'}
					</Field.FieldLabel>
					<PasswordInput
						id="usr-password"
						autocomplete="new-password"
						minlength={8}
						bind:value={password}
						placeholder={isEdit ? 'Biarkan kosong' : 'Opsional untuk OAuth'}
					/>
				</Field.Field>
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
