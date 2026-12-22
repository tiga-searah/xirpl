<script lang="ts">
	import { onMount } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import PageHero from '#lib/components/shared/PageHero.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { Switch } from '#lib/components/ui/switch/index.js';

	interface UserSettings {
		pushCheckinReminder: boolean;
		pushJournalReminder: boolean;
		pushAnnouncements: boolean;
		emailAnnouncements: boolean;
		pushAwards: boolean;
	}

	const ITEMS: {
		key: keyof UserSettings;
		label: string;
		desc: string;
	}[] = [
		{
			key: 'pushCheckinReminder',
			label: 'Pengingat Check-in (Push)',
			desc: 'Ingatkan sebelum batas waktu check-in pagi berakhir.',
		},
		{
			key: 'pushJournalReminder',
			label: 'Pengingat Jurnal (Push)',
			desc: 'Ingatkan mengisi jurnal kebiasaan sebelum pergantian hari.',
		},
		{
			key: 'pushAnnouncements',
			label: 'Pengumuman (Push)',
			desc: 'Terima push notification saat ada pengumuman baru.',
		},
		{
			key: 'emailAnnouncements',
			label: 'Pengumuman (Email)',
			desc: 'Kirim salinan pengumuman penting ke email akun.',
		},
		{
			key: 'pushAwards',
			label: 'Penghargaan & Lencana (Push)',
			desc: 'Notifikasi saat kamu meraih badge atau peringkat baru.',
		},
	];

	let settings = $state<UserSettings | null>(null);
	let loading = $state(true);
	let savingKey = $state<string | null>(null);
	let error = $state<string | null>(null);

	async function load() {
		loading = true;
		error = null;
		try {
			const response = await api.users.me.settings.get();
			settings = unwrapApi(response).data as UserSettings;
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) return;
			error =
				err instanceof ApiError ? err.message : 'Pengaturan belum bisa dimuat.';
		} finally {
			loading = false;
		}
	}

	async function updateSetting(key: keyof UserSettings, value: boolean) {
		if (!settings) return;
		savingKey = key;
		try {
			const response = await api.users.me.settings.patch({ [key]: value });
			settings = unwrapApi(response).data as UserSettings;
			toast.success('Preferensi notifikasi disimpan.');
		} catch (err) {
			toast.error(
				err instanceof ApiError ? err.message : 'Gagal menyimpan pengaturan.',
			);
		} finally {
			savingKey = null;
		}
	}

	onMount(() => {
		void load();
	});
</script>

<svelte:head>
	<title>Pengaturan · XI RPL</title>
</svelte:head>

<div class="flex flex-col gap-8">
	<PageHero
		pill="Pengaturan"
		title="Pengaturan Akun"
		desc="Kelola preferensi pengiriman notifikasi push dan email. Kotak masuk aplikasi tetap selalu aktif."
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
	{:else if loading && !settings}
		<Skeleton class="h-64 w-full rounded-2xl" />
	{:else if settings}
		<Card.Root class="max-w-xl">
			<Card.Header>
				<Card.Title class="font-display text-xl">Notifikasi</Card.Title>
				<Card.Description>
					Notifikasi dalam aplikasi (ikon lonceng) tetap tersimpan meskipun
					saluran eksternal dimatikan.
				</Card.Description>
			</Card.Header>
			<Card.Content>
				<Field.FieldGroup>
					{#each ITEMS as item (item.key)}
						<Field.Field orientation="horizontal" class="justify-between gap-4">
							<div>
								<Field.FieldLabel for={`set-${item.key}`} class="font-bold">
									{item.label}
								</Field.FieldLabel>
								<Field.FieldDescription>{item.desc}</Field.FieldDescription>
							</div>
							<Switch
								id={`set-${item.key}`}
								checked={settings[item.key]}
								disabled={savingKey === item.key}
								onCheckedChange={(checked) =>
									updateSetting(item.key, Boolean(checked))}
							/>
						</Field.Field>
					{/each}
				</Field.FieldGroup>
			</Card.Content>
		</Card.Root>
	{/if}
</div>
