import type { BazzarOrder } from '@be/modules/bazzar-orders/model';
import { describe, expect, it } from 'bun:test';
import {
  BAZZAR_LOCKED,
  computeOrderTotals,
  flavorGroups,
  flavorLabel,
  groupByItem,
  groupByStudents,
  resizeFlavors,
  sortOrders,
  toPayloadFlavor,
} from '#lib/features/bazzar-orders/orders.ts';

function makeOrder(overrides: Partial<BazzarOrder> = {}): BazzarOrder {
  return {
    id: 'order-1',
    customer_name: 'Budi',
    seller: 'Andi',
    food_quantity: 2,
    drink_quantity: 1,
    food_flavors: ['pedas', 'pedas'],
    price: 15000,
    note: null,
    done: false,
    created_at: '2026-04-10T08:00:00.000Z',
    updated_at: '2026-04-10T08:00:00.000Z',
    ...overrides,
  };
}

describe('bazzar-orders helpers', () => {
  it('keeps BAZZAR_LOCKED true matching production state', () => {
    expect(BAZZAR_LOCKED).toBe(true);
  });

  it('resizes flavor rows cleanly while preserving existing picks', () => {
    const initial = resizeFlavors([], 2);
    expect(initial).toHaveLength(2);
    initial[0]!.picked = ['pedas', 'manis'];

    const grown = resizeFlavors(initial, 3);
    expect(grown).toHaveLength(3);
    expect(grown[0]!.picked).toEqual(['pedas', 'manis']);
    expect(grown[2]!.picked).toEqual([]);

    const shrunk = resizeFlavors(grown, 1);
    expect(shrunk).toHaveLength(1);
    expect(shrunk[0]!.picked).toEqual(['pedas', 'manis']);
  });

  it('normalizes payload flavors, labels, and flavor groups including missing original fill-in', () => {
    expect(toPayloadFlavor([])).toBe('original');
    expect(toPayloadFlavor(['manis', 'pedas'])).toBe('pedas+manis');

    expect(flavorLabel('')).toBe('Original');
    expect(flavorLabel('original')).toBe('Original');
    expect(flavorLabel('pedas+balado')).toBe('Pedas + Balado');

    expect(flavorGroups(['pedas', 'pedas', 'balado'], 4)).toEqual([
      { entry: 'pedas', count: 2 },
      { entry: 'balado', count: 1 },
      { entry: 'original', count: 1 },
    ]);
  });

  it('sorts orders across all keys and tie-breaks by newest created_at', () => {
    const o1 = makeOrder({
      id: '1',
      customer_name: 'Zara',
      seller: 'Bima',
      food_quantity: 1,
      drink_quantity: 3,
      price: 20000,
      done: false,
      created_at: '2026-04-10T08:00:00.000Z',
    });
    const o2 = makeOrder({
      id: '2',
      customer_name: 'Andi',
      seller: 'Citra',
      food_quantity: 4,
      drink_quantity: 0,
      price: 20000,
      done: true,
      created_at: '2026-04-10T09:00:00.000Z',
    });

    expect(
      sortOrders([o1, o2], 'customer_name', 'asc').map((o) => o.id),
    ).toEqual(['2', '1']);
    expect(sortOrders([o1, o2], 'price', 'desc').map((o) => o.id)).toEqual([
      '1',
      '2',
    ]);
    expect(sortOrders([o1, o2], 'price', 'asc').map((o) => o.id)).toEqual([
      '2',
      '1',
    ]);
    expect(sortOrders([o1, o2], 'done', 'desc').map((o) => o.id)).toEqual([
      '2',
      '1',
    ]);
    expect(
      sortOrders([o1, o2], 'drink_quantity', 'desc').map((o) => o.id),
    ).toEqual(['1', '2']);
  });

  it('computes order totals, item groups, and student groups', () => {
    const orders = [
      makeOrder({
        id: '1',
        seller: 'Andi',
        food_quantity: 2,
        drink_quantity: 1,
        price: 15000,
        done: true,
      }),
      makeOrder({
        id: '2',
        seller: 'CustomSeller',
        food_quantity: 0,
        drink_quantity: 2,
        food_flavors: [],
        price: 10000,
        done: false,
      }),
    ];

    expect(computeOrderTotals(orders)).toEqual({
      foodCount: 2,
      drinkCount: 3,
      totalPrice: 25000,
      doneCount: 1,
    });

    const items = groupByItem(orders);
    expect(items[0]!.summary).toEqual({
      orderCount: 1,
      foodCount: 2,
      drinkCount: 0,
      totalPrice: 10000,
      doneCount: 1,
    });
    expect(items[1]!.summary).toEqual({
      orderCount: 2,
      foodCount: 0,
      drinkCount: 3,
      totalPrice: 15000,
      doneCount: 1,
    });

    const students = [
      { name: 'Andi', nis: 1001 },
      { name: 'Budi', nis: 1002 },
    ];
    const byStudent = groupByStudents(
      students,
      orders,
      orders,
      'revenue',
      'desc',
    );
    expect(byStudent.map((g) => g.title)).toEqual([
      'Andi',
      'CustomSeller',
      'Budi',
    ]);
    expect(byStudent[0]!.subtitle).toBe('NIS: 1001');
    expect(byStudent[1]!.subtitle).toBe('Penjual');
    expect(byStudent[2]!.orders).toHaveLength(0);
  });
});
