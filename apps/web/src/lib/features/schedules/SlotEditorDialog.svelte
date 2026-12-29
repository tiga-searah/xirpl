<script lang="ts">
	import IconArrowDown from '@tabler/icons-svelte-runes/icons/arrow-down';
	import IconArrowUp from '@tabler/icons-svelte-runes/icons/arrow-up';
	import IconDeviceFloppy from '@tabler/icons-svelte-runes/icons/device-floppy';
	import IconPlus from '@tabler/icons-svelte-runes/icons/plus';
	import IconTrash from '@tabler/icons-svelte-runes/icons/trash';
	import { toast } from 'svelte-sonner';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import TimePicker from '#lib/components/shared/TimePicker.svelte';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import * as Select from '#lib/components/ui/select/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import { formatShortClock } from '#lib/features/home/schedule-clock.js';
	import type { DayOfWeek, ScheduleLesson, ScheduleSlot } from './types.js';

	interface DraftSlot {
		key: string;
		slotType: 'lesson' | 'break' | 'activity';
		periodNumber: string;
		label: string;
		startTime: string;
		endTime: string;
		note: string;
	}

	const DAYS = [
		{ key: 'monday', label: 'Senin' },
		{ key: 'tuesday', label: 'Selasa' },
		{ key: 'wednesday', label: 'Rabu' },
		{ key: 'thursday', label: 'Kamis' },
		{ key: 'friday', label: 'Jumat' },
	] as const;

	const SLOT_TYPE_META = {
		lesson: { label: 'Pelajaran' },
		break: { label: 'Istirahat' },
		activity: { label: 'Kegiatan' },
	} as const;

	let {
		open = $bindable(false),
		editorDay = $bindable<DayOfWeek>('monday'),
		slots,
		lessons,
		onSaved,
	}: {
		open: boolean;
		editorDay: DayOfWeek;
		slots: ScheduleSlot[];
		lessons: ScheduleLesson[];
		onSaved: () => void;
	} = $props();

	let saving = $state(false);
	let draftSlots = $state<DraftSlot[]>([]);
	let wasOpen = false;

	let editorDayLabel = $derived(
		DAYS.find((item) => item.key === editorDay)?.label ?? editorDay,
	);

	function loadDraftForDay(day: DayOfWeek) {
		const source = slots
			.filter((item) => item.day === day)
			.toSorted((a, b) => a.sortOrder - b.sortOrder);
		draftSlots = source.map((item) => ({
			key: item.id,
			slotType: item.slotType,
			periodNumber: item.periodNumber === null ? '' : String(item.periodNumber),
			label: item.label,
			startTime: formatShortClock(item.startTime),
			endTime: formatShortClock(item.endTime),
			note: item.note ?? '',
		}));
	}

	$effect(() => {
		if (open && !wasOpen) {
			loadDraftForDay(editorDay);
		}
		wasOpen = open;
	});

	function findLessonForSlot(
		day: DayOfWeek,
		periodNumber: number | null,
	): ScheduleLesson | null {
		if (periodNumber === null || !Number.isFinite(periodNumber)) return null;
		return (
			lessons.find(
				(item) =>
					item.day === day &&
					item.startPeriod <= periodNumber &&
					periodNumber <= item.endPeriod,
			) ?? null
		);
	}

	function handleEditorDayChange(nextDay: string) {
		if (!DAYS.some((item) => item.key === nextDay)) return;
		editorDay = nextDay as DayOfWeek;
		loadDraftForDay(editorDay);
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
		const targetDay = editorDay;
		const targetLabel =
			DAYS.find((item) => item.key === targetDay)?.label ?? targetDay;
		saving = true;
		try {
			unwrapApi(
				await api.schedules.slots.put({
					day: targetDay,
					items: draftSlots.map((item, idx) => ({
						day: targetDay,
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
			toast.success(`Template jam bel ${targetLabel} disimpan.`);
			open = false;
			onSaved();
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
</script>

<Dialog.Root bind:open>
	<Dialog.Content class="max-h-[85svh] overflow-y-auto sm:max-w-4xl">
		<Dialog.Header>
			<div class="flex flex-wrap items-center justify-between gap-3 pr-6">
				<div>
					<Dialog.Title>Atur Jam Bel {editorDayLabel}</Dialog.Title>
					<Dialog.Description>Format 24 jam HH:mm WIB</Dialog.Description>
				</div>
				<Select.Root
					type="single"
					value={editorDay}
					onValueChange={handleEditorDayChange}
				>
					<Select.Trigger size="sm" aria-label="Pilih hari">
						{editorDayLabel}
					</Select.Trigger>
					<Select.Content>
						<Select.Group>
							{#each DAYS as day (day.key)}
								<Select.Item value={day.key} label={day.label}>
									{day.label}
								</Select.Item>
							{/each}
						</Select.Group>
					</Select.Content>
				</Select.Root>
			</div>
		</Dialog.Header>

		<form class="flex flex-col gap-4" onsubmit={saveSlots}>
			{#if draftSlots.length === 0}
				<p
					class="rounded-xl border border-border bg-muted/30 py-10 text-center text-sm text-muted-foreground"
				>
					Belum ada slot jam bel
				</p>
			{:else}
				<div class="overflow-hidden rounded-xl border border-border">
					<div
						class="hidden grid-cols-[28px_116px_56px_1fr_92px_92px_1fr_88px] items-center gap-2 border-b border-border bg-muted/40 px-3 py-2 text-xs font-medium text-muted-foreground lg:grid"
					>
						<span class="text-center">#</span>
						<span>Tipe</span>
						<span class="text-center">Ke</span>
						<span>Label</span>
						<span>Mulai</span>
						<span>Selesai</span>
						<span>Catatan</span>
						<span class="sr-only">Aksi</span>
					</div>

					<div class="divide-y divide-border/70">
						{#each draftSlots as row, index (row.key)}
							{const draftMatchedLesson = $derived(
								row.slotType === 'lesson' && row.periodNumber.trim() !== ''
									? findLessonForSlot(editorDay, Number(row.periodNumber))
									: null,
							)}
							<div class="flex flex-col gap-1.5 px-3 py-2.5">
								<div
									class="grid grid-cols-2 items-center gap-2 lg:grid-cols-[28px_116px_56px_1fr_92px_92px_1fr_88px]"
								>
									<span
										class="hidden text-center font-mono text-xs text-muted-foreground tabular-nums lg:block"
									>
										{index + 1}
									</span>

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
										<Select.Trigger
											id={`slot-type-${row.key}`}
											size="sm"
											aria-label={`Tipe slot ${index + 1}`}
											class="w-full"
										>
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

									<Input
										id={`slot-period-${row.key}`}
										type="number"
										min="0"
										disabled={row.slotType !== 'lesson'}
										bind:value={row.periodNumber}
										placeholder="-"
										aria-label={`Jam ke slot ${index + 1}`}
										class="h-8 px-2 text-center tabular-nums"
									/>

									<Input
										id={`slot-label-${row.key}`}
										required
										bind:value={row.label}
										placeholder="Jam 1"
										aria-label={`Label slot ${index + 1}`}
										class="col-span-2 h-8 lg:col-span-1"
									/>

									<TimePicker
										id={`slot-start-${row.key}`}
										bind:value={row.startTime}
									/>

									<TimePicker
										id={`slot-end-${row.key}`}
										bind:value={row.endTime}
									/>

									<Input
										id={`slot-note-${row.key}`}
										bind:value={row.note}
										placeholder="Catatan"
										aria-label={`Catatan slot ${index + 1}`}
										class="col-span-2 h-8 lg:col-span-1"
									/>

									<div
										class="col-span-2 flex items-center justify-end gap-0.5 lg:col-span-1"
									>
										<Tooltip.Root>
											<Tooltip.Trigger>
												{#snippet child({ props })}
													<Button
														{...props}
														type="button"
														variant="ghost"
														size="icon-xs"
														aria-label="Naikkan slot"
														disabled={index === 0}
														onclick={() => moveRow(index, -1)}
													>
														<IconArrowUp stroke={1.75} />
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
														variant="ghost"
														size="icon-xs"
														aria-label="Turunkan slot"
														disabled={index === draftSlots.length - 1}
														onclick={() => moveRow(index, 1)}
													>
														<IconArrowDown stroke={1.75} />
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
														size="icon-xs"
														aria-label="Hapus slot"
														class="text-muted-foreground hover:text-destructive"
														onclick={() => removeRow(index)}
													>
														<IconTrash stroke={1.75} />
													</Button>
												{/snippet}
											</Tooltip.Trigger>
											<Tooltip.Content>Hapus</Tooltip.Content>
										</Tooltip.Root>
									</div>
								</div>

								{#if draftMatchedLesson}
									<p
										class="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground lg:pl-9"
									>
										<span class="font-medium text-foreground">
											{draftMatchedLesson.subject}
										</span>
										{#if draftMatchedLesson.teacher}
											<span>· {draftMatchedLesson.teacher.displayName}</span>
										{/if}
										{#if draftMatchedLesson.room}
											<span>· {draftMatchedLesson.room}</span>
										{/if}
									</p>
								{/if}
							</div>
						{/each}
					</div>
				</div>
			{/if}

			<Dialog.Footer
				class="flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:items-center"
			>
				<Button
					type="button"
					variant="outline"
					size="sm"
					class="sm:mr-auto"
					onclick={addRow}
				>
					<IconPlus data-icon="inline-start" stroke={1.75} />
					Tambah slot
				</Button>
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
					{:else}
						<IconDeviceFloppy data-icon="inline-start" stroke={1.75} />
					{/if}
					Simpan
				</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
