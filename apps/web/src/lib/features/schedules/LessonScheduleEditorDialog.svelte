<script lang="ts">
	import IconAlertCircle from '@tabler/icons-svelte-runes/icons/alert-circle';
	import IconCheck from '@tabler/icons-svelte-runes/icons/check';
	import IconDeviceFloppy from '@tabler/icons-svelte-runes/icons/device-floppy';
	import IconMapPin from '@tabler/icons-svelte-runes/icons/map-pin';
	import IconPencil from '@tabler/icons-svelte-runes/icons/pencil';
	import IconPlus from '@tabler/icons-svelte-runes/icons/plus';
	import IconRotate2 from '@tabler/icons-svelte-runes/icons/rotate-2';
	import IconTrash from '@tabler/icons-svelte-runes/icons/trash';
	import IconUser from '@tabler/icons-svelte-runes/icons/user';
	import { flip } from 'svelte/animate';
	import { cubicOut } from 'svelte/easing';
	import { fade, fly, slide } from 'svelte/transition';
	import { toast } from 'svelte-sonner';
	import { api } from '#lib/api/client.js';
	import { ApiError, unwrapApi } from '#lib/api/envelope.js';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import * as AlertDialog from '#lib/components/ui/alert-dialog/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
	import * as Dialog from '#lib/components/ui/dialog/index.js';
	import { Input } from '#lib/components/ui/input/index.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { Spinner } from '#lib/components/ui/spinner/index.js';
	import * as Tooltip from '#lib/components/ui/tooltip/index.js';
	import { formatShortClock } from '#lib/features/home/schedule-clock.js';
	import { cn } from '#lib/utils/cn.js';
	import ColorWheelPicker from './ColorWheelPicker.svelte';
	import {
		getSubjectColor,
		getSubjectRawOverride,
		getSubjectSwatchStyle,
		normalizeHexColor,
		SUBJECT_COLOR_PRESETS,
	} from './subject-colors.js';
	import type { DayOfWeek, ScheduleLesson, ScheduleSlot } from './types.js';

	interface DraftLesson {
		uid: string;
		day: DayOfWeek;
		startPeriod: number;
		endPeriod: number;
		subject: string;
		color: string | null;
		teacherId: string | null;
		teacherName: string;
		room: string;
	}

	interface DayMeta {
		key: DayOfWeek;
		label: string;
		shortLabel: string;
	}

	interface Props {
		open?: boolean;
		initialDay: DayOfWeek;
		lessons: ScheduleLesson[];
		slots: ScheduleSlot[];
		colorOverrides: Record<string, string>;
		onColorChange: (subject: string, presetKey: string | null) => void;
		onSaved: () => Promise<void> | void;
	}

	const DAYS: DayMeta[] = [
		{ key: 'monday', label: 'Senin', shortLabel: 'Sen' },
		{ key: 'tuesday', label: 'Selasa', shortLabel: 'Sel' },
		{ key: 'wednesday', label: 'Rabu', shortLabel: 'Rab' },
		{ key: 'thursday', label: 'Kamis', shortLabel: 'Kam' },
		{ key: 'friday', label: 'Jumat', shortLabel: 'Jum' },
	];

	let {
		open = $bindable(false),
		initialDay,
		lessons,
		slots,
		colorOverrides,
		onColorChange,
		onSaved,
	}: Props = $props();

	let uidCounter = 0;
	function nextUid(): string {
		uidCounter += 1;
		return `draft-${uidCounter}`;
	}

	function createEmptyDraftMap(): Record<DayOfWeek, DraftLesson[]> {
		return {
			monday: [],
			tuesday: [],
			wednesday: [],
			thursday: [],
			friday: [],
			saturday: [],
			sunday: [],
		};
	}

	function buildDraftMap(
		source: ScheduleLesson[],
	): Record<DayOfWeek, DraftLesson[]> {
		const map = createEmptyDraftMap();
		for (const day of DAYS) {
			map[day.key] = source
				.filter((item) => item.day === day.key)
				.toSorted((a, b) => a.startPeriod - b.startPeriod)
				.map((item) => ({
					uid: nextUid(),
					day: day.key,
					startPeriod: item.startPeriod,
					endPeriod: item.endPeriod,
					subject: item.subject,
					color: item.color ?? null,
					teacherId: item.teacherId ?? null,
					teacherName: item.teacher?.displayName ?? '',
					room: item.room ?? '',
				}));
		}
		return map;
	}

	function cloneDayItems(items: DraftLesson[]): DraftLesson[] {
		return items.map((item) => ({ ...item }));
	}

	function serializeDay(items: DraftLesson[]): string {
		const normalized = items
			.toSorted(
				(a, b) =>
					a.startPeriod - b.startPeriod ||
					a.endPeriod - b.endPeriod ||
					a.subject.localeCompare(b.subject),
			)
			.map((item) => ({
				startPeriod: Number(item.startPeriod),
				endPeriod: Number(item.endPeriod),
				subject: item.subject.trim(),
				color: item.color?.trim() || null,
				teacherId: item.teacherId ?? null,
				room: item.room.trim() || null,
			}));
		return JSON.stringify(normalized);
	}

	let draftByDay = $state<Record<DayOfWeek, DraftLesson[]>>(
		createEmptyDraftMap(),
	);
	let originalByDay = $state<Record<DayOfWeek, DraftLesson[]>>(
		createEmptyDraftMap(),
	);
	let selectedDay = $state<DayOfWeek>('monday');
	let transitionDirection = $state(1);
	let wasOpen = false;

	// Inline form state (editingUid === null means creating a new session)
	let formOpen = $state(false);
	let editingUid = $state<string | null>(null);
	let formSubject = $state('');
	let formTeacher = $state('');
	let formRoom = $state('');
	let formPeriodStart = $state<number>(1);
	let formPeriodEnd = $state<number>(1);
	let formColorValue = $state<string | null>(null);
	let formHexInput = $state('');
	let formHexError = $state<string | null>(null);
	let formError = $state<string | null>(null);

	// Save & error state
	let saving = $state(false);
	let saveError = $state<string | null>(null);

	// Confirmation dialogs
	let pendingDelete = $state<DraftLesson | null>(null);
	let resetConfirmOpen = $state(false);

	// Re-initialize snapshot only when opening the dialog so viewport resizes
	// and background prop updates never wipe unsaved edits.
	$effect(() => {
		if (open && !wasOpen) {
			const snapshot = buildDraftMap(lessons);
			draftByDay = snapshot;
			originalByDay = {
				monday: cloneDayItems(snapshot.monday),
				tuesday: cloneDayItems(snapshot.tuesday),
				wednesday: cloneDayItems(snapshot.wednesday),
				thursday: cloneDayItems(snapshot.thursday),
				friday: cloneDayItems(snapshot.friday),
				saturday: cloneDayItems(snapshot.saturday),
				sunday: cloneDayItems(snapshot.sunday),
			};
			selectedDay = DAYS.some((day) => day.key === initialDay)
				? initialDay
				: 'monday';
			formOpen = false;
			editingUid = null;
			formColorValue = null;
			formHexInput = '';
			formHexError = null;
			formError = null;
			saveError = null;
			pendingDelete = null;
			resetConfirmOpen = false;
		}
		wasOpen = open;
	});

	let selectedDayIndex = $derived(
		Math.max(
			0,
			DAYS.findIndex((day) => day.key === selectedDay),
		),
	);

	let selectedDayLabel = $derived(
		DAYS.find((day) => day.key === selectedDay)?.label ?? selectedDay,
	);

	let currentLessons = $derived(draftByDay[selectedDay] ?? []);

	let lessonSlotsByDay = $derived.by(() => {
		const map = new Map<DayOfWeek, ScheduleSlot[]>();
		for (const day of DAYS) {
			const filtered = slots
				.filter(
					(slot) =>
						slot.day === day.key &&
						slot.slotType === 'lesson' &&
						slot.periodNumber !== null,
				)
				.toSorted((a, b) => (a.periodNumber ?? 0) - (b.periodNumber ?? 0));
			map.set(day.key, filtered);
		}
		return map;
	});

	function getDayLessonSlots(day: DayOfWeek): ScheduleSlot[] {
		return lessonSlotsByDay.get(day) ?? [];
	}

	function getDayPeriodBounds(day: DayOfWeek): {
		min: number;
		max: number;
		hasSlots: boolean;
		validPeriods: Set<number>;
	} {
		const daySlots = getDayLessonSlots(day);
		if (daySlots.length === 0) {
			return {
				min: 0,
				max: 11,
				hasSlots: false,
				validPeriods: new Set<number>(),
			};
		}
		const periods = daySlots
			.map((slot) => slot.periodNumber)
			.filter((value): value is number => value !== null);
		return {
			min: Math.min(...periods),
			max: Math.max(...periods),
			hasSlots: true,
			validPeriods: new Set(periods),
		};
	}

	function getPeriodTimeRange(
		day: DayOfWeek,
		start: number,
		end: number,
	): { startTime: string; endTime: string } | null {
		const daySlots = getDayLessonSlots(day);
		const startSlot = daySlots.find((slot) => slot.periodNumber === start);
		const endSlot = daySlots.find((slot) => slot.periodNumber === end);
		if (!startSlot || !endSlot) return null;
		return {
			startTime: formatShortClock(startSlot.startTime),
			endTime: formatShortClock(endSlot.endTime),
		};
	}

	function formatPeriodLabel(start: number, end: number): string {
		return start === end ? `Jam ${start}` : `Jam ${start}–${end}`;
	}

	function getDayTimeSummary(day: DayOfWeek): string {
		const items = draftByDay[day] ?? [];
		if (items.length === 0) return 'Kosong';
		const first = items[0];
		const last = items[items.length - 1];
		const firstRange = getPeriodTimeRange(
			day,
			first.startPeriod,
			first.endPeriod,
		);
		const lastRange = getPeriodTimeRange(day, last.startPeriod, last.endPeriod);
		if (firstRange && lastRange) {
			return `${firstRange.startTime}–${lastRange.endTime}`;
		}
		return `Jam ${first.startPeriod}–${last.endPeriod}`;
	}

	let currentBounds = $derived(getDayPeriodBounds(selectedDay));

	let formTimePreview = $derived.by(() => {
		const start = Number(formPeriodStart);
		const end = Number(formPeriodEnd);
		if (
			!Number.isInteger(start) ||
			!Number.isInteger(end) ||
			start < 0 ||
			end < start
		) {
			return null;
		}
		if (currentBounds.hasSlots) {
			for (let p = start; p <= end; p += 1) {
				if (!currentBounds.validPeriods.has(p)) return null;
			}
		}
		const range = getPeriodTimeRange(selectedDay, start, end);
		return {
			label: formatPeriodLabel(start, end),
			range,
		};
	});

	let activeFormColor = $derived.by(() => {
		if (formColorValue) {
			const match = SUBJECT_COLOR_PRESETS.find(
				(preset) => preset.key === formColorValue,
			);
			if (match) return match;
			const hex = normalizeHexColor(formColorValue);
			if (hex) {
				return {
					key: hex,
					label: hex.toUpperCase(),
					swatch: '',
					hex,
					cellBg: '',
					border: '',
					text: 'text-foreground',
					mutedText: 'text-muted-foreground',
					customHex: hex,
				};
			}
		}
		return getSubjectColor(formSubject || 'Pelajaran', colorOverrides);
	});

	let isCustomHexSelected = $derived(
		Boolean(formColorValue && normalizeHexColor(formColorValue)),
	);

	let dirtyDays = $derived(
		DAYS.filter(
			(day) =>
				serializeDay(draftByDay[day.key] ?? []) !==
				serializeDay(originalByDay[day.key] ?? []),
		).map((day) => day.key),
	);

	let isCurrentDayDirty = $derived(dirtyDays.includes(selectedDay));
	let isAnyDirty = $derived(dirtyDays.length > 0);

	let activeDayCount = $derived(
		DAYS.filter((day) => (draftByDay[day.key]?.length ?? 0) > 0).length,
	);

	let totalLessons = $derived(
		DAYS.reduce((sum, day) => sum + (draftByDay[day.key]?.length ?? 0), 0),
	);

	let maxLessonsPerDay = $derived(
		Math.max(1, ...DAYS.map((day) => draftByDay[day.key]?.length ?? 0)),
	);

	function selectDay(day: DayOfWeek) {
		if (day === selectedDay) return;
		const nextIdx = DAYS.findIndex((item) => item.key === day);
		transitionDirection = nextIdx > selectedDayIndex ? 1 : -1;
		selectedDay = day;
		closeForm();
	}

	function suggestNextStartPeriod(): number {
		const bounds = getDayPeriodBounds(selectedDay);
		const items = draftByDay[selectedDay] ?? [];
		if (items.length === 0) {
			return bounds.hasSlots ? bounds.min : 1;
		}
		const lastEnd = Math.max(...items.map((item) => item.endPeriod));
		const candidate = lastEnd + 1;
		if (!bounds.hasSlots) return candidate;
		if (bounds.validPeriods.has(candidate)) return candidate;
		const unused = [...bounds.validPeriods]
			.toSorted((a, b) => a - b)
			.find(
				(period) =>
					!items.some(
						(item) => period >= item.startPeriod && period <= item.endPeriod,
					),
			);
		return unused ?? bounds.min;
	}

	function openCreateForm() {
		if (formOpen && editingUid === null) {
			closeForm();
			return;
		}
		const nextStart = suggestNextStartPeriod();
		editingUid = null;
		formSubject = '';
		formTeacher = '';
		formRoom = '';
		formPeriodStart = nextStart;
		formPeriodEnd = nextStart;
		formColorValue = null;
		formHexInput = getSubjectColor(
			'Pelajaran',
			colorOverrides,
		).hex.toUpperCase();
		formHexError = null;
		formError = null;
		formOpen = true;
	}

	function openEditForm(lesson: DraftLesson) {
		if (formOpen && editingUid === lesson.uid) {
			closeForm();
			return;
		}
		editingUid = lesson.uid;
		formSubject = lesson.subject;
		formTeacher = lesson.teacherName;
		formRoom = lesson.room;
		formPeriodStart = lesson.startPeriod;
		formPeriodEnd = lesson.endPeriod;
		formColorValue =
			getSubjectRawOverride(lesson.subject, colorOverrides) ??
			lesson.color ??
			null;
		formHexInput = getSubjectColor(
			lesson.subject,
			colorOverrides,
		).hex.toUpperCase();
		formHexError = null;
		formError = null;
		formOpen = true;
	}

	function closeForm() {
		formOpen = false;
		editingUid = null;
		formColorValue = null;
		formHexInput = '';
		formHexError = null;
		formError = null;
	}

	function pickFormColor(value: string | null) {
		formColorValue = value;
		formHexError = null;
		if (value) {
			const preset = SUBJECT_COLOR_PRESETS.find((item) => item.key === value);
			if (preset) {
				formHexInput = preset.hex.toUpperCase();
			} else {
				const hex = normalizeHexColor(value);
				if (hex) formHexInput = hex.toUpperCase();
			}
		} else {
			formHexInput = getSubjectColor(
				formSubject || 'Pelajaran',
			).hex.toUpperCase();
		}
		// Apply immediately when editing an existing subject name so the row and
		// background timetable reflect the chosen color right away.
		if (formSubject.trim()) {
			onColorChange(formSubject.trim(), value);
		}
	}

	function handleHexInput(event: Event) {
		const raw = (event.currentTarget as HTMLInputElement).value;
		formHexInput = raw;
		const trimmed = raw.trim();
		if (!trimmed) {
			formHexError = null;
			return;
		}
		const hex = normalizeHexColor(trimmed);
		if (!hex) {
			formHexError = 'Format HEX: #RRGGBB';
			return;
		}
		formHexError = null;
		formColorValue = hex;
		if (formSubject.trim()) {
			onColorChange(formSubject.trim(), hex);
		}
	}

	function handleWheelColorChange(hex: string) {
		const normalized = normalizeHexColor(hex);
		if (!normalized) return;
		formColorValue = normalized;
		formHexInput = normalized.toUpperCase();
		formHexError = null;
		if (formSubject.trim()) {
			onColorChange(formSubject.trim(), normalized);
		}
	}

	function submitLessonForm(event: SubmitEvent) {
		event.preventDefault();
		const subject = formSubject.trim();
		const teacherName = formTeacher.trim();
		const room = formRoom.trim();
		const start = Number(formPeriodStart);
		const end = Number(formPeriodEnd);

		if (!subject) {
			formError = 'Mata pelajaran wajib diisi.';
			return;
		}

		if (
			!Number.isInteger(start) ||
			!Number.isInteger(end) ||
			start < 0 ||
			end < 0
		) {
			formError =
				'Jam mulai dan jam selesai harus berupa bilangan bulat non-negatif.';
			return;
		}

		if (end < start) {
			formError = 'Jam selesai tidak boleh lebih kecil dari jam mulai.';
			return;
		}

		const bounds = getDayPeriodBounds(selectedDay);
		if (bounds.hasSlots) {
			if (start < bounds.min || end > bounds.max) {
				formError = `Nomor jam untuk hari ${selectedDayLabel} harus di antara ${bounds.min} dan ${bounds.max}.`;
				return;
			}
			for (let p = start; p <= end; p += 1) {
				if (!bounds.validPeriods.has(p)) {
					formError = `Jam ${p} bukan slot pelajaran pada jadwal bel hari ${selectedDayLabel}.`;
					return;
				}
			}
		}

		const others = (draftByDay[selectedDay] ?? []).filter(
			(item) => item.uid !== editingUid,
		);
		const overlap = others.find(
			(item) => start <= item.endPeriod && item.startPeriod <= end,
		);
		if (overlap) {
			formError = `Rentang ${formatPeriodLabel(start, end)} bertabrakan dengan "${overlap.subject}" (${formatPeriodLabel(overlap.startPeriod, overlap.endPeriod)}).`;
			return;
		}

		// Persist local subject color preference and store color on draft lesson
		onColorChange(subject, formColorValue);

		const nextItem: DraftLesson = {
			uid: editingUid ?? nextUid(),
			day: selectedDay,
			startPeriod: start,
			endPeriod: end,
			subject,
			color: formColorValue?.trim() || null,
			teacherId:
				editingUid !== null
					? ((draftByDay[selectedDay] ?? []).find(
							(item) => item.uid === editingUid,
						)?.teacherId ?? null)
					: null,
			teacherName,
			room,
		};

		const updatedDay = [...others, nextItem].toSorted(
			(a, b) => a.startPeriod - b.startPeriod || a.endPeriod - b.endPeriod,
		);
		draftByDay = {
			...draftByDay,
			[selectedDay]: updatedDay,
		};
		saveError = null;
		closeForm();
	}

	function confirmDeleteLesson() {
		if (!pendingDelete) return;
		const target = pendingDelete;
		draftByDay = {
			...draftByDay,
			[selectedDay]: (draftByDay[selectedDay] ?? []).filter(
				(item) => item.uid !== target.uid,
			),
		};
		if (editingUid === target.uid) {
			closeForm();
		}
		saveError = null;
		pendingDelete = null;
	}

	function confirmResetCurrentDay() {
		draftByDay = {
			...draftByDay,
			[selectedDay]: cloneDayItems(originalByDay[selectedDay] ?? []),
		};
		closeForm();
		saveError = null;
		resetConfirmOpen = false;
		toast.success(`Perubahan lokal hari ${selectedDayLabel} direset.`);
	}

	async function saveChanges() {
		if (!isAnyDirty || saving) return;
		saving = true;
		saveError = null;
		try {
			const daysToSave = [...dirtyDays];
			for (const day of daysToSave) {
				const items = (draftByDay[day] ?? [])
					.toSorted((a, b) => a.startPeriod - b.startPeriod)
					.map((item) => ({
						day,
						startPeriod: Number(item.startPeriod),
						endPeriod: Number(item.endPeriod),
						subject: item.subject.trim(),
						color: item.color?.trim() || null,
						teacherId: item.teacherId ?? null,
						room: item.room.trim() || null,
					}));
				unwrapApi(
					await api.schedules.lessons.put({
						day,
						items,
					}),
				);
			}

			const savedLabel =
				daysToSave.length === 1
					? (DAYS.find((day) => day.key === daysToSave[0])?.label ??
						daysToSave[0])
					: `${daysToSave.length} hari`;
			toast.success(`Jadwal pelajaran (${savedLabel}) disimpan`);
			open = false;
			await onSaved();
		} catch (err) {
			const message =
				err instanceof ApiError
					? err.message
					: 'Jadwal pelajaran gagal disimpan';
			saveError = message;
			toast.error(message);
		} finally {
			saving = false;
		}
	}
</script>

{#snippet lessonForm()}
	<form onsubmit={submitLessonForm} class="space-y-4">
		{#if formError}
			<div
				role="alert"
				transition:fade={{ duration: 150 }}
				class="flex items-start gap-2 rounded-lg border border-destructive/25 bg-destructive/8 px-3 py-2.5 text-sm text-destructive"
			>
				<IconAlertCircle class="mt-0.5 size-4 shrink-0" />
				<span>{formError}</span>
			</div>
		{/if}

		<div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
			<div class="space-y-1.5">
				<Label
					for="lesson-subject"
					class="text-xs font-medium text-muted-foreground"
				>
					Mata pelajaran
				</Label>
				<Input
					id="lesson-subject"
					bind:value={formSubject}
					placeholder="Pemrograman Web"
					class="h-10 rounded-lg"
					required
				/>
			</div>

			<div class="space-y-1.5">
				<Label
					for="lesson-teacher"
					class="text-xs font-medium text-muted-foreground"
				>
					Guru pengampu
				</Label>
				<Input
					id="lesson-teacher"
					bind:value={formTeacher}
					placeholder="Opsional"
					class="h-10 rounded-lg"
				/>
			</div>

			<div class="space-y-1.5">
				<Label
					for="lesson-room"
					class="text-xs font-medium text-muted-foreground"
				>
					Ruangan
				</Label>
				<Input
					id="lesson-room"
					bind:value={formRoom}
					placeholder="Lab RPL"
					class="h-10 rounded-lg"
				/>
			</div>

			<div class="space-y-1.5 sm:col-span-2">
				<div class="flex flex-wrap items-center justify-between gap-2">
					<span class="text-xs font-medium text-muted-foreground">
						Jam ke ({selectedDayLabel}: {currentBounds.min}–{currentBounds.max})
					</span>
					{#if formTimePreview}
						<span class="text-xs text-muted-foreground tabular-nums">
							{formTimePreview.label}
							{#if formTimePreview.range}
								· {formTimePreview.range.startTime}–{formTimePreview.range
									.endTime}
								WIB
							{/if}
						</span>
					{:else}
						<span class="text-xs font-medium text-destructive">
							Rentang jam tidak valid
						</span>
					{/if}
				</div>
				<div class="flex items-center gap-2">
					<Input
						type="number"
						inputmode="numeric"
						min={currentBounds.hasSlots ? currentBounds.min : 0}
						max={currentBounds.hasSlots ? currentBounds.max : undefined}
						step={1}
						bind:value={formPeriodStart}
						aria-label={`Jam mulai (${currentBounds.min}-${currentBounds.max})`}
						class="h-10 flex-1 rounded-lg tabular-nums"
					/>
					<span class="shrink-0 text-xs text-muted-foreground select-none">
						sampai
					</span>
					<Input
						type="number"
						inputmode="numeric"
						min={currentBounds.hasSlots ? currentBounds.min : 0}
						max={currentBounds.hasSlots ? currentBounds.max : undefined}
						step={1}
						bind:value={formPeriodEnd}
						aria-label={`Jam selesai (${currentBounds.min}-${currentBounds.max})`}
						class="h-10 flex-1 rounded-lg tabular-nums"
					/>
				</div>
			</div>

			<div class="space-y-3 sm:col-span-2 lg:col-span-3">
				<div class="flex items-center justify-between gap-2">
					<span class="text-xs font-medium text-muted-foreground">
						Warna penanda · {activeFormColor.label}
					</span>
					{#if formColorValue !== null}
						<button
							type="button"
							class="cursor-pointer text-xs text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
							onclick={() => pickFormColor(null)}
						>
							Pakai otomatis
						</button>
					{/if}
				</div>

				<div
					class="space-y-3 rounded-xl border border-border bg-muted/20 p-3.5"
				>
					<ColorWheelPicker
						value={activeFormColor.hex}
						onChange={handleWheelColorChange}
					/>

					<div
						class="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-3"
					>
						<fieldset class="flex flex-wrap items-center gap-2">
							<legend class="sr-only">Pilih warna preset mata pelajaran</legend>
							{#each SUBJECT_COLOR_PRESETS as preset (preset.key)}
								{const isSelected = $derived(
									!isCustomHexSelected && activeFormColor.key === preset.key,
								)}
								<Tooltip.Root>
									<Tooltip.Trigger>
										{#snippet child({ props })}
											<label
												{...props}
												class={cn(
													'flex size-6 cursor-pointer items-center justify-center rounded-full transition-[transform,box-shadow,opacity] duration-150 focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2',
													preset.swatch,
													isSelected
														? 'ring-2 ring-foreground/80 ring-offset-2 ring-offset-background'
														: 'opacity-80 hover:opacity-100',
												)}
											>
												<input
													type="radio"
													name="lesson-color"
													value={preset.key}
													checked={isSelected}
													aria-label={`Warna ${preset.label}`}
													class="sr-only"
													onchange={() => pickFormColor(preset.key)}
												>
												{#if isSelected}
													<IconCheck
														class="size-3 text-slate-950"
														stroke={2.5}
													/>
												{/if}
											</label>
										{/snippet}
									</Tooltip.Trigger>
									<Tooltip.Content>{preset.label}</Tooltip.Content>
								</Tooltip.Root>
							{/each}
						</fieldset>

						<div class="flex items-center gap-2">
							<Label
								for="lesson-color-hex"
								class="text-xs font-medium text-muted-foreground"
							>
								HEX
							</Label>
							<Input
								id="lesson-color-hex"
								type="text"
								value={formHexInput}
								maxlength={7}
								placeholder="#38BDF8"
								aria-invalid={formHexError ? 'true' : undefined}
								oninput={handleHexInput}
								class="h-8 w-24 rounded-lg px-2.5 text-xs uppercase tabular-nums"
							/>
						</div>
					</div>
				</div>

				{#if formHexError}
					<p class="text-xs text-destructive">{formHexError}</p>
				{:else}
					<p class="text-xs text-muted-foreground">
						Disimpan di perangkat ini untuk semua sesi dengan nama mapel yang
						sama
					</p>
				{/if}
			</div>
		</div>

		<div class="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
			<Button
				type="button"
				variant="ghost"
				size="sm"
				class="w-full rounded-lg sm:w-auto"
				onclick={closeForm}
			>
				Batal
			</Button>
			<Button type="submit" size="sm" class="w-full rounded-lg sm:w-auto">
				{editingUid !== null ? 'Perbarui sesi' : 'Tambahkan sesi'}
			</Button>
		</div>
	</form>
{/snippet}

<Dialog.Root bind:open>
	<Dialog.Content class="sm:max-h-[90svh] sm:max-w-4xl lg:max-w-5xl">
		<Dialog.Header class="pr-8">
			<div class="flex flex-wrap items-baseline gap-x-3 gap-y-1">
				<Dialog.Title class="font-display text-lg font-medium sm:text-xl">
					Atur jadwal pelajaran
				</Dialog.Title>
				{#if isAnyDirty}
					<span class="text-xs text-amber-600 tabular-nums dark:text-amber-400">
						{dirtyDays.length} hari belum disimpan
					</span>
				{/if}
			</div>
			<Dialog.Description class="tabular-nums">
				{activeDayCount} hari aktif · {totalLessons} sesi per minggu
			</Dialog.Description>
		</Dialog.Header>

		{#if saveError}
			<div transition:fade={{ duration: 150 }}>
				<Alert.Root variant="destructive">
					<IconAlertCircle class="size-4" />
					<Alert.Description>{saveError}</Alert.Description>
				</Alert.Root>
			</div>
		{/if}

		<!-- Responsive workbench: mobile horizontal tabs + desktop vertical day rail -->
		<div
			class="grid grid-cols-1 gap-4 lg:grid-cols-[208px_minmax(0,1fr)] lg:gap-6"
		>
			<!-- Mobile balanced 5-column segmented day tab bar with sliding active pill -->
			<div
				role="tablist"
				aria-label="Pilih hari"
				class="relative grid grid-cols-5 rounded-2xl border border-border/60 bg-muted/70 p-1 lg:hidden"
			>
				<div aria-hidden="true" class="pointer-events-none absolute inset-1">
					<span
						class="block h-full w-1/5 rounded-xl bg-background shadow-sm ring-1 ring-border/60 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
						style:transform={`translateX(${selectedDayIndex * 100}%)`}
					></span>
				</div>
				{#each DAYS as day (day.key)}
					{const active = $derived(day.key === selectedDay)}
					{const count = $derived(draftByDay[day.key]?.length ?? 0)}
					{const isDirty = $derived(dirtyDays.includes(day.key))}
					<button
						type="button"
						role="tab"
						aria-selected={active}
						aria-label={`${day.label}, ${count} sesi${isDirty ? ', belum disimpan' : ''}`}
						onclick={() => selectDay(day.key)}
						class={cn(
							'relative z-10 flex min-h-11 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-center transition-[color,transform] duration-200 active:scale-[0.96] focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none',
							active
								? 'text-foreground'
								: 'text-muted-foreground hover:text-foreground',
						)}
					>
						{#if isDirty}
							<span
								aria-hidden="true"
								transition:fade={{ duration: 150 }}
								class="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-amber-500 transition-transform duration-200 motion-reduce:transition-none"
							></span>
						{/if}
						<span class="text-xs leading-none font-medium">
							{day.shortLabel}
						</span>
						<span
							class={cn(
								'text-xs leading-none tabular-nums transition-colors duration-200',
								active ? 'text-muted-foreground' : 'text-muted-foreground/75',
							)}
						>
							{count}
						</span>
					</button>
				{/each}
			</div>

			<!-- Desktop vertical day rail -->
			<aside class="hidden lg:block">
				<nav aria-label="Pilih hari" class="relative space-y-1">
					{#each DAYS as day (day.key)}
						{const active = $derived(day.key === selectedDay)}
						{const count = $derived(draftByDay[day.key]?.length ?? 0)}
						{const isDirty = $derived(dirtyDays.includes(day.key))}
						{const loadPct = $derived(
							Math.round((count / maxLessonsPerDay) * 100),
						)}
						<button
							type="button"
							onclick={() => selectDay(day.key)}
							aria-current={active ? 'page' : undefined}
							class={cn(
								'group relative flex w-full cursor-pointer flex-col gap-2 overflow-hidden rounded-xl border px-3 py-2.5 text-left transition-[background-color,border-color,color,transform] duration-200 active:scale-[0.99] motion-reduce:transition-none',
								active
									? 'border-border bg-card text-foreground shadow-xs'
									: 'border-transparent bg-transparent text-muted-foreground hover:bg-muted/50 hover:text-foreground',
							)}
						>
							<span
								aria-hidden="true"
								class={cn(
									'absolute top-2 bottom-2 left-0 w-0.5 rounded-full bg-foreground/80 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none',
									active ? 'scale-y-100' : 'scale-y-0',
								)}
							></span>
							<div class="flex items-center justify-between gap-2">
								<span class="flex items-center gap-1.5 text-sm font-medium">
									{day.label}
									{#if isDirty}
										<span
											aria-hidden="true"
											transition:fade={{ duration: 150 }}
											class="size-1.5 rounded-full bg-amber-500"
										></span>
										<span class="sr-only">belum disimpan</span>
									{/if}
								</span>
								<span class="text-xs text-muted-foreground tabular-nums">
									{count}
								</span>
							</div>
							<div class="flex items-center gap-2">
								<div class="h-1 flex-1 overflow-hidden rounded-full bg-muted">
									<div
										class={cn(
											'h-full origin-left rounded-full transition-[transform,background-color] duration-300 ease-out motion-reduce:transition-none',
											active
												? 'bg-foreground/75'
												: 'bg-muted-foreground/25 group-hover:bg-muted-foreground/45',
										)}
										style:transform={`scaleX(${count === 0 ? 0 : Math.max(0.08, loadPct / 100)})`}
									></div>
								</div>
								<span class="text-xs text-muted-foreground tabular-nums">
									{getDayTimeSummary(day.key)}
								</span>
							</div>
						</button>
					{/each}
				</nav>
			</aside>

			<!-- Day schedule editor content -->
			<section class="min-w-0">
				<div class="mb-3 flex flex-wrap items-center justify-between gap-2">
					<div>
						<h3 class="font-display text-base font-medium text-foreground">
							{selectedDayLabel}
						</h3>
						<p class="text-xs text-muted-foreground tabular-nums">
							{currentLessons.length} sesi · Jam
							{currentBounds.min}–{currentBounds.max} ·
							{getDayTimeSummary(selectedDay)} WIB
						</p>
					</div>

					<Button
						type="button"
						variant={formOpen && editingUid === null ? 'secondary' : 'outline'}
						size="sm"
						class="rounded-lg"
						onclick={openCreateForm}
					>
						<IconPlus data-icon="inline-start" />
						Tambah mapel
					</Button>
				</div>

				{#if formOpen && editingUid === null}
					<div
						transition:slide={{ duration: 240, easing: cubicOut }}
						class="mb-3 overflow-hidden rounded-xl border border-border bg-muted/25 p-4"
					>
						<h4 class="mb-3 text-sm font-medium text-foreground">
							Sesi baru · {selectedDayLabel}
						</h4>
						{@render lessonForm()}
					</div>
				{/if}

				<div
					class="grid overflow-hidden rounded-xl border border-border bg-card"
				>
					{#key selectedDay}
						<div
							class="[grid-area:1/1]"
							in:fly={{
								y: 6,
								x: transitionDirection * 12,
								duration: 180,
								easing: cubicOut,
							}}
							out:fade={{ duration: 100 }}
						>
							{#if currentLessons.length === 0}
								<div
									class="flex flex-col items-center gap-3 px-4 py-12 text-center"
								>
									<p class="text-sm text-muted-foreground">
										Belum ada pelajaran pada hari {selectedDayLabel}
									</p>
									<Button
										type="button"
										variant="outline"
										size="sm"
										class="rounded-lg"
										onclick={openCreateForm}
									>
										<IconPlus data-icon="inline-start" />
										Tambah mapel
									</Button>
								</div>
							{:else}
								<ul class="divide-y divide-border/70">
									{#each currentLessons as lesson (lesson.uid)}
										{const isEditingRow = $derived(
											formOpen && editingUid === lesson.uid,
										)}
										{const color = $derived(
											getSubjectColor(
												lesson.subject,
												colorOverrides,
												lesson.color,
											),
										)}
										{const range = $derived(
											getPeriodTimeRange(
												selectedDay,
												lesson.startPeriod,
												lesson.endPeriod,
											),
										)}
										<li
											animate:flip={{ duration: 200, easing: cubicOut }}
											class="transition-colors duration-150 hover:bg-muted/25"
										>
											<div
												class="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center sm:gap-4"
											>
												<!-- Time range column -->
												<div
													class="flex shrink-0 items-center gap-2.5 sm:w-28 sm:flex-col sm:items-start sm:gap-0.5"
												>
													<span
														class="text-xs font-medium text-foreground tabular-nums"
													>
														{#if range}
															{range.startTime}–{range.endTime}
														{:else}
															{formatPeriodLabel(
																lesson.startPeriod,
																lesson.endPeriod,
															)}
														{/if}
													</span>
													<span
														class="text-xs text-muted-foreground tabular-nums"
													>
														{formatPeriodLabel(
															lesson.startPeriod,
															lesson.endPeriod,
														)}
													</span>
												</div>

												<!-- Color accent bar + details -->
												<div class="flex min-w-0 flex-1 items-start gap-3">
													<span
														class={cn(
															'mt-0.5 h-9 w-1 shrink-0 rounded-full transition-colors duration-200 motion-reduce:transition-none',
															color.swatch,
														)}
														style={getSubjectSwatchStyle(color)}
														aria-hidden="true"
													></span>
													<div class="min-w-0 flex-1 space-y-1">
														<p
															class="truncate text-sm font-medium text-foreground"
														>
															{lesson.subject}
														</p>
														<div
															class="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground"
														>
															<span class="inline-flex items-center gap-1.5">
																<IconUser class="size-3.5 shrink-0" />
																{lesson.teacherName || 'Guru belum diisi'}
															</span>
															{#if lesson.room}
																<span class="inline-flex items-center gap-1.5">
																	<IconMapPin class="size-3.5 shrink-0" />
																	{lesson.room}
																</span>
															{/if}
														</div>
													</div>
												</div>

												<!-- Quiet actions -->
												<div
													class="flex shrink-0 items-center gap-1 self-end sm:self-center"
												>
													<Button
														type="button"
														variant={isEditingRow ? 'secondary' : 'ghost'}
														size="icon-sm"
														class="rounded-lg text-muted-foreground transition-[color,background-color,transform] duration-150 hover:text-foreground active:scale-[0.96] motion-reduce:transition-none"
														aria-label={`Edit ${lesson.subject}`}
														aria-expanded={isEditingRow}
														onclick={() => openEditForm(lesson)}
													>
														<IconPencil />
													</Button>
													<Button
														type="button"
														variant="ghost"
														size="icon-sm"
														aria-label={`Hapus ${lesson.subject}`}
														class="rounded-lg text-muted-foreground transition-[color,background-color,transform] duration-150 hover:bg-destructive/10 hover:text-destructive active:scale-[0.96] motion-reduce:transition-none"
														onclick={() => (pendingDelete = lesson)}
													>
														<IconTrash />
													</Button>
												</div>
											</div>

											{#if isEditingRow}
												<div
													transition:slide={{ duration: 240, easing: cubicOut }}
													class="border-t border-border/70 bg-muted/20 px-4 py-4"
												>
													{@render lessonForm()}
												</div>
											{/if}
										</li>
									{/each}
								</ul>
							{/if}
						</div>
					{/key}
				</div>
			</section>
		</div>

		<!-- Sticky footer keeps Reset / Cancel / Save accessible on mobile & desktop -->
		<div
			class="sticky -bottom-[calc(1.25rem+var(--safe-bottom))] z-10 -mx-5 mt-2 -mb-[calc(1.25rem+var(--safe-bottom))] flex flex-col-reverse gap-2 border-t border-border bg-popover/95 px-5 pt-3 pb-[calc(0.75rem+var(--safe-bottom))] backdrop-blur-sm sm:-bottom-5 sm:-mb-5 sm:flex-row sm:items-center sm:justify-between sm:pb-4"
		>
			<Button
				type="button"
				variant="ghost"
				size="sm"
				disabled={!isCurrentDayDirty || saving}
				class="w-full rounded-lg text-muted-foreground hover:text-foreground sm:w-auto"
				onclick={() => (resetConfirmOpen = true)}
			>
				<IconRotate2 data-icon="inline-start" />
				Reset {selectedDayLabel}
			</Button>

			<div class="flex flex-col-reverse gap-2 sm:flex-row sm:items-center">
				<Button
					type="button"
					variant="outline"
					size="sm"
					disabled={saving}
					class="w-full rounded-lg sm:w-auto"
					onclick={() => (open = false)}
				>
					Batal
				</Button>
				<Button
					type="button"
					size="sm"
					disabled={!isAnyDirty || saving}
					class="w-full rounded-lg sm:w-auto"
					onclick={saveChanges}
				>
					{#if saving}
						<Spinner data-icon="inline-start" />
					{:else}
						<IconDeviceFloppy data-icon="inline-start" />
					{/if}
					Simpan perubahan
				</Button>
			</div>
		</div>
	</Dialog.Content>
</Dialog.Root>

<!-- Confirm delete session -->
<AlertDialog.Root
	open={pendingDelete !== null}
	onOpenChange={(nextOpen) => {
		if (!nextOpen) pendingDelete = null;
	}}
>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>Hapus sesi pelajaran?</AlertDialog.Title>
			<AlertDialog.Description>
				{#if pendingDelete}
					Sesi <strong>{pendingDelete.subject}</strong> ({formatPeriodLabel(
						pendingDelete.startPeriod,
						pendingDelete.endPeriod,
					)}) akan dihapus dari daftar lokal hari {selectedDayLabel}. Perubahan
					baru berlaku setelah Anda menekan Simpan perubahan.
				{/if}
			</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel>Batal</AlertDialog.Cancel>
			<AlertDialog.Action variant="destructive" onclick={confirmDeleteLesson}>
				Hapus sesi
			</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>

<!-- Confirm reset local changes for selected day -->
<AlertDialog.Root bind:open={resetConfirmOpen}>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>
				Reset perubahan hari {selectedDayLabel}?
			</AlertDialog.Title>
			<AlertDialog.Description>
				Semua perubahan lokal pada hari {selectedDayLabel} akan dikembalikan ke
				data terakhir dari server. Perubahan di hari lain tetap tersimpan
				sementara.
			</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel>Batal</AlertDialog.Cancel>
			<AlertDialog.Action
				variant="destructive"
				onclick={confirmResetCurrentDay}
			>
				Reset perubahan
			</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>
