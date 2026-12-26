import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase, must } from '../supabase.js'

// Small data-loading hook: const { data, error, loading, reload } = useLoad(() => query, [deps])
// Supports skipping a query by passing { enabled: false } as the 3rd arg (e.g. closed modals).
export function useLoad(fn, deps = [], options = {}) {
  const enabled = options.enabled ?? true
  const [state, setState] = useState({ data: null, error: null, loading: enabled })
  const seq = useRef(0)
  const mounted = useRef(true)

  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])

  const run = useCallback(async (silent = false) => {
    if (!enabled) return
    const id = ++seq.current
    if (!silent) setState((s) => ({ ...s, loading: true, error: null }))
    try {
      const data = await fn()
      if (mounted.current && id === seq.current) setState({ data, error: null, loading: false })
    } catch (e) {
      if (mounted.current && id === seq.current) setState((s) => ({ data: silent ? s.data : null, error: e.message ?? String(e), loading: false }))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, enabled])

  useEffect(() => {
    if (enabled) run(false)
    else setState((s) => (s.loading ? { ...s, loading: false } : s))
  }, [run, enabled])

  // Auto-refresh silently whenever Supabase Realtime reports a change from any user.
  useEffect(() => {
    if (!enabled) return
    const onChange = () => run(true)
    window.addEventListener('ss:data-change', onChange)
    return () => window.removeEventListener('ss:data-change', onChange)
  }, [run, enabled])

  return { ...state, reload: () => run(false) }
}

// PostgREST returns at most 1000 rows per request; page through larger tables.
export async function fetchAll(build, pageSize = 1000) {
  const out = []
  for (let from = 0; ; from += pageSize) {
    const rows = await must(build().range(from, from + pageSize - 1))
    out.push(...rows)
    if (rows.length < pageSize) return out
  }
}

// Lookups change rarely; cache them for the session and deduplicate concurrent requests.
let lookupCache = null
let lookupPromise = null
export async function loadLookups(force = false) {
  if (lookupCache && !force) return lookupCache
  if (lookupPromise && !force) return lookupPromise
  lookupPromise = (async () => {
    try {
      const [styles, laceTypes, laceSizes, locations, stages] = await Promise.all([
        must(supabase.from('styles').select('*').order('sort_order')),
        must(supabase.from('lace_types').select('*').order('sort_order')),
        must(supabase.from('lace_sizes').select('*').order('sort_order')),
        must(supabase.from('locations').select('*').order('sort_order')),
        must(supabase.from('production_stages').select('*').order('sort_order')),
      ])
      lookupCache = { styles, laceTypes, laceSizes, locations, stages, stageLabel: Object.fromEntries(stages.map((s) => [s.code, s.label])) }
      return lookupCache
    } finally {
      lookupPromise = null
    }
  })()
  return lookupPromise
}
export const invalidateLookupsCache = () => { lookupCache = null }
export const useLookups = () => useLoad(() => loadLookups(), [])

// Staff directory changes rarely; cache and deduplicate concurrent requests.
let staffCache = null
let staffPromise = null
export async function loadStaff(force = false) {
  if (staffCache && !force) return staffCache
  if (staffPromise && !force) return staffPromise
  staffPromise = (async () => {
    try {
      const rows = await must(supabase.rpc('staff_directory'))
      staffCache = Object.fromEntries(rows.map((r) => [r.id, r.full_name]))
      return staffCache
    } finally {
      staffPromise = null
    }
  })()
  return staffPromise
}
export const invalidateStaffCache = () => { staffCache = null }
export const useStaff = () => useLoad(() => loadStaff(), []).data ?? {}

// Product catalog cache + in-flight deduplication so navigating across pages doesn't re-fetch v_items every time.
let itemsCache = null
let itemsPromise = null
export async function loadItems(force = false) {
  if (itemsCache && !force) return itemsCache
  if (itemsPromise && !force) return itemsPromise
  itemsPromise = (async () => {
    try {
      const rows = await fetchAll(() => supabase.from('v_items')
        .select('id, sku, name, category, draw, style, lace_type, lace_size, length_in, variant, unit_price, active')
        .order('category').order('style').order('length_in').order('id'))
      itemsCache = rows
      return rows
    } finally {
      itemsPromise = null
    }
  })()
  return itemsPromise
}
export const invalidateItemsCache = () => { itemsCache = null }
