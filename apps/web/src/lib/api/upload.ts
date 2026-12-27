import { compressImageForUpload } from '#lib/utils/image.js';
import { api } from './client';
import { unwrapApi } from './envelope';

function putFileWithProgress(
	uploadUrl: string,
	file: File,
	options?: UploadOptions,
) {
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
	purpose: 'avatar' | 'banner' | 'album' | 'attachment',
	options?: UploadOptions,
): Promise<PresignedUploadResult> {
	options?.onStageChange?.('compressing');
	const preparedFile = await compressImageForUpload(file, {
		purpose,
		onProgress: options?.onCompressProgress,
	});
	options?.onStageChange?.('uploading');
	const response = await api.storage.public.presign.post({
		purpose,
		contentType: preparedFile.type,
		sizeBytes: preparedFile.size,
	});
	const presign = unwrapApi(response).data as {
		uploadUrl: string;
		objectKey: string;
		publicUrl?: string | null;
	};
	await putFileWithProgress(presign.uploadUrl, preparedFile, options);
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
	options?.onStageChange?.('compressing');
	const preparedFile = await compressImageForUpload(file, {
		purpose: 'journal_proof',
		onProgress: options?.onCompressProgress,
	});
	options?.onStageChange?.('uploading');
	const response = await api.storage.private.presign.post({
		purpose: 'journal_proof',
		contentType: preparedFile.type,
		sizeBytes: preparedFile.size,
	});
	const presign = unwrapApi(response).data as {
		uploadUrl: string;
		objectKey: string;
	};
	await putFileWithProgress(presign.uploadUrl, preparedFile, options);
	return { objectKey: presign.objectKey };
}

export interface PresignedUploadResult {
	objectKey: string;
	publicUrl?: string | null;
}

export interface UploadOptions {
	onProgress?: (percent: number) => void;
	onCompressProgress?: (percent: number) => void;
	onStageChange?: (stage: 'compressing' | 'uploading') => void;
	signal?: AbortSignal;
}
