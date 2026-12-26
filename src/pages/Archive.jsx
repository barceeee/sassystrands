import { useMemo, useState } from 'react'
import { supabase, rpc } from '../supabase.js'
import { useLoad, useStaff, fetchAll } from '../lib/data.js'
import { Page, Card, Alert, Table, Badge, Field, ActionResult, useAction } from '../components/ui.jsx'
import { CardSkeleton } from '../components/Skeleton.jsx'
import Modal from '../components/Modal.jsx'
import ConfirmModal, { useConfirm } from '../components/ConfirmModal.jsx'
import { RecordDetails } from '../components/RecordDetails.jsx'
import { dateTime, titleCase, today } from '../lib/format.js'

const TYPE_LABELS = {
  item: 'Product',
  order: 'Order',
  sale_bundle: 'Sale bundle',
  or_number: 'OR number',
  import_batch: 'Import batch',
  piece: 'Piece',
  style: 'Texture / style',
  lace_type: 'Lace type',
  lace_size: 'Lace size',
  location: 'Location',
  user: 'User',
}

export default function Archive() {
  const staff = useStaff()
  const records = useLoad(() => fetchAll(() => supabase.from('archived_records').select('*').order('archived_at', { ascending: false })), [])
  const [type, setType] = useState('')
  const [q, setQ] = useState('')
  const [showRestored, setShowRestored] = useState(false)
  const [inspecting, setInspecting] = useState(null)
  const [bulkOpen, setBulkOpen] = useState(false)
  const [bulk, setBulk] = useState({ type: 'order', before: today(), reason: '', preview: null })
  const action = useAction()
  const confirm = useConfirm()

  const runPreview = () => action.run(async () => {
    const count = await rpc('archive_preview_by_date', { p_entity_type: bulk.type, p_before: bulk.before })
    setBulk((b) => ({ ...b, preview: count }))
  })

  const runBulk = async (e) => {
    e.preventDefault()
    const okConfirm = await confirm.ask({
      title: 'Run bulk archive',
      message: `Archive up to ${bulk.preview ?? 0} ${TYPE_LABELS[bulk.type] ?? bulk.type} record(s) dated before ${bulk.before}?`,
      confirmLabel: 'Archive batch',
      danger: true,
    })
    if (!okConfirm) return
    const done = await action.run(async () => {
      const n = await rpc('bulk_archive_by_date', { p_entity_type: bulk.type, p_before: bulk.before, p_reason: bulk.reason || null, p_limit: 100 })
      records.reload()
      return n
    }, (n) => `Archived ${n} record(s).`)
    if (done !== undefined) { setBulkOpen(false); setBulk((b) => ({ ...b, preview: null, reason: '' })) }
  }

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase()
    return (records.data ?? []).filter((r) =>
      (showRestored || !r.restored_at) &&
      (!type || r.entity_type === type) &&
      (!term || `${r.label} ${r.entity_id} ${r.entity_type} ${r.reason ?? ''}`.toLowerCase().includes(term)))
  }, [records.data, type, q, showRestored])

  const restore = async (r) => {
    const okConfirm = await confirm.ask({
      title: 'Restore archived record',
      message: `Restore "${r.label}" (${TYPE_LABELS[r.entity_type] ?? r.entity_type}) back to active use?`,
      confirmLabel: 'Restore',
    })
    if (!okConfirm) return
    action.run(async () => {
      await rpc('restore_archived_record', { p_archive_id: r.id })
      records.reload()
    }, `"${r.label}" restored.`)
  }

  const purge = async (r) => {
    const okConfirm = await confirm.ask({
      title: 'Delete permanently',
      message: `Permanently delete the archive entry for "${r.label}"? This cannot be undone.`,
      confirmLabel: 'Delete permanently',
      danger: true,
    })
    if (!okConfirm) return
    action.run(async () => {
      await rpc('purge_archived_record', { p_archive_id: r.id })
      records.reload()
    }, `"${r.label}" removed from archive.`)
  }

  const activeCount = (records.data ?? []).filter((r) => !r.restored_at).length

  return (
    <Page
      title="Archive"
      subtitle={`${activeCount} archived record${activeCount === 1 ? '' : 's'} · Only Superuser can restore or permanently remove archived entries.`}
      actions={<button className="primary" onClick={() => { setBulk((b) => ({ ...b, preview: null })); setBulkOpen(true) }}>Bulk archive by date</button>}
    >
      <ActionResult action={action} />
      <Alert>{records.error}</Alert>
      <Card>
        <div className="filters">
          <select value={type} onChange={(e) => setType(e.target.value)} aria-label="Record type">
            <option value="">All types</option>
            {Object.entries(TYPE_LABELS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
          <input type="search" placeholder="Search label, ID, or reason…" value={q} onChange={(e) => setQ(e.target.value)} />
          <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <input type="checkbox" checked={showRestored} onChange={(e) => setShowRestored(e.target.checked)} />
            Show restored
          </label>
        </div>

        {records.loading ? <CardSkeleton cols={6} /> : (
          <Table
            columns={[
              { key: 'entity_type', label: 'Type', render: (r) => <Badge value="INFO" label={TYPE_LABELS[r.entity_type] ?? titleCase(r.entity_type)} /> },
              { key: 'label', label: 'Record', render: (r) => <><strong>{r.label}</strong><div className="muted small">ID: {r.entity_id}</div></> },
              { key: 'reason', label: 'Reason', render: (r) => r.reason || <span className="muted">—</span> },
              { key: 'archived_at', label: 'Archived', render: (r) => <>{staff[r.archived_by] ?? '—'}<div className="muted small">{dateTime(r.archived_at)}</div></> },
              { key: 'status', label: 'Status', render: (r) => r.restored_at
                ? <><Badge value="APPROVED" label="Restored" /><div className="muted small">{dateTime(r.restored_at)}</div></>
                : <Badge value="ON_HOLD" label="Archived" /> },
              { key: 'act', label: '', render: (r) => (
                <div className="actions">
                  <button className="small" onClick={() => setInspecting(r)}>Details</button>
                  {!r.restored_at && r.entity_type !== 'import_batch' && r.entity_type !== 'or_number' && (
                    <button className="small primary" disabled={action.busy} onClick={() => restore(r)}>Restore</button>
                  )}
                  <button className="small danger" disabled={action.busy} onClick={() => purge(r)}>Delete</button>
                </div>
              ) },
            ]}
            rows={rows}
            empty="No archived records."
          />
        )}
      </Card>

      <Modal
        open={!!inspecting}
        onClose={() => setInspecting(null)}
        title={inspecting ? `Archived · ${inspecting.label}` : 'Details'}
        footer={<button type="button" onClick={() => setInspecting(null)}>Close</button>}
      >
        {inspecting && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <dl className="dl" style={{ paddingBottom: 12, borderBottom: '1px solid var(--ss-color-line)' }}>
              <dt>Type</dt><dd><Badge value="INFO" label={TYPE_LABELS[inspecting.entity_type] ?? titleCase(inspecting.entity_type)} /></dd>
              <dt>Archived by</dt><dd>{staff[inspecting.archived_by] ?? '—'}</dd>
              <dt>Archived at</dt><dd>{dateTime(inspecting.archived_at)}</dd>
              {inspecting.reason && <><dt>Reason</dt><dd>{inspecting.reason}</dd></>}
            </dl>
            <RecordDetails data={inspecting.data} />
          </div>
        )}
      </Modal>
      <Modal
        open={bulkOpen}
        onClose={() => setBulkOpen(false)}
        title="Bulk archive by cutoff date"
        footer={<>
          <button type="button" onClick={() => setBulkOpen(false)}>Cancel</button>
          <button type="button" onClick={runPreview} disabled={action.busy}>Preview count</button>
          <button type="submit" form="bulk-archive-form" className="danger" disabled={action.busy || !bulk.preview}>
            Archive {bulk.preview ? `(${bulk.preview})` : ''}
          </button>
        </>}
      >
        <form id="bulk-archive-form" className="form" onSubmit={runBulk}>
          <Field label="Record type" wide>
            <select value={bulk.type} onChange={(e) => setBulk({ ...bulk, type: e.target.value, preview: null })}>
              <option value="order">Closed / canceled orders</option>
              <option value="import_batch">Import batches</option>
              <option value="or_number">Voided OR numbers</option>
            </select>
          </Field>
          <Field label="Before date" wide>
            <input type="date" value={bulk.before} onChange={(e) => setBulk({ ...bulk, before: e.target.value, preview: null })} required />
          </Field>
          <Field label="Reason (optional)" wide>
            <input value={bulk.reason} onChange={(e) => setBulk({ ...bulk, reason: e.target.value })} placeholder="e.g. Yearly cleanup" autoComplete="off" />
          </Field>
          {bulk.preview !== null && (
            <div className="wide">
              <Alert kind={bulk.preview ? 'warning' : 'info'}>
                {bulk.preview ? `${bulk.preview} matching record(s) found ready to archive.` : 'No matching records found before this date.'}
              </Alert>
            </div>
          )}
          <div className="wide"><ActionResult action={action} /></div>
        </form>
      </Modal>
      <ConfirmModal {...confirm.props} busy={action.busy} />
    </Page>
  )
}
