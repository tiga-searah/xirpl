import { CHECKIN_WINDOWS } from '../../constants';
import {
	getWibDayOfWeek,
	getWibMinutes,
	shiftDateString,
} from '../../utils/time';
import type { BadgeDef } from '../types';

export const BADGES_CATALOG: readonly BadgeDef[] = [
	{
		slug: 'detik-detik-terakhir',
		name: 'Detik-detik Terakhir',
		description: 'Kumpulkan tugas kurang dari 1 jam sebelum tenggat.',
		category: 'deadlines',
		triggers: ['assignment.completed'],
		check(event) {
			if (event.type !== 'assignment.completed' || !event.deadline) {
				return false;
			}
			const msLeft = event.deadline.getTime() - event.completedAt.getTime();
			return msLeft >= 0 && msLeft <= 60 * 60 * 1000;
		},
	},
	{
		slug: 'clutch-player',
		name: 'Clutch Player',
		description: 'Kumpulkan tugas kurang dari 5 menit sebelum tenggat.',
		category: 'deadlines',
		triggers: ['assignment.completed'],
		check(event) {
			if (event.type !== 'assignment.completed' || !event.deadline) {
				return false;
			}
			const msLeft = event.deadline.getTime() - event.completedAt.getTime();
			return msLeft >= 0 && msLeft <= 5 * 60 * 1000;
		},
	},
	{
		slug: 'jalur-langit',
		name: 'Jalur Langit',
		description: 'Check-in di menit terakhir sebelum batas terlambat.',
		category: 'deadlines',
		triggers: ['checkin.submitted'],
		check(event) {
			if (event.type !== 'checkin.submitted' || event.isLate) {
				return false;
			}
			const cutoff =
				event.mode === 'early_wake'
					? CHECKIN_WINDOWS.early_wake.cutoffMinute
					: CHECKIN_WINDOWS.attendance.cutoffMinute;
			return getWibMinutes(event.checkedInAt) === cutoff;
		},
	},
	{
		slug: 'burung-hantu',
		name: 'Burung Hantu',
		description: 'Isi jurnal harian antara pukul 01.00 sampai 02.59 WIB.',
		category: 'habits',
		triggers: ['journal.updated'],
		check(event) {
			if (event.type !== 'journal.updated') {
				return false;
			}
			const minutes = getWibMinutes(event.now);
			return minutes >= 60 && minutes < 180;
		},
	},
	{
		slug: 'kalong-rpl',
		name: 'Kalong RPL',
		description: 'Isi jurnal lewat tengah malam selama 5 hari beruntun.',
		category: 'habits',
		triggers: ['journal.updated'],
		check(event, ctx) {
			if (event.type !== 'journal.updated') {
				return false;
			}
			const midnightDates = new Set<string>();
			for (const j of ctx.recentJournals) {
				const m = getWibMinutes(j.updatedAt);
				if (m >= 0 && m < 180) {
					midnightDates.add(j.date);
				}
			}
			const currentMin = getWibMinutes(event.now);
			if (currentMin >= 0 && currentMin < 180) {
				midnightDates.add(event.date);
			}
			return countTrailingStreak(midnightDates, ctx.today) >= 5;
		},
	},
	{
		slug: 'early-bird',
		name: 'Early Bird',
		description: 'Check-in pukul 06.00–06.10 WIB selama 5 hari kerja beruntun.',
		category: 'habits',
		triggers: ['checkin.submitted'],
		check(event, ctx) {
			if (event.type !== 'checkin.submitted') {
				return false;
			}
			const dates = new Set<string>();
			for (const c of ctx.recentCheckins) {
				const m = getWibMinutes(c.checkedInAt);
				const dow = getWibDayOfWeek(c.date);
				if (dow >= 1 && dow <= 5 && m >= 360 && m <= 370) {
					dates.add(c.date);
				}
			}
			const eventMin = getWibMinutes(event.checkedInAt);
			const eventDow = getWibDayOfWeek(event.date);
			if (
				eventDow >= 1 &&
				eventDow <= 5 &&
				eventMin >= 360 &&
				eventMin <= 370
			) {
				dates.add(event.date);
			}
			return countTrailingWeekdays(dates, ctx.today) >= 5;
		},
	},
	{
		slug: 'no-skip-day',
		name: 'No Skip Day',
		description: 'Isi jurnal tanpa alasan skip selama 7 hari beruntun.',
		category: 'habits',
		triggers: ['journal.updated'],
		check(_event, ctx) {
			const cleanDates = new Set<string>();
			for (const j of ctx.recentJournals) {
				const hasSkip =
					(j.exerciseEntry !== null &&
						!j.exerciseEntry.performed &&
						Boolean(j.exerciseEntry.skipReason)) ||
					(j.studyEntry !== null &&
						!j.studyEntry.performed &&
						Boolean(j.studyEntry.skipReason));
				if (!hasSkip && j.totalPoints > 0) {
					cleanDates.add(j.date);
				}
			}
			return countTrailingStreak(cleanDates, ctx.today) >= 7;
		},
	},
	{
		slug: 'pemalas',
		name: 'Pemalas',
		description: 'Nol poin jurnal selama satu bulan penuh.',
		category: 'habits',
		triggers: [],
		check() {
			return false;
		},
	},
	{
		slug: 'atlet-rebahan',
		name: 'Atlet Rebahan',
		description: 'Catat tidak olahraga selama 7 hari beruntun.',
		category: 'habits',
		triggers: ['journal.updated'],
		check(_event, ctx) {
			const dates = new Set<string>();
			for (const j of ctx.recentJournals) {
				if (j.exerciseEntry !== null && !j.exerciseEntry.performed) {
					dates.add(j.date);
				}
			}
			return countTrailingStreak(dates, ctx.today) >= 7;
		},
	},
	{
		slug: 'pelari-kalcer',
		name: 'Pelari Kalcer',
		description:
			'Catat olahraga jenis lari selama 60 menit atau lebih dalam satu hari.',
		category: 'habits',
		triggers: ['journal.updated'],
		check(event) {
			if (event.type !== 'journal.updated') {
				return false;
			}
			const isRunning =
				event.exerciseType !== null &&
				/\b(lari|jogging|running)\b/i.test(event.exerciseType);
			return (
				event.exercisePerformed &&
				event.exerciseDurationMinutes >= 60 &&
				isRunning
			);
		},
	},
	{
		slug: 'wong-jago',
		name: 'Wong Jago',
		description: 'Peringkat 1 di papan XP bulanan.',
		category: 'social',
		triggers: [],
		check() {
			return false;
		},
	},
	{
		slug: 'sultan-kelas',
		name: 'Sultan Kelas',
		description: 'Bayar kas di muka untuk 24 minggu atau lebih.',
		category: 'social',
		triggers: ['treasury.due_paid'],
		check(_event, _ctx, nextStats) {
			return nextStats.paidDuesCount >= 24;
		},
	},
	{
		slug: 'bendahara-paling-sabar',
		name: 'Bendahara Paling Sabar',
		description: 'Catat 20 transaksi kas kelas atau lebih.',
		category: 'social',
		triggers: ['treasury.transaction_recorded'],
		check(_event, _ctx, nextStats) {
			return nextStats.recordedTxCount >= 20;
		},
	},
	{
		slug: 'anti-ketinggalan',
		name: 'Anti Ketinggalan',
		description: 'Selesaikan 5 daftar tugas pengumuman sebelum hari H.',
		category: 'social',
		triggers: ['announcement.todo_checked'],
		check(_event, _ctx, nextStats) {
			return nextStats.completedChecklistsBeforeH0 >= 5;
		},
	},
	{
		slug: 'pejuang-bazar',
		name: 'Pejuang Bazar',
		description: 'Catat satu pesanan bazaar kelas.',
		category: 'misc',
		triggers: ['bazaar.order_recorded'],
		check() {
			return true;
		},
	},
	{
		slug: 'collector',
		name: 'Collector',
		description: 'Kumpulkan 10 lencana.',
		category: 'misc',
		triggers: [],
		check(_event, ctx) {
			return ctx.totalBadgeCount >= 10;
		},
	},
];

/**
 * Counts consecutive calendar dates backwards from `today` present in `dateSet`.
 * @param dateSet Set of `YYYY-MM-DD` strings.
 * @param today Anchor date string (`YYYY-MM-DD`).
 */
function countTrailingStreak(dateSet: Set<string>, today: string) {
	let count = 0;
	let cursor = today;
	while (dateSet.has(cursor)) {
		count += 1;
		cursor = shiftDateString(cursor, -1);
	}
	return count;
}

/**
 * Counts consecutive Mon–Fri weekdays backwards from `today` present in `dateSet`.
 * @param dateSet Set of `YYYY-MM-DD` weekday strings.
 * @param today Anchor date string (`YYYY-MM-DD`).
 */
function countTrailingWeekdays(dateSet: Set<string>, today: string) {
	let count = 0;
	let cursor = today;
	for (let i = 0; i < 30; i++) {
		const dow = getWibDayOfWeek(cursor);
		if (dow === 0 || dow === 6) {
			cursor = shiftDateString(cursor, -1);
			continue;
		}
		if (!dateSet.has(cursor)) {
			break;
		}
		count += 1;
		cursor = shiftDateString(cursor, -1);
	}
	return count;
}
