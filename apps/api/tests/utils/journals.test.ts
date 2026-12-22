import { describe, expect, test } from 'bun:test';
import {
	computeJournalXp,
	isEditableJournalDate,
	scoreExercise,
	scoreStudy,
	scoreWorshipEntry,
} from '../../src/lib/utils/journals';
import {
	isValidDateString,
	listDateRange,
	shiftDateString,
} from '../../src/lib/utils/time';

describe('journal date helpers', () => {
	test('validates calendar dates, shifts, and expands inclusive ranges', () => {
		expect(isValidDateString('2026-02-28')).toBe(true);
		expect(isValidDateString('2026-02-30')).toBe(false);
		expect(isValidDateString('2026-13-01')).toBe(false);
		expect(shiftDateString('2026-04-10', -1)).toBe('2026-04-09');
		expect(listDateRange('2026-04-10', '2026-04-12')).toEqual([
			'2026-04-10',
			'2026-04-11',
			'2026-04-12',
		]);
		expect(listDateRange('2026-04-12', '2026-04-10')).toEqual([]);
	});

	test('enforces 03:00 WIB edit lock on yesterday and rejects older/future dates', () => {
		const beforeLock = new Date('2026-04-10T19:59:00Z'); // 2026-04-11 02:59 WIB
		const atLock = new Date('2026-04-10T20:00:00Z'); // 2026-04-11 03:00 WIB

		expect(isEditableJournalDate('2026-04-11', beforeLock)).toBe(true);
		expect(isEditableJournalDate('2026-04-10', beforeLock)).toBe(true);
		expect(isEditableJournalDate('2026-04-09', beforeLock)).toBe(false);
		expect(isEditableJournalDate('2026-04-12', beforeLock)).toBe(false);

		expect(isEditableJournalDate('2026-04-11', atLock)).toBe(true);
		expect(isEditableJournalDate('2026-04-10', atLock)).toBe(false);
	});
});

describe('journal scoring helpers', () => {
	test('scores core and extra worship entries', () => {
		expect(
			scoreWorshipEntry({
				isCore: true,
				name: 'Salat Tahajud',
				completed: true,
			}),
		).toBe(7);
		expect(
			scoreWorshipEntry({
				isCore: true,
				name: 'Salat Tahajud',
				completed: false,
			}),
		).toBe(0);
		expect(
			scoreWorshipEntry({
				isCore: true,
				name: 'Salat Dhuha',
				completed: true,
			}),
		).toBe(5);
		expect(
			scoreWorshipEntry({
				isCore: true,
				name: 'Salat Qobliyah Subuh',
				completed: true,
			}),
		).toBe(4);
		expect(
			scoreWorshipEntry({
				isCore: true,
				name: "Salat Ba'diah Isya",
				completed: true,
			}),
		).toBe(4);
		expect(
			scoreWorshipEntry({
				isCore: false,
				name: 'Salat Rawatib',
				completed: true,
			}),
		).toBe(2);
		expect(
			scoreWorshipEntry({
				isCore: false,
				name: 'Salat Rawatib',
				completed: false,
			}),
		).toBe(0);
	});

	test('scores exercise module across skip, intensity, duration, and proof tiers', () => {
		expect(scoreExercise({ performed: false })).toBe(1);
		expect(scoreExercise({ performed: false, skipReason: 'Sakit' })).toBe(3);
		expect(
			scoreExercise({
				performed: true,
				intensity: 'light',
				durationMinutes: 5,
			}),
		).toBe(10);
		expect(
			scoreExercise({
				performed: true,
				intensity: 'medium',
				durationMinutes: 15,
			}),
		).toBe(15);
		expect(
			scoreExercise({
				performed: true,
				intensity: 'medium',
				durationMinutes: 30,
			}),
		).toBe(17);
		expect(
			scoreExercise({
				performed: true,
				intensity: 'heavy',
				durationMinutes: 45,
			}),
		).toBe(21);
		expect(
			scoreExercise({
				performed: true,
				intensity: 'heavy',
				durationMinutes: 60,
				proofUrl: 'proofs/ex.jpg',
			}),
		).toBe(36);
	});

	test('scores study module across skip, fields, duration tiers, and proofs', () => {
		expect(scoreStudy({ performed: false })).toBe(1);
		expect(scoreStudy({ performed: false, skipReason: 'Acara keluarga' })).toBe(
			3,
		);
		expect(scoreStudy({ performed: true, durationMinutes: 3 })).toBe(4);
		expect(scoreStudy({ performed: true, durationMinutes: 15 })).toBe(5);
		expect(scoreStudy({ performed: true, durationMinutes: 45 })).toBe(7);
		expect(scoreStudy({ performed: true, durationMinutes: 75 })).toBe(9);
		expect(
			scoreStudy({
				performed: true,
				topic: 'Matematika',
				media: 'Buku paket',
				durationMinutes: 90,
				startProofUrl: 'proofs/start.jpg',
				finishProofUrl: 'proofs/finish.jpg',
			}),
		).toBe(31);
	});

	test('converts journal points to floored XP', () => {
		expect(computeJournalXp(0)).toBe(0);
		expect(computeJournalXp(1)).toBe(0);
		expect(computeJournalXp(99)).toBe(49);
		expect(computeJournalXp(100)).toBe(50);
	});
});
