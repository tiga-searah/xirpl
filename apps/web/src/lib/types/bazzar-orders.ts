export type GroupBy = 'none' | 'students' | 'item';
export type SortKey =
  | 'created_at'
  | 'customer_name'
  | 'seller'
  | 'food_quantity'
  | 'food_flavors'
  | 'drink_quantity'
  | 'price'
  | 'note'
  | 'done';
export type SortDir = 'asc' | 'desc';
export type StudentSortKey =
  'orders' | 'revenue' | 'name' | 'nis' | 'food' | 'drink';
