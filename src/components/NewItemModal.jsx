import { useEffect, useState } from 'react'
import { supabase, must } from '../supabase.js'
import { useLookups, invalidateItemsCache } from '../lib/data.js'
import { Field, ActionResult, useAction } from './ui.jsx'
import Modal from './Modal.jsx'
import ConfirmModal, { useConfirm } from './ConfirmModal.jsx'

const INITIAL = {
  category: 'BUNDLE',
  draw: 'DD',
  style: '',
  lace_type: 'TRANSPARENT',
  lace_size: '5X5',
  length_in: '',
  variant: '',
  unit_price: '',
  reorder_level: '0',
}

// Modal for creating a new product without leaving the Stock page.
export default function NewItemModal({ open, onClose, onCreated }) {
  const lookups = useLookups()
  const action = useAction()
  const confirm = useConfirm()
  const [f, setF] = useState(INITIAL)
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }))
  const L = lookups.data

  useEffect(() => {
    if (!open) return
    setF(INITIAL)
    action.setError(null); action.setDone(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  const submit = async (e) => {
    e.preventDefault()
    const okConfirm = await confirm.ask({
      title: 'Create product',
      message: `Add this new ${f.category === 'BUNDLE' ? 'bundle' : 'closure'} (${f.length_in}" ${f.style || ''}) to the catalog?`,
      confirmLabel: 'Create product',
    })
    if (!okConfirm) return
    const bundle = f.category === 'BUNDLE'
    const row = {
      category: f.category,
      draw: bundle ? f.draw : null,
      style: f.style,
      lace_type: bundle ? null : f.lace_type,
      lace_size: bundle ? null : f.lace_size,
      length_in: Number(f.length_in),
      variant: f.variant.trim().toUpperCase(),
      unit_price: f.unit_price === '' ? null : Number(f.unit_price),
      reorder_level: Number(f.reorder_level || 0),
    }
    const created = await action.run(async () => {
      const data = await must(supabase.from('items').insert(row).select('id').single())
      invalidateItemsCache()
      return data
    })
    if (created?.id) onCreated?.(created)
  }

  return (
    <>
    <Modal
      open={open}
      onClose={onClose}
      title="New product"
      footer={<>
        <button type="button" onClick={onClose}>Cancel</button>
        <button type="submit" form="new-item-modal-form" className="primary" disabled={action.busy || !L}>
          {action.busy ? 'Creating…' : 'Create product'}
        </button>
      </>}
    >
      {!L ? (
        <p className="muted">Loading choices…</p>
      ) : (
        <form id="new-item-modal-form" className="form" onSubmit={submit}>
          <Field label="Category">
            <select value={f.category} onChange={set('category')}>
              <option value="BUNDLE">Wefted bundle</option>
              <option value="CLOSURE">Closure</option>
            </select>
          </Field>
          {f.category === 'BUNDLE' ? (
            <Field label="Draw">
              <select value={f.draw} onChange={set('draw')}>
                <option value="SD">Single drawn (SD)</option>
                <option value="DD">Double drawn (DD)</option>
              </select>
            </Field>
          ) : (
            <>
              <Field label="Lace">
                <select value={f.lace_type} onChange={set('lace_type')}>
                  {L.laceTypes.filter((x) => x.active).map((x) => <option key={x.code} value={x.code}>{x.label}</option>)}
                </select>
              </Field>
              <Field label="Lace size">
                <select value={f.lace_size} onChange={set('lace_size')}>
                  {L.laceSizes.filter((x) => x.active).map((x) => <option key={x.code} value={x.code}>{x.label}</option>)}
                </select>
              </Field>
            </>
          )}
          <Field label="Texture / style">
            <select value={f.style} onChange={set('style')} required>
              <option value="">— choose —</option>
              {L.styles.filter((x) => x.active).map((x) => <option key={x.code} value={x.code}>{x.label}</option>)}
            </select>
          </Field>
          <Field label="Length (inches)">
            <input type="number" min="1" max="40" step="1" value={f.length_in} onChange={set('length_in')} required />
          </Field>
          <Field label="Variant" hint="Optional, e.g. BROWN, BULK, JETBLACK">
            <input value={f.variant} onChange={set('variant')} />
          </Field>
          <Field label="Unit price (₱)">
            <input type="number" min="0" step="0.01" value={f.unit_price} onChange={set('unit_price')} />
          </Field>
          <Field label="Reorder level" hint="Warn when stock is at or below this">
            <input type="number" min="0" step="1" value={f.reorder_level} onChange={set('reorder_level')} />
          </Field>
          <div className="wide"><ActionResult action={action} /></div>
        </form>
      )}
    </Modal>
    <ConfirmModal {...confirm.props} busy={action.busy} />
    </>
  )
}
