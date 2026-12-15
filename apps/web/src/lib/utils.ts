import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function mergeProps(
  ...sources: Array<Record<string, unknown> | undefined>
): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const source of sources) {
    if (!source) continue;
    for (const key of Reflect.ownKeys(source)) {
      const next = source[key as keyof typeof source];
      if (typeof key === 'symbol') {
        result[key as unknown as string] = next;
        continue;
      }
      const prev = result[key];
      if (
        key.startsWith('on') &&
        typeof prev === 'function' &&
        typeof next === 'function'
      ) {
        result[key] = (...args: unknown[]) => {
          (prev as (...a: unknown[]) => unknown)(...args);
          (next as (...a: unknown[]) => unknown)(...args);
        };
      } else if (key === 'class') {
        result[key] = cn(prev as ClassValue, next as ClassValue);
      } else if (
        key === 'style' &&
        typeof prev === 'string' &&
        typeof next === 'string'
      ) {
        result[key] = `${prev}; ${next}`;
      } else if (next !== undefined) {
        result[key] = next;
      }
    }
  }
  return result;
}

/**
 * Debounce function to limit the rate at which a function can be called.
 * @param fn The function to debounce.
 * @param delay The delay in milliseconds.
 * @returns The debounced function.
 */
export function debounce<T extends (...args: any[]) => any>(
  fn: T,
  delay: number,
) {
  let timer: ReturnType<typeof setTimeout>;

  return (...args: Parameters<T>) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}
