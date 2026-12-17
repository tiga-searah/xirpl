import { describe, expect, it, vi } from 'bun:test';
import { mergeProps } from '#lib/utils.ts';

describe('mergeProps', () => {
  it('chains event handlers without overwriting caller handlers', () => {
    const calls: string[] = [];
    const callerClick = vi.fn(() => calls.push('caller'));
    const triggerClick = vi.fn(() => calls.push('trigger'));

    const merged = mergeProps(
      { onclick: callerClick, type: 'button' },
      { onclick: triggerClick, 'data-state': 'closed' },
    );

    expect(merged.type).toBe('button');
    expect(merged['data-state']).toBe('closed');

    (merged.onclick as (e: unknown) => void)({ type: 'click' });
    expect(callerClick).toHaveBeenCalledTimes(1);
    expect(triggerClick).toHaveBeenCalledTimes(1);
    expect(calls).toEqual(['caller', 'trigger']);
  });

  it('merges class names and style strings and preserves symbol keys', () => {
    const attachSym = Symbol('attach');
    const attachFn = () => {};

    const merged = mergeProps(
      { class: 'px-2 text-sm', style: 'color: red' },
      {
        class: 'px-4 font-bold',
        style: 'background: blue',
        [attachSym]: attachFn,
      },
    );

    expect(merged.class).toBe('text-sm px-4 font-bold');
    expect(merged.style).toBe('color: red; background: blue');
    expect((merged as Record<symbol, unknown>)[attachSym]).toBe(attachFn);
  });

  it('does not overwrite defined props with undefined', () => {
    const merged = mergeProps({ id: 'btn-1' }, { id: undefined });
    expect(merged.id).toBe('btn-1');
  });
});
