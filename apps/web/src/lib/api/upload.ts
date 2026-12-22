import { api } from './client';
import { unwrapApi } from './envelope';

export type PublicUploadPurpose = 'avatar' | 'banner' | 'album' | 'attachment';

export interface PresignedUploadResult {
	objectKey: string;
	publicUrl?: string | null;
}

export interface UploadOptions {
	onProgress?: (percent: number) => void;
	signal?: AbortSignal;
}

function putFileWithProgress(
	uploadUrl: string,
	file: File,
	options?: UploadOptions,
): Promise<void> {
	const { promise, resolve, reject } = Promise.withResolvers<void>();
	const xhr = new XMLHttpRequest();
	xhr.open('PUT', uploadUrl);
	xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');

	xhr.upload.onprogress = (event) => {
		if (event.lengthComputable && options?.onProgress) {
			options.onProgress(Math.round((event.loaded / event.total) * 100));
		}
	};

	xhr.onload = () => {
		if (xhr.status >= 200 && xhr.status < 300) {
			options?.onProgress?.(100);
			resolve();
			return;
		}
		reject(new Error(`Unggahan gagal dengan status ${xhr.status}.`));
	};

	xhr.onerror = () =>
		reject(new Error('Koneksi bermasalah saat mengunggah file.'));
	xhr.onabort = () => reject(new Error('Unggahan dibatalkan.'));

	if (options?.signal) {
		if (options.signal.aborted) {
			reject(new Error('Unggahan dibatalkan.'));
			return promise;
		}
		options.signal.addEventListener('abort', () => xhr.abort(), { once: true });
	}

	xhr.send(file);
	return promise;
}

/**
 * Uploads a file directly to the RustFS `public` bucket via backend presigned URL.
 * @param file Browser File instance.
 * @param purpose Backend storage key prefix.
 * @param options Optional progress callback and abort signal.
 */
export async function uploadPublicFile(
	file: File,
	purpose: PublicUploadPurpose,
	options?: UploadOptions,
): Promise<PresignedUploadResult> {
	const response = await api.storage.public.presign.post({
		purpose,
		contentType: file.type,
		sizeBytes: file.size,
	});
	const presign = unwrapApi(response).data as {
		uploadUrl: string;
		objectKey: string;
		publicUrl?: string | null;
	};
	await putFileWithProgress(presign.uploadUrl, file, options);
	return { objectKey: presign.objectKey, publicUrl: presign.publicUrl };
}

/**
 * Uploads a journal proof directly to the RustFS `private` bucket via backend presigned URL.
 * @param file Browser File instance.
 * @param options Optional progress callback and abort signal.
 */
export async function uploadPrivateProof(
	file: File,
	options?: UploadOptions,
): Promise<PresignedUploadResult> {
	const response = await api.storage.private.presign.post({
		purpose: 'journal_proof',
		contentType: file.type,
		sizeBytes: file.size,
	});
	const presign = unwrapApi(response).data as {
		uploadUrl: string;
		objectKey: string;
	};
	await putFileWithProgress(presign.uploadUrl, file, options);
	return { objectKey: presign.objectKey };
}
