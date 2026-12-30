import { createHash } from 'node:crypto';
import {
	ASSIGNMENT_EARLY_THRESHOLD_MS,
	ASSIGNMENT_XP_BASE,
	ASSIGNMENT_XP_EARLY_BONUS,
	CLASSROOM_SYNC_COOLDOWN_SECONDS,
	GOOGLE_CLASSROOM_SCOPES,
} from '#lib/constants';
import type { WorkAttachment } from '#lib/db/schema/works';

/**
 * Computes XP awarded for completing an assignment, including the 24h early bonus.
 * @param deadline Optional assignment deadline timestamp.
 * @param completedAt Completion timestamp to evaluate against the deadline.
 * @returns Total XP reward (`25` base, or `35` when completed at least 24h early).
 */
export function computeAssignmentXp(deadline: Date | null, completedAt: Date) {
	if (
		deadline &&
		deadline.getTime() - completedAt.getTime() >= ASSIGNMENT_EARLY_THRESHOLD_MS
	) {
		return ASSIGNMENT_XP_BASE + ASSIGNMENT_XP_EARLY_BONUS;
	}

	return ASSIGNMENT_XP_BASE;
}

/**
 * Parses Google Classroom UTC dueDate and optional dueTime into a Date.
 * @param dueDate Optional Classroom `{ year, month, day }` UTC date object.
 * @param dueTime Optional Classroom `{ hours, minutes }` UTC time object (defaults to `23:59`).
 * @returns Parsed UTC Date, or null when dueDate is absent or invalid.
 */
export function parseClassroomDueDate(
	dueDate?: ClassroomDueDate,
	dueTime?: ClassroomDueTime,
) {
	if (!dueDate?.year || !dueDate.month || !dueDate.day) {
		return null;
	}

	const hours = dueTime?.hours ?? 23;
	const minutes = dueTime?.minutes ?? 59;
	const timestamp = Date.UTC(
		dueDate.year,
		dueDate.month - 1,
		dueDate.day,
		hours,
		minutes,
		0,
		0,
	);
	const parsed = new Date(timestamp);

	return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/**
 * Maps Google Classroom coursework materials into normalized assignment attachments.
 * @param materials Optional array of raw Classroom material objects.
 * @returns Normalized attachment list containing only valid `http(s)` URLs.
 */
export function mapClassroomMaterials(materials?: ClassroomMaterial[]) {
	if (!materials || materials.length === 0) {
		return [];
	}

	const result: WorkAttachment[] = [];

	for (const material of materials) {
		if (material.driveFile) {
			const file =
				'driveFile' in material.driveFile && material.driveFile.driveFile
					? material.driveFile.driveFile
					: (material.driveFile as {
							title?: string;
							alternateLink?: string;
							thumbnailUrl?: string;
						});
			if (isHttpUrl(file.alternateLink)) {
				result.push({
					title: (file.title ?? 'Google Drive file').slice(0, 300),
					url: file.alternateLink,
					type: 'drive',
					...(isHttpUrl(file.thumbnailUrl)
						? { thumbnailUrl: file.thumbnailUrl }
						: {}),
				});
			}
			continue;
		}

		if (material.youtubeVideo) {
			const video = material.youtubeVideo;
			if (isHttpUrl(video.alternateLink)) {
				result.push({
					title: (video.title ?? 'YouTube video').slice(0, 300),
					url: video.alternateLink,
					type: 'youtube',
					...(isHttpUrl(video.thumbnailUrl)
						? { thumbnailUrl: video.thumbnailUrl }
						: {}),
				});
			}
			continue;
		}

		if (material.link) {
			if (isHttpUrl(material.link.url)) {
				result.push({
					title: (material.link.title ?? material.link.url).slice(0, 300),
					url: material.link.url,
					type: 'link',
					...(isHttpUrl(material.link.thumbnailUrl)
						? { thumbnailUrl: material.link.thumbnailUrl }
						: {}),
				});
			}
			continue;
		}

		if (material.form) {
			if (isHttpUrl(material.form.formUrl)) {
				result.push({
					title: (material.form.title ?? 'Google Form').slice(0, 300),
					url: material.form.formUrl,
					type: 'form',
					...(isHttpUrl(material.form.thumbnailUrl)
						? { thumbnailUrl: material.form.thumbnailUrl }
						: {}),
				});
			}
		}
	}

	return result;
}

/**
 * Checks whether a Google Classroom studentSubmission state represents completion.
 * @param state Raw Classroom submission state string.
 * @returns True for `TURNED_IN` or `RETURNED`.
 */
export function isClassroomSubmissionDone(state?: string) {
	return state === 'TURNED_IN' || state === 'RETURNED';
}

/**
 * Computes remaining seconds before the per-user Classroom sync cooldown expires.
 * @param lastSyncedAt Timestamp of the user's last Classroom sync attempt.
 * @param now Reference timestamp (defaults to current time).
 * @returns Whole seconds remaining, or `0` when sync is allowed.
 */
export function computeClassroomCooldownRemainingSeconds(
	lastSyncedAt: Date | null,
	now = new Date(),
) {
	if (!lastSyncedAt) {
		return 0;
	}

	const cooldownMs = CLASSROOM_SYNC_COOLDOWN_SECONDS * 1000;
	const remainingMs = lastSyncedAt.getTime() + cooldownMs - now.getTime();
	return remainingMs > 0 ? Math.ceil(remainingMs / 1000) : 0;
}

/**
 * Derives a deterministic UUID for a Google Classroom coursework item so
 * `xp_logs.source_id` can track awards and reversals without storing coursework rows.
 * @param courseId Google Classroom course ID.
 * @param itemId Google Classroom coursework item ID.
 */
export function classroomWorkUuid(courseId: string, itemId: string) {
	const hex = createHash('sha256')
		.update(`classroom:${courseId}:${itemId}`)
		.digest('hex')
		.slice(0, 32)
		.split('');
	hex[12] = '5';
	const variant = Number.parseInt(hex[16] ?? '8', 16);
	hex[16] = ((variant & 0x3) | 0x8).toString(16);
	const raw = hex.join('');
	return `${raw.slice(0, 8)}-${raw.slice(8, 12)}-${raw.slice(12, 16)}-${raw.slice(16, 20)}-${raw.slice(20, 32)}`;
}

/**
 * Maps a raw Google Classroom `workType` string into our normalized work type.
 */
export function mapClassroomWorkType(workType?: string) {
	if (
		workType === 'SHORT_ANSWER_QUESTION' ||
		workType === 'MULTIPLE_CHOICE_QUESTION'
	) {
		return 'question' as const;
	}
	return 'assignment' as const;
}

/**
 * Checks whether a candidate string is an `http:` or `https:` URL.
 * @param value Candidate URL string.
 */
function isHttpUrl(value: string | undefined): value is string {
	if (!value) {
		return false;
	}

	try {
		const parsed = new URL(value);
		return parsed.protocol === 'http:' || parsed.protocol === 'https:';
	} catch {
		return false;
	}
}

/**
 * Checks whether a space-delimited OAuth scope string includes Google Classroom read access.
 * @param scope Raw `scope` string stored on `oauth_accounts`.
 */
export function hasClassroomScopes(scope: string | null | undefined) {
	if (!scope) return false;
	const granted = new Set(scope.split(/\s+/).filter(Boolean));
	return GOOGLE_CLASSROOM_SCOPES.some((required) => granted.has(required));
}

/**
 * Builds the Google Classroom invite URL when `GOOGLE_CLASSROOM_COURSE_ID`
 * and `GOOGLE_CLASSROOM_COURSE_CODE` are configured.
 */
export function buildClassroomJoinUrl() {
	const courseId = process.env.GOOGLE_CLASSROOM_COURSE_ID?.trim();
	const code = process.env.GOOGLE_CLASSROOM_COURSE_CODE?.trim();
	if (!courseId || !code) return null;
	const encodedCourseId = Buffer.from(courseId, 'utf8').toString('base64url');
	return `https://classroom.google.com/c/${encodedCourseId}?cjc=${encodeURIComponent(code)}`;
}

interface ClassroomDueDate {
	year?: number;
	month?: number;
	day?: number;
}

interface ClassroomDueTime {
	hours?: number;
	minutes?: number;
}

interface ClassroomMaterial {
	driveFile?: {
		driveFile?: {
			title?: string;
			alternateLink?: string;
			thumbnailUrl?: string;
		};
		title?: string;
		alternateLink?: string;
		thumbnailUrl?: string;
	};
	youtubeVideo?: {
		title?: string;
		alternateLink?: string;
		thumbnailUrl?: string;
	};
	link?: {
		title?: string;
		url?: string;
		thumbnailUrl?: string;
	};
	form?: {
		title?: string;
		formUrl?: string;
		thumbnailUrl?: string;
	};
}
