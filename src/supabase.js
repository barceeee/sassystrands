import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

if (!url || !key) {
  throw new Error('Missing VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY. Copy .env.example to .env.local.')
}

export const supabase = createClient(url, key)

// Staff sign in with a username; Supabase Auth stores it as an address on a reserved,
// never-deliverable domain. Users created with a real email can sign in with that email.
export const USERNAME_DOMAIN = 'users.sassystrands.invalid'
export const loginEmail = (login) => (login.includes('@') ? login.trim().toLowerCase() : `${login.trim().toLowerCase()}@${USERNAME_DOMAIN}`)

const CONSTRAINT_MESSAGES = {
  lace_sizes_code_check: 'Lace size code must look like 5X5 or 13X6 (digits, X, digits).',
  lace_types_code_check: 'Code may only use letters, numbers, and underscores.',
  locations_code_check: 'Location code may only use letters, numbers, and underscores.',
  styles_code_check: 'Style code may only use letters, numbers, and underscores.',
  items_length_in_check: 'Length must be between 1 and 40 inches.',
  items_unit_price_check: 'Unit price cannot be negative.',
  items_reorder_level_check: 'Reorder level cannot be negative.',
  clients_name_check: 'Client name cannot be blank.',
  order_lines_qty_ordered_check: 'Order quantity must be greater than zero.',
  receipts_qty_check: 'Received quantity must be greater than zero.',
  sale_bundle_items_qty_check: 'Bundle item quantity must be greater than zero.',
  sale_bundles_price_check: 'Bundle price cannot be negative.',
  stock_counts_counted_qty_check: 'Counted quantity cannot be negative.',
  stock_movements_check: 'Quantity cannot be zero (and must be positive except for adjustments).',
  or_numbers_amount_check: 'OR amount cannot be negative.',
  or_numbers_check1: 'A reason is required when voiding an OR number.',
  profiles_username_check: 'Username must be 3–32 characters (lowercase letters, numbers, dot, dash, or underscore).',
  profiles_station_check: 'Station and Team Leader accounts must have a station assigned.',
}

function friendlyDbError(msg) {
  if (!msg) return 'Something went wrong.'
  for (const [name, friendly] of Object.entries(CONSTRAINT_MESSAGES)) {
    if (msg.includes(name)) return friendly
  }
  if (msg.includes('archived_records_unique_active_idx')) {
    return 'This record is already in the Archive.'
  }
  if (msg.includes('duplicate key value violates unique constraint')) {
    return 'A record with that exact value already exists.'
  }
  if (msg.includes('violates foreign key constraint')) {
    return 'This record is linked to other data and cannot be changed that way.'
  }
  return msg
}

// Throws a readable message (database custom messages pass through; raw constraint names are translated).
export async function must(promise) {
  const { data, error } = await promise
  if (error) throw new Error(friendlyDbError(error.message))
  return data
}

export const rpc = (fn, args) => must(supabase.rpc(fn, args))
