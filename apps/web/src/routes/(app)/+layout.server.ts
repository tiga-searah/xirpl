import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = ({ cookies }) => ({
	hasSession: Boolean(
		cookies.get('access_token') || cookies.get('refresh_token'),
	),
});
