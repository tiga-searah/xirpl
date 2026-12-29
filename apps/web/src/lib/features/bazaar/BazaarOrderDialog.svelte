<script lang="ts">
	import { toast } from 'svelte-sonner';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import { Textarea } from '#lib/components/ui/textarea/index.js';
	import { getGamificationContext } from '#lib/stores/gamification.svelte.js';

	let {
		open = $bindable(false),
		onCreated,
	}: {
		open: boolean;
		onCreated: () => void;
	} = $props();

	const gamification = getGamificationContext();

	let buyerName = $state('');
	let sellerName = $state('');
	let foodQty = $state('0');
	let drinkQty = $state('0');
	let flavorsText = $state('');
	let location = $state('');
	let notes = $state('');
	let saving = $state(false);

	async function submitOrder(event: SubmitEvent) {
		event.preventDefault();
		saving = true;
		try {
			const result = unwrapApi(
				await api.activities.bazaar.orders.post({
					buyerName: buyerName.trim(),
					sellerName: sellerName.trim(),
					foodQty: Number(foodQty) || 0,
					drinkQty: Number(drinkQty) || 0,
					foodFlavors: flavorsText
						.split(',')
						.map((item) => item.trim())
						.filter(Boolean),
					location: location.trim() || null,
					notes: notes.trim() || null,
				}),
			);
			if (result.gamification) gamification.enqueue(result.gamification);
			toast.success('Pesanan bazar ditambahkan.');
			open = false;
			buyerName = '';
			sellerName = '';
			foodQty = '0';
			drinkQty = '0';
			flavorsText = '';
			location = '';
			notes = '';
			onCreated();
		} catch (err) {
			toast.error(
				err instanceof ApiError ? err.message : 'Pesanan gagal disimpan.',
			);
		} finally {
			saving = false;
		}
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="sm:max-w-md">
		<Dialog.Header>
			<Dialog.Title>Catat pesanan baru</Dialog.Title>
			<Dialog.Description>
				Total harga dihitung otomatis oleh server berdasarkan jumlah item.
			</Dialog.Description>
		</Dialog.Header>

		<form class="flex flex-col gap-4" onsubmit={submitOrder}>
			<Field.FieldGroup>
				<Field.Field>
					<Field.FieldLabel for="bz-buyer">
						Nama pelanggan
						<span class="text-destructive" aria-hidden="true">*</span>
					</Field.FieldLabel>
					<Input
						id="bz-buyer"
						bind:value={buyerName}
						placeholder="Siapa yang memesan?"
						required
					/>
				</Field.Field>
				<Field.Field>
					<Field.FieldLabel for="bz-seller">
						Nama penjual
						<span class="text-destructive" aria-hidden="true">*</span>
					</Field.FieldLabel>
					<Input
						id="bz-seller"
						bind:value={sellerName}
						placeholder="Siswa yang menerima pesanan"
						required
					/>
				</Field.Field>
				<div class="grid grid-cols-2 gap-3">
					<Field.Field>
						<Field.FieldLabel for="bz-food">Pangsit Sitt</Field.FieldLabel>
						<Input id="bz-food" type="number" min={0} bind:value={foodQty} />
					</Field.Field>
					<Field.Field>
						<Field.FieldLabel for="bz-drink">
							Es Lemon Tea Mager
						</Field.FieldLabel>
						<Input id="bz-drink" type="number" min={0} bind:value={drinkQty} />
					</Field.Field>
				</div>
				<Field.Field>
					<Field.FieldLabel for="bz-flavors">
						Varian rasa (pisahkan koma)
					</Field.FieldLabel>
					<Input
						id="bz-flavors"
						bind:value={flavorsText}
						placeholder="Pedas, Balado, Manis, Original"
					/>
				</Field.Field>
				<Field.Field>
					<Field.FieldLabel for="bz-loc">
						Lokasi / Kelas (opsional)
					</Field.FieldLabel>
					<Input id="bz-loc" bind:value={location} />
				</Field.Field>
				<Field.Field>
					<Field.FieldLabel for="bz-notes">Catatan (opsional)</Field.FieldLabel>
					<Textarea id="bz-notes" bind:value={notes} rows={2} />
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
					Tambah pesanan
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
