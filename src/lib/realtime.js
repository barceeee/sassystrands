import { useEffect } from 'react'
import { supabase } from '../supabase.js'
import { invalidateItemsCache, invalidateLookupsCache, invalidateStaffCache } from './data.js'

const SYNC_TABLES = [
  'items', 'stock_movements', 'stock_counts', 'orders', 'order_lines',
  'sale_bundles', 'or_numbers', 'pieces', 'qa_results',
  'styles', 'lace_types', 'lace_sizes', 'locations',
  'profiles', 'archived_records', 'audit_log',
]

const LOOKUP_TABLES = new Set(['styles', 'lace_types', 'lace_sizes', 'locations'])

// Single multiplexed Supabase Realtime channel per tab.
// Invalidates caches and fires a debounced `ss:data-change` event so all active pages refresh silently.
export function useRealtimeSync(enabled = true) {
  useEffect(() => {
    if (!enabled) return
    let timer = null
    const pending = new Set()

    const flush = () => {
      timer = null
      const tables = [...pending]
      pending.clear()
      if (tables.some((t) => LOOKUP_TABLES.has(t))) invalidateLookupsCache()
      if (tables.includes('items')) invalidateItemsCache()
      if (tables.includes('profiles')) invalidateStaffCache()
      window.dispatchEvent(new CustomEvent('ss:data-change', { detail: { tables } }))
    }

    const channel = supabase.channel('ss-live-sync')
    for (const table of SYNC_TABLES) {
      channel.on('postgres_changes', { event: '*', schema: 'public', table }, () => {
        pending.add(table)
        if (!timer) timer = setTimeout(flush, 250)
      })
    }
    channel.subscribe()

    return () => {
      if (timer) clearTimeout(timer)
      supabase.removeChannel(channel)
    }
  }, [enabled])
}
