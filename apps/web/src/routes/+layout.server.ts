import type { LayoutServerLoad } from './$types';

export const load: LayoutServerLoad = ({ request, url }) => {
	const proto = request.headers.get('x-forwarded-proto')?.split(',')[0]?.trim();
	const host =
		request.headers.get('x-forwarded-host')?.split(',')[0]?.trim() ??
		request.headers.get('host');
	const origin = proto && host ? `${proto}://${host}` : url.origin;
	return { origin };
};
