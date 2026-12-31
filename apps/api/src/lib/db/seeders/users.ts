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

const USER_ID_BY_USERNAME: Readonly<Record<string, string>> = {
	akmal: 'f087d89a-3090-4ed4-929b-e53a82e94d53',
	dwiputra: 'dcc79905-b7ea-4c3f-9e30-e5aee60a5fab',
	agustina: '820d1c62-1ce4-4ff9-936d-9e65f7907ee3',
	bambang: 'fa0c2edd-f15f-4c44-835e-4ac0ac9babd4',
	bunga: '54a138e3-fee8-4140-a3cd-9cf1cf4bfcb9',
	anggraeni: 'b55780c7-40d9-4913-b9a3-28f443d922f3',
	fajri: '3feac5a1-86ad-4d7e-9a48-ecd041268755',
	fayakun: 'a2cbfb7f-1f65-4faa-b3b7-a0789891b1b6',
	fernanda: '63790ea0-b824-480a-a0aa-d919a82e855d',
	gading: '03375573-8c29-443c-8338-842f1ca17cad',
	intan: 'da68545f-63d9-4ed2-bd59-f6430b34b33e',
	khansaa: '33cf081b-b6f4-4e85-9446-a9f5e3ad4d09',
	khoirina: '96e4b0b5-3bc9-420d-8c2d-9f968d3ec0d9',
	arfa: '55b78f8f-2fba-4834-ad12-2e6d79c2a0b1',
	nazarani: 'db327e1f-163d-4ac0-9e5f-50944c8007ea',
	nikmah: 'd1f8f009-f157-49eb-abc8-44ae6a55a409',
	nafakhatul: 'c296d540-ba7b-4a21-8844-eaacb0f6607b',
	natasya: 'd683aa85-0866-4561-9764-222073e1b7a0',
	akbar: 'e8d8e889-5a1a-45d8-b226-52ca1571e91c',
	raya: '9e39a733-7f7c-4b33-9d4f-4bc753d999c3',
	rizka: 'd1b609e2-5f9d-40e6-ac4d-9dbb8664cd19',
	iqbal: '25c103cc-07a7-4f94-971b-cf0b1223e33d',
	fadhil: '28f9924e-832d-4071-8674-121f26e2b8a5',
	aryshaputra: 'fe04bf58-ecbe-4e11-aff1-c8da87f571b4',
	sakha: '1b5b387e-23b8-49e1-a0d4-9b1fccdfc185',
	salsabila: '23d736be-349f-43b8-99e0-550d8c709663',
	afriani: '9d66b26d-8b86-4b5c-b511-45b173e65fa8',
	siti: '5a589faa-fb74-44a3-9528-4af487a7b1b9',
	azalia: '357d34f3-7fa4-4e2d-8dda-7ece6b2a7a40',
	talita: 'e00deac9-c2c5-4dce-bd0f-e5fba3a27b70',
	tivano: 'f95db5ca-902b-46a7-ac5e-d5a07f979175',
	septiani: 'fdd0fa5b-060b-43c0-9526-10601997b4ff',
	umi: '43aa5fb9-a920-400b-a2cf-ef89a82979dc',
	viko: '184cefb1-2e46-4294-b84a-c837a71b17f0',
	sukasih: 'cb063c80-fe2a-4a14-8ea8-5aef7b1d0fd4',
	yunita: '907ed8e3-2b95-45c9-aeda-014ed1204512',
	alfian: '013ed391-46e4-4ce7-b992-5cc2f8733e4a',
	yenisri: 'bffd4445-7398-4155-8ef9-8a79bdd1e221',
	satrianur: '9170b9fb-b235-48c6-9098-abf5b55076de',
	yunida: '3ddbd1be-452c-41eb-b93b-160bd690f4aa',
	setiyanto: 'a84f7824-4bad-4ab4-9a25-e0519a33519a',
	aryareal: 'a0ad1965-c163-4863-8db9-cdbe0dd63917',
	nnez: 'eaae93b8-82c5-4553-87de-ccf071f318a6',
	letsfaywme: 'f672b730-ec4f-4297-a7df-b90d7952f07f',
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
				...(USER_ID_BY_USERNAME[username]
					? { id: USER_ID_BY_USERNAME[username] }
					: {}),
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
			...(USER_ID_BY_USERNAME[username]
				? { id: USER_ID_BY_USERNAME[username] }
				: {}),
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
			...(USER_ID_BY_USERNAME[username]
				? { id: USER_ID_BY_USERNAME[username] }
				: {}),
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
