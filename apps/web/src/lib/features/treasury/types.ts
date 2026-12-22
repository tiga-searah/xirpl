export type DayOfWeek =
	| 'monday'
	| 'tuesday'
	| 'wednesday'
	| 'thursday'
	| 'friday'
	| 'saturday'
	| 'sunday';

export interface TreasurySummary {
	totalIncome: number;
	duesIncome: number;
	otherIncome: number;
	totalExpense: number;
	balance: number;
	weeklyFee: number;
	startDate: string;
	kasDay: DayOfWeek;
	currentWeek: {
		year: number;
		week: number;
		kasDate: string;
		deadlineDate: string;
		paidCount: number;
		partialCount: number;
		unpaidCount: number;
	};
	from: string | null;
	to: string | null;
}

export interface TreasuryTransaction {
	id: string;
	type: 'income' | 'expense';
	amount: number;
	category: string;
	description: string | null;
	userId: string | null;
	transactionDate: string;
	recordedBy: string | null;
	createdAt: string | Date;
	student: { id: string; username: string; displayName: string } | null;
	recorder: { id: string; username: string; displayName: string } | null;
}

export interface TreasuryMatrixWeek {
	year: number;
	week: number;
	kasDate: string;
	deadlineDate: string;
	isOverride: boolean;
	reason: string | null;
}

export interface TreasuryDueEntry {
	id: string;
	periodYear: number;
	periodWeek: number;
	amountDue: number;
	amountPaid: number;
	status: 'unpaid' | 'partial' | 'paid';
	paidAt: string | Date | null;
	xpEarned: number;
	allocations: {
		transactionId: string;
		amount: number;
		transactionDate: string;
	}[];
}

export interface TreasuryMatrixStudent {
	user: {
		id: string;
		username: string;
		displayName: string;
		nis: string | null;
		avatarUrl: string | null;
	};
	creditBalance: number;
	unpaidWeeks: number;
	totalOwed: number;
	dues: TreasuryDueEntry[];
}

export interface TreasuryDuesMatrix {
	month: string;
	startDate: string;
	weeklyFee: number;
	kasDay: DayOfWeek;
	weeks: TreasuryMatrixWeek[];
	students: TreasuryMatrixStudent[];
}

export interface SimpleStudent {
	id: string;
	username: string;
	displayName: string;
	avatarUrl: string | null;
}
