import imageCompression from 'browser-image-compression';

const DEFAULT_IMAGE_COMPRESS_PRESET = {
	maxDimension: 1920,
	quality: 0.82,
	maxSizeMB: 2,
} as const;

const IMAGE_COMPRESS_PRESETS = {
	avatar: { maxDimension: 512, quality: 0.82, maxSizeMB: 0.5 },
	banner: { maxDimension: 1600, quality: 0.82, maxSizeMB: 1.5 },
	album: { maxDimension: 1920, quality: 0.82, maxSizeMB: 2 },
	attachment: { maxDimension: 1920, quality: 0.82, maxSizeMB: 2 },
	journal_proof: { maxDimension: 1600, quality: 0.8, maxSizeMB: 1.2 },
} as const;

const SKIP_COMPRESS_MIME_TYPES = new Set(['image/gif', 'image/svg+xml']);

function replaceExtension(filename: string, mimeType: string) {
	const extension =
		mimeType === 'image/webp'
			? 'webp'
			: mimeType === 'image/png'
				? 'png'
				: 'jpg';
	const dotIndex = filename.lastIndexOf('.');
	const base = dotIndex > 0 ? filename.slice(0, dotIndex) : filename || 'image';
	return `${base}.${extension}`;
}

/**
 * Compresses and resizes a raster image in the browser using `browser-image-compression`.
 * Non-images, GIFs, SVGs, and images where compression does not reduce size are returned unchanged.
 * @param file Source browser File instance.
 * @param options Optional upload purpose, explicit overrides, and progress callback.
 * @returns Compressed WebP File, or the original File when compression is skipped or unhelpful.
 */
export async function compressImageForUpload(
	file: File,
	options?: ImageCompressOptions,
): Promise<File> {
	if (
		typeof document === 'undefined' ||
		!file.type.startsWith('image/') ||
		SKIP_COMPRESS_MIME_TYPES.has(file.type.toLowerCase())
	) {
		return file;
	}

	const preset = options?.purpose
		? IMAGE_COMPRESS_PRESETS[options.purpose]
		: DEFAULT_IMAGE_COMPRESS_PRESET;

	try {
		const compressed = await imageCompression(file, {
			maxWidthOrHeight: options?.maxDimension ?? preset.maxDimension,
			maxSizeMB: options?.maxSizeMB ?? preset.maxSizeMB,
			initialQuality: options?.quality ?? preset.quality,
			fileType: 'image/webp',
			useWebWorker: true,
			onProgress: options?.onProgress,
		});

		if (compressed.size >= file.size) {
			return file;
		}

		return new File(
			[compressed],
			replaceExtension(file.name, compressed.type || 'image/webp'),
			{
				type: compressed.type || 'image/webp',
				lastModified: file.lastModified,
			},
		);
	} catch {
		return file;
	}
}

export interface ImageCompressOptions {
	purpose?: keyof typeof IMAGE_COMPRESS_PRESETS;
	maxDimension?: number;
	quality?: number;
	maxSizeMB?: number;
	onProgress?: (percent: number) => void;
}
