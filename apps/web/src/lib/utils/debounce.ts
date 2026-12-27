export interface DebouncedFunction<TArgs extends unknown[]> {
	(...args: TArgs): void;
	cancel: () => void;
}

/**
 * Delays invoking `fn` until `delayMs` have elapsed since the last call.
 * Call `.cancel()` during component cleanup to prevent stale invocations.
 */
export function debounce<TArgs extends unknown[]>(
	fn: (...args: TArgs) => void,
	delayMs = 300,
): DebouncedFunction<TArgs> {
	let timer: ReturnType<typeof setTimeout> | null = null;

	const debounced = (...args: TArgs) => {
		if (timer !== null) clearTimeout(timer);
		timer = setTimeout(() => {
			timer = null;
			fn(...args);
		}, delayMs);
	};

	debounced.cancel = () => {
		if (timer !== null) {
			clearTimeout(timer);
			timer = null;
		}
	};

	return debounced;
}
