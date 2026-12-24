import { db } from '../index';
import { users } from '../schema/auth';

const STUDENT_NIS_START = 258_707;
const STUDENT_EMAIL_DOMAIN = 'student.smkn1kandeman.sch.id';
const TEACHER_EMAIL_DOMAIN = 'smkn1kandeman.sch.id';
const DUMMY_EMAIL_DOMAIN = 'xirpl.dev';

const STUDENT_ROWS = [
	['akmal', 'Akmal Ridho Maulana', 'male'],
	['dwiputra', 'Arya Dwiputra', 'male'],
	['agustina', 'Auliya Agustina', 'female'],
	['bambang', 'Bambang Setiyo Aji', 'male'],
	['bunga', 'Bunga Puspita Sari', 'female'],
	['anggraeni', 'Dwi Anggraeni', 'female'],
	['fajri', 'Fajri Riqza Mustofa', 'male'],
	['fayakun', 'Fayakun Ahmad Isa', 'male'],
	['fernanda', 'Fernanda Athalia Atikah Talita', 'female'],
	['gading', 'Gading Azriel Prasetyo', 'male'],
	['intan', 'Intan Retno Sari', 'female'],
	['khansaa', 'Khansaa Ayu Alkaila', 'female'],
	['khoirina', 'Leny Khoirina', 'female'],
	['arfa', 'M. Adyatma Arfa Wibowo', 'male'],
	['nazarani', 'Nadia Nazarani', 'female'],
	['nikmah', 'Nadlifatun Nikmah', 'female'],
	['nafakhatul', 'Nafakhatul Khimayah Umi', 'female'],
	['natasya', 'Natasya Delfitaris Tania', 'female'],
	['akbar', 'Noval Akbar', 'male'],
	['raya', 'Raya Reiravanza Ramadhani', 'female'],
	['rizka', 'Rizka Uly Auliya Prambuyung', 'female'],
	['iqbal', 'Rizki Iqbal Tawakkal', 'male'],
	['fadhil', 'Rizki Muhammad Fadhil', 'male'],
	['aryshaputra', 'Roichan Aryshaputra', 'male'],
	['sakha', "Sakha' Dita Aprilia", 'female'],
	['salsabila', 'Salwa Salsabila', 'female'],
	['afriani', 'Siti Afriani', 'female'],
	['siti', 'Siti Fatimah Putri A S', 'female'],
	['azalia', 'Syifa Azalia', 'female'],
	['talita', 'Talita Zakiyatul Maghfiroh', 'female'],
	['tivano', 'Tivano Bima Kusuma', 'male'],
	['septiani', 'Tyas Septiani', 'female'],
	['umi', 'Umi Fadilah Nur Aisyah', 'female'],
	['viko', 'Viko Ediyansah Putra', 'male'],
	['sukasih', 'Vina Sukasih', 'female'],
	['yunita', 'Yunita Dwi Pratiwi', 'female'],
] as const;

const TEACHER_ROWS = [
	['alfian', 'Alfian Faiz, S.Pd.', 'male'],
	['yenisri', 'Yeni Sri Utami, S.Pd.', 'female'],
	['satrianur', 'Satria Nur Karim Amrullah, S.Pd.', 'male'],
	['yulirahayu', 'Yuli Rahayu, S.Pd.', 'female'],
	['laely', 'Laely Hilalliyah, S.Fil.I, M.Pd.', 'female'],
	['yunida', 'Yunida, S.Si., M.Pd.', 'female'],
	['sigitpurnomo', 'Sigit Purnomo, S.Pd.', 'male'],
	['abduladjis', 'Abdul Adjis, S.Kom.', 'male'],
	['santi', 'Santi Ihtiarini, S.Pd.', 'female'],
	['chanifahulfah', 'Chanifah Ulfah, S.Pd.', 'female'],
	['solekha', 'Solekha, S.Pd.', 'female'],
	['mariaulfa', 'Maria Ulfa, S.Pd.', 'female'],
	['suharti', 'Suharti, S.Pd.', 'female'],
	['anggaraindra', 'Anggara Indra Prasetyadi, S.Pd.', 'male'],
	['nuranisanikaismawati', 'Nur Anisa Nika Ismawati, S.Pd.', 'female'],
	['setiyanto', 'Setiyanto, S.Pd., M.Pd.', 'male'],
] as const;

const ADMIN_ROWS = [
	['aryadwiputra193@gmail.com', 'aryareal', 'AryaReal', 'male'],
	['novala1710@gmail.com', 'nnez', 'znenn', 'male'],
	['fayakunachmadisa2010@gmail.com', 'letsfaywme', 'OnlyFays', 'male'],
] as const;

const DUMMY_ROWS = [
	['admin', 'Admin', 'male', 'admin'],
	['admin1', 'Fadmin', 'female', 'admin'],
	['teacher', 'Guru', 'male', 'teacher'],
	['student', 'Siswa', 'male', 'student'],
	['student1', 'Siswi', 'female', 'student'],
	['student2', 'Bendahara', 'female', 'student'],
	['student3', 'Sekretaris', 'male', 'student'],
] as const;

/**
 * Seeds students, teachers, admins, and (outside production) development dummy accounts.
 */
export async function seedUsers() {
	if (!process.env.DATABASE_URL) {
		throw new Error('DATABASE_URL is not configured.');
	}

	const includeDummy = process.env.NODE_ENV !== 'production';
	const dummyPasswordHash = includeDummy
		? await Bun.password.hash(process.env.SEED_PASSWORD ?? 'akurpl123')
		: null;

	const seedRows: Array<typeof users.$inferInsert> = [
		...STUDENT_ROWS.map(([username, displayName, gender], index) => {
			const nis = String(STUDENT_NIS_START + index);
			return {
				email: `${username}${nis}@${STUDENT_EMAIL_DOMAIN}`,
				username,
				displayName,
				nis,
				role: 'student' as const,
				gender,
				passwordHash: null,
			};
		}),
		...TEACHER_ROWS.map(([username, displayName, gender]) => ({
			email: `${username}@${TEACHER_EMAIL_DOMAIN}`,
			username,
			displayName,
			nis: null,
			role: 'teacher' as const,
			gender,
			passwordHash: null,
		})),
		...ADMIN_ROWS.map(([email, username, displayName, gender]) => ({
			email,
			username,
			displayName,
			nis: null,
			role: 'admin' as const,
			gender,
			passwordHash: null,
		})),
		...(includeDummy
			? DUMMY_ROWS.map(([username, displayName, gender, role]) => ({
					email: `${username}@${DUMMY_EMAIL_DOMAIN}`,
					username,
					displayName,
					nis: null,
					role,
					gender,
					passwordHash: dummyPasswordHash,
				}))
			: []),
	];

	const inserted = await db
		.insert(users)
		.values(seedRows)
		.onConflictDoNothing()
		.returning({
			id: users.id,
			email: users.email,
			role: users.role,
		});

	console.log(
		`Seeded ${inserted.length}/${seedRows.length} users (${seedRows.length - inserted.length} skipped).`,
	);

	return inserted;
}

if (import.meta.main) {
	await seedUsers();
	process.exit(0);
}
