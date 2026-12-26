import { useEffect, useState } from 'react'
import { supabase, must, rpc } from '../supabase.js'
import { useLoad, loadLookups, invalidateLookupsCache } from '../lib/data.js'
import { Page, Card, Alert, Table, Badge, Field, ActionResult, useAction } from '../components/ui.jsx'
import { PAGE_SKELETONS } from '../components/pageSkeletons.jsx'
import Modal from '../components/Modal.jsx'
import ConfirmModal, { useConfirm } from '../components/ConfirmModal.jsx'
import ArchiveButton from '../components/ArchiveButton.jsx'
import './Lookups.css'

// Controlled lists used everywhere instead of free text. Codes are permanent; labels and
// active flags can change via modals. Values are deactivated, never deleted, so history stays readable.
const LISTS = [
  { table: 'styles', title: 'Textures / styles', codeHint: 'e.g. BODY_WAVE', key: 'styles' },
  { table: 'lace_types', title: 'Lace types', codeHint: 'e.g. HD', key: 'laceTypes' },
  { table: 'lace_sizes', title: 'Lace sizes', codeHint: 'e.g. 13X6', key: 'laceSizes' },
  { table: 'locations', title: 'Stock locations / branches', codeHint: 'e.g. ALABANG', key: 'locations' },
]

// Long codes (BLACKENING_NATURAL_WAVY) may wrap after an underscore, never mid-word.
const breakable = (code) => code.split('_').flatMap((part, i) => (i ? [<wbr key={i} />, `_${part}`] : [part]))

export default function Lookups() {
  const data = useLoad(async () => {
    const [lookups, archived] = await Promise.all([
      loadLookups(true),
      rpc('active_archived_keys').catch(() => []),
    ])
    const hidden = new Set((archived ?? []).map((a) => `${a.entity_type}:${a.entity_id}`))
    return {
      styles: (lookups.styles ?? []).filter((r) => !hidden.has(`style:${r.code}`)),
      laceTypes: (lookups.laceTypes ?? []).filter((r) => !hidden.has(`lace_type:${r.code}`)),
      laceSizes: (lookups.laceSizes ?? []).filter((r) => !hidden.has(`lace_size:${r.code}`)),
      locations: (lookups.locations ?? []).filter((r) => !hidden.has(`location:${r.code}`)),
    }
  }, [])
  const reloadAll = () => { invalidateLookupsCache(); data.reload() }
  if (data.loading) return PAGE_SKELETONS.lookups
  return (
    <Page title="Lists & locations" subtitle="The fixed choices staff pick from. Spelling variants in imported sheets are mapped onto these.">
      <Alert>{data.error}</Alert>
      <div className="lookups">
        {/* Shortest lists first, so the small tables sit on top and the long ones below. */}
        {[...LISTS]
          .sort((a, b) => (data.data?.[a.key]?.length ?? 0) - (data.data?.[b.key]?.length ?? 0))
          .map((l) => <LookupList key={l.table} list={l} rows={data.data?.[l.key] ?? []} onSaved={reloadAll} />)}
      </div>
    </Page>
  )
}

const ENTITY_MAP = {
  styles: 'style',
  lace_types: 'lace_type',
  lace_sizes: 'lace_size',
  locations: 'location',
}

function LookupList({ list, rows, onSaved }) {
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState(null)
  const action = useAction()
  const confirm = useConfirm()

  const toggleActive = async (r) => {
    const next = !r.active
    const okConfirm = await confirm.ask({
      title: next ? `Activate ${r.code}` : `Deactivate ${r.code}`,
      message: `${next ? 'Activate' : 'Deactivate'} "${r.label}" (${r.code})? ${next ? 'It will appear in pickers again.' : 'It will be hidden from pickers but not archived.'}`,
      confirmLabel: next ? 'Activate' : 'Deactivate',
      danger: !next,
    })
    if (!okConfirm) return
    action.run(async () => {
      await must(supabase.from(list.table).update({ active: next }).eq('code', r.code))
      onSaved()
    }, `${r.label} ${next ? 'activated' : 'deactivated'}.`)
  }

  return (
    <Card
      title={list.title}
      actions={<>
        <span className="muted small">{rows.length} {rows.length === 1 ? 'value' : 'values'}</span>
        <button className="small primary" onClick={() => setAdding(true)}>Add</button>
      </>}
    >
      <div className="lookup-table">
        <Table
          rowKey="code"
          columns={[
            { key: 'code', label: 'Code', render: (r) => <span className="code">{breakable(r.code)}</span> },
            { key: 'label', label: 'Label' },
            { key: 'active', label: 'Status', render: (r) => <Badge value={r.active ? 'ACTIVE' : 'CANCELED'} label={r.active ? 'Active' : 'Inactive'} /> },
            { key: 'act', label: '', render: (r) => (
              <div className="actions">
                <button className="small" onClick={() => setEditing(r)}>Edit</button>
                <button className="small" disabled={action.busy} onClick={() => toggleActive(r)}>
                  {r.active ? 'Deactivate' : 'Activate'}
                </button>
                <ArchiveButton entityType={ENTITY_MAP[list.table]} entityId={r.code} label={r.label} onArchived={onSaved} />
              </div>
            ) },
          ]}
          rows={rows}
          empty="No values yet."
        />
      </div>
      <AddLookupModal open={adding} onClose={() => setAdding(false)} list={list} onSaved={() => { setAdding(false); action.setDone('Added.'); onSaved() }} />
      <EditLookupModal row={editing} onClose={() => setEditing(null)} list={list} onSaved={() => { setEditing(null); action.setDone('Updated.'); onSaved() }} />
      <ConfirmModal {...confirm.props} busy={action.busy} />
      <ActionResult action={action} />
    </Card>
  )
}

function AddLookupModal({ open, onClose, list, onSaved }) {
  const [f, setF] = useState({ code: '', label: '' })
  const action = useAction()
  const confirm = useConfirm()
  useEffect(() => {
    if (!open) return
    setF({ code: '', label: '' })
    action.setError(null); action.setDone(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])
  const submit = async (e) => {
    e.preventDefault()
    const code = f.code.trim().toUpperCase().replace(/\s+/g, '_')
    const isLaceSize = list.table === 'lace_sizes'
    if (isLaceSize && !/^\d{1,2}X\d{1,2}$/.test(code)) {
      action.setError('Lace size code must look like 5X5 or 13X6 (digits, X, digits).')
      return
    }
    if (!isLaceSize && !/^[A-Z0-9_]+$/.test(code)) {
      action.setError('Code may only contain letters, numbers, and underscores.')
      return
    }
    const entityType = ENTITY_MAP[list.table]
    try {
      const dups = await rpc('check_archived_duplicate', { p_entity_type: entityType, p_entity_id: code, p_label: f.label.trim() })
      if (dups?.length) {
        const proceed = await confirm.ask({
          title: 'Archived duplicate found',
          message: `"${dups[0].label}" (${dups[0].entity_id}) is already in the Archive. Ask the Superuser to restore it instead, or continue adding anyway?`,
          confirmLabel: 'Add anyway',
          danger: true,
        })
        if (!proceed) return
      }
    } catch {
      // Ignore if lookup check fails; DB constraints still protect uniqueness.
    }
    const okConfirm = await confirm.ask({
      title: `Add to ${list.title}`,
      message: `Add "${f.label.trim()}" (${code}) to ${list.title}?`,
      confirmLabel: 'Add value',
    })
    if (!okConfirm) return
    const ok = await action.run(() => must(supabase.from(list.table).insert({ code, label: f.label.trim(), sort_order: 500 })), 'Added.')
    if (ok) onSaved()
  }
  const formId = `add-${list.table}-form`
  return (
    <>
    <Modal
      open={open}
      onClose={onClose}
      title={`Add to ${list.title}`}
      footer={<>
        <button type="button" onClick={onClose}>Cancel</button>
        <button type="submit" form={formId} className="primary" disabled={action.busy}>Add</button>
      </>}
    >
      <form id={formId} className="form" onSubmit={submit}>
        <Field label="New code" hint={list.table === 'lace_sizes' ? 'Format: digits, X, digits (e.g. 13X6)' : `${list.codeHint} (letters, numbers, _)`} wide>
          <input value={f.code} onChange={(e) => setF({ ...f, code: e.target.value })} placeholder={list.table === 'lace_sizes' ? 'e.g. 13X6' : list.codeHint} required />
        </Field>
        <Field label="Label" wide><input value={f.label} onChange={(e) => setF({ ...f, label: e.target.value })} required /></Field>
        <div className="wide"><ActionResult action={action} /></div>
      </form>
    </Modal>
    <ConfirmModal {...confirm.props} busy={action.busy} />
    </>
  )
}

function EditLookupModal({ row, onClose, list, onSaved }) {
  const [label, setLabel] = useState('')
  const [active, setActive] = useState(true)
  const action = useAction()
  const confirm = useConfirm()
  useEffect(() => {
    if (!row) return
    setLabel(row.label)
    setActive(row.active)
    action.setError(null); action.setDone(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [row])
  const submit = async (e) => {
    e.preventDefault()
    if (!row || !label.trim()) return
    const okConfirm = await confirm.ask({
      title: `Save ${row.code}`,
      message: `Update "${row.code}" to "${label.trim()}" (${active ? 'Active' : 'Inactive'})?`,
      confirmLabel: 'Save changes',
    })
    if (!okConfirm) return
    const ok = await action.run(() => must(supabase.from(list.table).update({ label: label.trim(), active }).eq('code', row.code)))
    if (ok) onSaved()
  }
  const formId = `edit-${list.table}-form`
  return (
    <>
    <Modal
      open={!!row}
      onClose={onClose}
      title={row ? `Edit ${row.code}` : 'Edit'}
      footer={<>
        <button type="button" onClick={onClose}>Cancel</button>
        <button type="submit" form={formId} className="primary" disabled={action.busy || !label.trim()}>Save</button>
      </>}
    >
      {row && (
        <form id={formId} className="form" onSubmit={submit}>
          <Field label="Label" wide><input value={label} onChange={(e) => setLabel(e.target.value)} required /></Field>
          <Field label="Status" wide>
            <select value={active ? '1' : '0'} onChange={(e) => setActive(e.target.value === '1')}>
              <option value="1">Active</option>
              <option value="0">Inactive (hidden from pickers)</option>
            </select>
          </Field>
          <div className="wide"><ActionResult action={action} /></div>
        </form>
      )}
    </Modal>
    <ConfirmModal {...confirm.props} busy={action.busy} />
    </>
  )
}
