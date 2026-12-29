import { and, eq, isNull } from 'drizzle-orm';
import { db } from '#lib/db/index';
import { users } from '#lib/db/schema/auth';

const STUDENT_NIS_START = 258_707;
const STUDENT_EMAIL_DOMAIN = 'student.smkn1kandeman.sch.id';
const TEACHER_EMAIL_DOMAIN = 'smkn1kandeman.sch.id';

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

const AVATAR_URL_BY_USERNAME: Readonly<Record<string, string>> = {
	akmal:
		'https://lh3.googleusercontent.com/a/ACg8ocLM2xGNNEqgbvXcyuNj7DFa_6ijJUkl-ZtyzfRaNTYJBzgPvQ=s96-c',
	dwiputra:
		'https://lh3.googleusercontent.com/a/ACg8ocIyuT6SaHAQkHH3iXivzlyMtXXEShqbBv4h6JLO39aTW8gIog=s96-c',
	agustina:
		'https://lh3.googleusercontent.com/a/ACg8ocLp92Y_N5JSIO4ngl24TwxVTiwh9rEtekhTsR7KFmQS9lKhig=s96-c',
	bambang:
		'https://lh3.googleusercontent.com/a/ACg8ocJSod5_7ai7zNBmX8l1x_WbWkgIMsGNGE1JwRAgYx1cRJil5A=s96-c',
	bunga:
		'https://lh3.googleusercontent.com/a/ACg8ocJ8hqql5XW__qKZX7AFqf0dhU8jmw5RXehTSsvso9WqZAGIzw=s96-c',
	anggraeni:
		'https://lh3.googleusercontent.com/a/ACg8ocJNvCqGx52eM02OJAeqKCLwEHiH4nCr0iLm_tXOGlTlSkOX5Q=s96-c',
	fajri:
		'https://lh3.googleusercontent.com/a/ACg8ocIDwmW505_gxJOm2CEX7N1YqDA72jr5tD7YgPQo1mr32_SVqg=s96-c',
	fayakun:
		'https://lh3.googleusercontent.com/a/ACg8ocLQj34Bqy9JkN2QtgDGlYe0nCs8OLeV6iPXd9KL7mN7RcRd=s96-c',
	fernanda:
		'https://lh3.googleusercontent.com/a/ACg8ocK5pAdmMCmkgAynOi4jkACzlp1aPAiWroQDZAZ0S0Gq0khnFQ=s96-c',
	gading:
		'https://lh3.googleusercontent.com/a/ACg8ocKzhln-mWejYUZLlbn-fw-yb-0Q2LtzhRljMIEbC329fJzaeg=s96-c',
	intan:
		'https://lh3.googleusercontent.com/a/ACg8ocKh5er2f9Z08d6rg-LULEE1cUFzrtWKtIHqEVyXa1msnD0R=s96-c',
	khansaa:
		'https://lh3.googleusercontent.com/a/ACg8ocIuk6xltqPCFoLctxbMCLxs31s20jmmUjYqIdeSYsp1WZKJFw=s96-c',
	khoirina:
		'https://lh3.googleusercontent.com/a/ACg8ocLRDxmcae2994k7r9PNNJVjSWVBPB3NX4b_1FZOhCXP-bbnHg=s96-c',
	arfa:
		'https://lh3.googleusercontent.com/a/ACg8ocKqQzJCZjhcroFacJ6lnFhVp1-4GlQlJ26mpVrgasM6E56InA=s96-c',
	nazarani:
		'https://lh3.googleusercontent.com/a/ACg8ocIjgBisG4mOikjAH0YpcsnKZOlzyp0tlkGYL9GKjziNrnkhug=s96-c',
	nikmah:
		'https://lh3.googleusercontent.com/a/ACg8ocLOOkQgv3yHtt1Z0NJnBlNdQd0mFppHm86PugxdDn0osHYp9A=s96-c',
	nafakhatul:
		'https://lh3.googleusercontent.com/a/ACg8ocKWqxOvL7OYEr6-m-ZKLf9KvCPwS9wFrWGqRR5l6kxagXxQYg=s96-c',
	natasya:
		'https://lh3.googleusercontent.com/a/ACg8ocLwBxwrXk9ySExWE3sdcEZvJmDGp3WKDCVK0scD90ULNvFk2g=s96-c',
	akbar:
		'https://lh3.googleusercontent.com/a/ACg8ocId_6kV5kB51YaK2cOJslZAxkImub6mzr_VgyBHs84BQc0myQ=s96-c',
	raya:
		'https://lh3.googleusercontent.com/a/ACg8ocJtQMIkG-va_Ph7Llz5nnmZyjpGeP12tMIxwLEbBcALUksoog=s96-c',
	rizka:
		'https://lh3.googleusercontent.com/a/ACg8ocKCHkJzwZmEcLzkNFyzN0s9ABvYsmiAfIl1_rEoN-rdk-CRdQ=s96-c',
	iqbal:
		'https://lh3.googleusercontent.com/a/ACg8ocL7jDw6u5L5BeynVBuFh8Ucf3kfRO6uFr-BGlZofcrMt89OJA=s96-c',
	fadhil:
		'https://lh3.googleusercontent.com/a/ACg8ocJCIjm9M33epxaoxRKCQgWlKPQ9fvjzbkFuYfchSbaOPCCTXg=s96-c',
	aryshaputra:
		'https://lh3.googleusercontent.com/a/ACg8ocJFeFnu9Iinka7FEWZ9wuhFk5xJLQxNYJ08gEPSnGeKdE9g4w=s96-c',
	sakha:
		'https://lh3.googleusercontent.com/a/ACg8ocLoNpDI0MbTqcmugzm7Ucw9i0_l025u32FT-hFtmKYUw5YYoA=s96-c',
	salsabila:
		'https://lh3.googleusercontent.com/a/ACg8ocK0E5mp4kMjbriZf8BNHs4MciIxIfvJwNIocVnNkBI-C7YD9Q=s96-c',
	afriani:
		'https://lh3.googleusercontent.com/a/ACg8ocJh_5StPBxfn_BxUZ1dIaqgmkvVNfNhyQ9bEFNt3pJkYUlV=s96-c',
	siti:
		'https://lh3.googleusercontent.com/a/ACg8ocKUgk2MlFcafGj9G6mXmqVzCNKjWwOtT492IwifLfc7oxtuBQ=s96-c',
	azalia:
		'https://lh3.googleusercontent.com/a/ACg8ocK_l5Zg_oE8hI0Ge-X9UBxB5SK4Gk05omK7h1c2gZwShDrEyw=s96-c',
	talita:
		'https://lh3.googleusercontent.com/a/ACg8ocJkiQVvHvZkKu4hDcxl0GrNMsWuvUDuf1fwXcMZRbfEuzqZpA=s96-c',
	tivano:
		'https://lh3.googleusercontent.com/a/ACg8ocIZK9d8X3G7QgNyQAr-c_vBfke9voKgXcXqmoX5PFyhZM3Nqw=s96-c',
	septiani:
		'https://lh3.googleusercontent.com/a/ACg8ocKTMi9fCM4sp8EOnrxXT4x7jX9VAXExPrrXle7vzu2-4gpsDQ=s96-c',
	umi:
		'https://lh3.googleusercontent.com/a/ACg8ocLIr2OhysBYxeaUUdUEXdKgGVtSZoNppy01qrgiVxUlJ84acw=s96-c',
	viko:
		'https://lh3.googleusercontent.com/a/ACg8ocLtoYia_vFujQOhG27HvWqArpK31Tth81y5q631WXV_4TdEDw=s96-c',
	sukasih:
		'https://lh3.googleusercontent.com/a/ACg8ocKrMW_mV1bq3c1ADey0ytAI3Z9nQ2-Wk_0plPTM1dbMak-H5Q=s96-c',
	yunita:
		'https://lh3.googleusercontent.com/a/ACg8ocIP86hAtK_S32Y7H14hSavjAwLCq4onTAq2i_Rhl8bfc1gjpw=s96-c',
	nnez:
		'https://lh3.googleusercontent.com/a/ACg8ocKq_JSDL5ECvYChk3KBZlmr-mASpw8fQUBRpVPeZdgV77_my4e7=s96-c',
	aryareal:
		'https://lh3.googleusercontent.com/a/ACg8ocKA5lWZNHlwm70GVgnYr7qpACZggsWqFJF5TiUbyOzXx8ap7G7Y=s96-c',
	yenisri:
		'https://lh3.googleusercontent.com/a/ACg8ocKru1DIFYYetV7uxDF-kY4OUWoZJPG1VHmUiju5aUyCeuVb8fVF=s96-c',
	satrianur:
		'https://lh3.googleusercontent.com/a/ACg8ocLX6GOUmckHyz9leQDWG2y5MD-79PmtxAZCGYhj-mb_kC0dWg=s96-c',
	alfian:
		'https://lh3.googleusercontent.com/a/ACg8ocLVYDAt194thi6z5fnkMvqjIocqz9rBULJRJD5UQVMxjsb-1hs=s96-c',
	letsfaywme:
		'https://lh3.googleusercontent.com/a/ACg8ocKlGYC_usjzv6O50YLID62Or-Zg6PakoiJ0d3l7Rr8lfZUN_eA=s96-c',
};

/**
 * Seeds students, teachers, and admins.
 * Outside production, assigns the development seed password to all seeded users.
 */
export async function seedUsers() {
	if (!process.env.DATABASE_URL) {
		throw new Error('DATABASE_URL is not configured.');
	}

	const isDev = process.env.NODE_ENV !== 'production';
	const passwordHash = isDev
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
				avatarUrl: AVATAR_URL_BY_USERNAME[username] ?? null,
				passwordHash,
				createdAt: new Date('2025-07-14T00:00:00+07:00'),
			};
		}),
		...TEACHER_ROWS.map(([username, displayName, gender]) => ({
			email: `${username}@${TEACHER_EMAIL_DOMAIN}`,
			username,
			displayName,
			nis: null,
			role: 'teacher' as const,
			gender,
			avatarUrl: AVATAR_URL_BY_USERNAME[username] ?? null,
			passwordHash,
		})),
		...ADMIN_ROWS.map(([email, username, displayName, gender]) => ({
			email,
			username,
			displayName,
			nis: null,
			role: 'admin' as const,
			gender,
			avatarUrl: AVATAR_URL_BY_USERNAME[username] ?? null,
			passwordHash,
		})),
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

	if (isDev && passwordHash) {
		const updated = await db
			.update(users)
			.set({ passwordHash })
			.where(and(isNull(users.passwordHash), isNull(users.deletedAt)))
			.returning({ id: users.id });
		if (updated.length > 0) {
			console.log(`Backfilled dev password for ${updated.length} existing users.`);
		}
	}

	let backfilledAvatars = 0;
	for (const [username, avatarUrl] of Object.entries(AVATAR_URL_BY_USERNAME)) {
		const updated = await db
			.update(users)
			.set({ avatarUrl })
			.where(
				and(
					eq(users.username, username),
					isNull(users.avatarUrl),
					isNull(users.deletedAt),
				),
			)
			.returning({ id: users.id });
		backfilledAvatars += updated.length;
	}
	if (backfilledAvatars > 0) {
		console.log(`Backfilled avatar URLs for ${backfilledAvatars} existing users.`);
	}

	console.log(
		`Seeded ${inserted.length}/${seedRows.length} users (${seedRows.length - inserted.length} skipped).`,
	);

	return inserted;
}

if (import.meta.main) {
	await seedUsers();
	process.exit(0);
}
