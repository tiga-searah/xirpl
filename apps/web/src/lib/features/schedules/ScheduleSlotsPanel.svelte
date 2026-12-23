<script lang="ts">
	import IconArrowDown from '@tabler/icons-svelte-runes/icons/arrow-down';
	import IconArrowUp from '@tabler/icons-svelte-runes/icons/arrow-up';
	import IconClock from '@tabler/icons-svelte-runes/icons/clock';
	import IconDeviceFloppy from '@tabler/icons-svelte-runes/icons/device-floppy';
	import IconPencil from '@tabler/icons-svelte-runes/icons/pencil';
	import IconPlus from '@tabler/icons-svelte-runes/icons/plus';
	import IconTrash from '@tabler/icons-svelte-runes/icons/trash';
	import { onMount } from 'svelte';
	import { toast } from 'svelte-sonner';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Badge } from '#lib/components/ui/badge/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import * as Empty from '#lib/components/ui/empty/index.js';
	import * as Field from '#lib/components/ui/field/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import * as Select from '#lib/components/ui/select/index.js';
	import { Skeleton } from '#lib/components/ui/skeleton/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import * as Table from '#lib/components/ui/table/index.js';
	import * as ToggleGroup from '#lib/components/ui/toggle-group/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import {
		formatShortClock,
		getWibDayKey,
	} from '#lib/features/home/schedule-clock.js';
	import { getAuthContext } from '#lib/stores/auth.svelte.js';
	import { can } from '#lib/utils/permissions.js';
	import type { DayOfWeek, ScheduleSlot } from './types.js';

	const DAYS = [
		{ key: 'monday', label: 'Senin' },
		{ key: 'tuesday', label: 'Selasa' },
		{ key: 'wednesday', label: 'Rabu' },
		{ key: 'thursday', label: 'Kamis' },
		{ key: 'friday', label: 'Jumat' },
	] as const;

	const SLOT_TYPE_META = {
		lesson: { label: 'Pelajaran', variant: 'secondary' },
		break: { label: 'Istirahat', variant: 'warning' },
		activity: { label: 'Kegiatan', variant: 'outline' },
	} as const;

	const auth = getAuthContext();
	const todayKey = getWibDayKey(new Date());

	let activeDay = $state<DayOfWeek>(
		DAYS.some((item) => item.key === todayKey) ? todayKey : 'monday',
	);
	let slots = $state<ScheduleSlot[]>([]);
	let loading = $state(true);
	let error = $state<string | null>(null);
	let editOpen = $state(false);
	let saving = $state(false);
	let draftSlots = $state<DraftSlot[]>([]);

	let canManage = $derived(
		can(
			auth.user?.role,
			auth.user?.effectivePermissions,
			'schedules.lessons.update',
		),
	);
	let activeDayLabel = $derived(
		DAYS.find((item) => item.key === activeDay)?.label ?? activeDay,
	);
	let daySlots = $derived(
		slots
			.filter((item) => item.day === activeDay)
			.toSorted((a, b) => a.sortOrder - b.sortOrder),
	);

	async function load() {
		loading = true;
		error = null;
		try {
			slots = unwrapApi(await api.schedules.slots.get()).data;
		} catch (err) {
			if (err instanceof ApiError && err.status === 401) return;
			error =
				err instanceof ApiError
					? err.message
					: 'Template jam bel belum bisa dimuat.';
		} finally {
			loading = false;
		}
	}

	function openEditor() {
		draftSlots = daySlots.map((item) => ({
			key: item.id,
			slotType: item.slotType,
			periodNumber: item.periodNumber === null ? '' : String(item.periodNumber),
			label: item.label,
			startTime: formatShortClock(item.startTime),
			endTime: formatShortClock(item.endTime),
			note: item.note ?? '',
		}));
		editOpen = true;
	}

	function addRow() {
		const prevEnd = draftSlots.at(-1)?.endTime || '07:00';
		const nextPeriod =
			draftSlots.filter((item) => item.slotType === 'lesson').length + 1;
		draftSlots = [
			...draftSlots,
			{
				key: `new-${crypto.randomUUID()}`,
				slotType: 'lesson',
				periodNumber: String(nextPeriod),
				label: `Jam ${nextPeriod}`,
				startTime: prevEnd,
				endTime: prevEnd,
				note: '',
			},
		];
	}

	function moveRow(index: number, delta: number) {
		const next = index + delta;
		if (next < 0 || next >= draftSlots.length) return;
		const copy = [...draftSlots];
		const current = copy[index];
		const target = copy[next];
		if (!current || !target) return;
		copy[index] = target;
		copy[next] = current;
		draftSlots = copy;
	}

	function removeRow(index: number) {
		draftSlots = draftSlots.filter((_, idx) => idx !== index);
	}

	async function saveSlots(event: SubmitEvent) {
		event.preventDefault();
		saving = true;
		try {
			unwrapApi(
				await api.schedules.slots.put({
					day: activeDay,
					items: draftSlots.map((item, idx) => ({
						day: activeDay,
						slotType: item.slotType,
						periodNumber:
							item.slotType === 'lesson' && item.periodNumber.trim() !== ''
								? Number(item.periodNumber)
								: null,
						label: item.label.trim(),
						startTime: item.startTime.trim().slice(0, 5),
						endTime: item.endTime.trim().slice(0, 5),
						note: item.note.trim() || null,
						sortOrder: idx,
					})),
				}),
			);
			toast.success(`Template jam bel ${activeDayLabel} disimpan.`);
			editOpen = false;
			await load();
		} catch (err) {
			toast.error(
				err instanceof ApiError
					? err.message
					: 'Gagal menyimpan template jam bel.',
			);
		} finally {
			saving = false;
		}
	}

	onMount(() => {
		void load();
	});

	interface DraftSlot {
		key: string;
		slotType: 'lesson' | 'break' | 'activity';
		periodNumber: string;
		label: string;
		startTime: string;
		endTime: string;
		note: string;
	}
</script>

<div class="flex flex-col gap-5">
	<div class="flex flex-wrap items-center justify-between gap-3">
		<ToggleGroup.Root
			type="single"
			value={activeDay}
			onValueChange={(value) => {
				if (value) activeDay = value as DayOfWeek;
			}}
			variant="outline"
			size="sm"
			spacing={1}
		>
			{#each DAYS as day (day.key)}
				<ToggleGroup.Item value={day.key}>{day.label}</ToggleGroup.Item>
			{/each}
		</ToggleGroup.Root>

		{#if canManage}
			<Button variant="outline" size="sm" onclick={openEditor}>
				<IconPencil data-icon="inline-start" />
				Atur Jam Bel {activeDayLabel}
			</Button>
		{/if}
	</div>

	{#if error}
		<Alert.Root variant="destructive">
			<Alert.Description
				class="flex flex-wrap items-center justify-between gap-2"
			>
				<span>{error}</span>
				<Button variant="outline" size="sm" onclick={load}>Coba lagi</Button>
			</Alert.Description>
		</Alert.Root>
	{/if}

	{#if loading && slots.length === 0}
		<Skeleton class="h-64 w-full rounded-2xl" />
	{:else if daySlots.length === 0}
		<Empty.Root class="rounded-2xl border-2 border-dashed border-border py-10">
			<Empty.Header>
				<Empty.Media variant="icon"><IconClock /></Empty.Media>
				<Empty.Title>Belum ada template jam bel</Empty.Title>
				<Empty.Description>
					Template jam pelajaran, istirahat, dan kegiatan hari {activeDayLabel}
					belum diatur.
				</Empty.Description>
			</Empty.Header>
		</Empty.Root>
	{:else}
		<div class="overflow-x-auto rounded-2xl border-2 border-border bg-card">
			<Table.Root>
				<Table.Header>
					<Table.Row>
						<Table.Head class="w-28">Waktu</Table.Head>
						<Table.Head class="w-28">Tipe</Table.Head>
						<Table.Head class="w-20 text-center">Jam Ke</Table.Head>
						<Table.Head>Label</Table.Head>
						<Table.Head>Catatan</Table.Head>
					</Table.Row>
				</Table.Header>
				<Table.Body>
					{#each daySlots as slot (slot.id)}
						<Table.Row>
							<Table.Cell class="font-bold text-brand-ink tabular-nums">
								{formatShortClock(slot.startTime)}–{formatShortClock(
									slot.endTime,
								)}
							</Table.Cell>
							<Table.Cell>
								<Badge variant={SLOT_TYPE_META[slot.slotType].variant}>
									{SLOT_TYPE_META[slot.slotType].label}
								</Badge>
							</Table.Cell>
							<Table.Cell class="text-center font-semibold tabular-nums">
								{slot.periodNumber ?? '—'}
							</Table.Cell>
							<Table.Cell class="font-semibold text-foreground">
								{slot.label}
							</Table.Cell>
							<Table.Cell class="text-muted-foreground text-sm">
								{slot.note ?? '—'}
							</Table.Cell>
						</Table.Row>
					{/each}
				</Table.Body>
			</Table.Root>
		</div>
	{/if}
</div>

<Dialog.Root bind:open={editOpen}>
	<Dialog.Content class="max-h-[85svh] overflow-y-auto sm:max-w-3xl">
		<Dialog.Header>
			<Dialog.Title>Atur Jam Bel {activeDayLabel}</Dialog.Title>
			<Dialog.Description>
				Mengganti seluruh slot waktu hari {activeDayLabel} (format 24 jam HH:mm
				WIB).
			</Dialog.Description>
		</Dialog.Header>

		<form class="flex flex-col gap-4" onsubmit={saveSlots}>
			{#if draftSlots.length === 0}
				<p
					class="rounded-xl border-2 border-dashed border-border py-6 text-center text-sm text-muted-foreground"
				>
					Belum ada slot. Klik "Tambah Slot" untuk mulai menyusun.
				</p>
			{:else}
				<div class="flex flex-col gap-3">
					{#each draftSlots as row, index (row.key)}
						<div
							class="flex flex-col gap-3 rounded-xl border-2 border-border bg-muted/20 p-3"
						>
							<div class="grid gap-2 sm:grid-cols-[130px_80px_1fr_1fr_1fr]">
								<Field.Field>
									<Field.FieldLabel for={`slot-type-${row.key}`}>
										Tipe
									</Field.FieldLabel>
									<Select.Root
										type="single"
										value={row.slotType}
										onValueChange={(value) => {
											if (
												value === 'lesson' ||
												value === 'break' ||
												value === 'activity'
											) {
												row.slotType = value;
											}
										}}
									>
										<Select.Trigger id={`slot-type-${row.key}`}>
											{SLOT_TYPE_META[row.slotType].label}
										</Select.Trigger>
										<Select.Content>
											<Select.Group>
												<Select.Item value="lesson" label="Pelajaran">
													Pelajaran
												</Select.Item>
												<Select.Item value="break" label="Istirahat">
													Istirahat
												</Select.Item>
												<Select.Item value="activity" label="Kegiatan">
													Kegiatan
												</Select.Item>
											</Select.Group>
										</Select.Content>
									</Select.Root>
								</Field.Field>

								<Field.Field>
									<Field.FieldLabel for={`slot-period-${row.key}`}>
										Jam Ke
									</Field.FieldLabel>
									<Input
										id={`slot-period-${row.key}`}
										type="number"
										min="0"
										disabled={row.slotType !== 'lesson'}
										bind:value={row.periodNumber}
										placeholder="—"
									/>
								</Field.Field>

								<Field.Field>
									<Field.FieldLabel for={`slot-label-${row.key}`}>
										Label
									</Field.FieldLabel>
									<Input
										id={`slot-label-${row.key}`}
										required
										bind:value={row.label}
										placeholder="Jam 1"
									/>
								</Field.Field>

								<Field.Field>
									<Field.FieldLabel for={`slot-start-${row.key}`}>
										Mulai
									</Field.FieldLabel>
									<Input
										id={`slot-start-${row.key}`}
										type="time"
										required
										bind:value={row.startTime}
									/>
								</Field.Field>

								<Field.Field>
									<Field.FieldLabel for={`slot-end-${row.key}`}>
										Selesai
									</Field.FieldLabel>
									<Input
										id={`slot-end-${row.key}`}
										type="time"
										required
										bind:value={row.endTime}
									/>
								</Field.Field>
							</div>

							<div class="flex flex-wrap items-end gap-2">
								<Field.Field class="min-w-44 flex-1">
									<Field.FieldLabel for={`slot-note-${row.key}`}>
										Catatan (opsional)
									</Field.FieldLabel>
									<Input
										id={`slot-note-${row.key}`}
										bind:value={row.note}
										placeholder="Upacara / istirahat siang"
									/>
								</Field.Field>

								<div class="flex items-center gap-1">
									<Tooltip.Root>
										<Tooltip.Trigger>
											{#snippet child({ props })}
												<Button
													{...props}
													type="button"
													variant="outline"
													size="icon-sm"
													aria-label="Naikkan slot"
													disabled={index === 0}
													onclick={() => moveRow(index, -1)}
												>
													<IconArrowUp />
												</Button>
											{/snippet}
										</Tooltip.Trigger>
										<Tooltip.Content>Naikkan</Tooltip.Content>
									</Tooltip.Root>

									<Tooltip.Root>
										<Tooltip.Trigger>
											{#snippet child({ props })}
												<Button
													{...props}
													type="button"
													variant="outline"
													size="icon-sm"
													aria-label="Turunkan slot"
													disabled={index === draftSlots.length - 1}
													onclick={() => moveRow(index, 1)}
												>
													<IconArrowDown />
												</Button>
											{/snippet}
										</Tooltip.Trigger>
										<Tooltip.Content>Turunkan</Tooltip.Content>
									</Tooltip.Root>

									<Tooltip.Root>
										<Tooltip.Trigger>
											{#snippet child({ props })}
												<Button
													{...props}
													type="button"
													variant="ghost"
													size="icon-sm"
													aria-label="Hapus slot"
													onclick={() => removeRow(index)}
												>
													<IconTrash />
												</Button>
											{/snippet}
										</Tooltip.Trigger>
										<Tooltip.Content>Hapus</Tooltip.Content>
									</Tooltip.Root>
								</div>
							</div>
						</div>
					{/each}
				</div>
			{/if}

			<Button
				type="button"
				variant="outline"
				size="sm"
				class="w-fit"
				onclick={addRow}
			>
				<IconPlus data-icon="inline-start" />
				Tambah Slot
			</Button>

			<Dialog.Footer>
				<Button
					type="button"
					variant="outline"
					disabled={saving}
					onclick={() => (editOpen = false)}
				>
					Batal
				</Button>
				<Button type="submit" disabled={saving}>
					{#if saving}
						<Spinner data-icon="inline-start" />
					{:else}
						<IconDeviceFloppy data-icon="inline-start" />
					{/if}
					Simpan Template
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
