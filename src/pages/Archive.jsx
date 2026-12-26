import { useMemo, useState } from 'react'
import { supabase, rpc } from '../supabase.js'
import { useLoad, useStaff, fetchAll } from '../lib/data.js'
import { Page, Card, Alert, Table, Badge, ActionResult, useAction } from '../components/ui.jsx'
import { CardSkeleton } from '../components/Skeleton.jsx'
import Modal from '../components/Modal.jsx'
import ConfirmModal, { useConfirm } from '../components/ConfirmModal.jsx'
import { dateTime, titleCase } from '../lib/format.js'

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
  const action = useAction()
  const confirm = useConfirm()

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
        title={inspecting ? `Snapshot · ${inspecting.label}` : 'Snapshot'}
        footer={<button type="button" onClick={() => setInspecting(null)}>Close</button>}
      >
        {inspecting && (
          <pre style={{ margin: 0, fontSize: '0.78rem', overflow: 'auto', maxHeight: '55vh', padding: 12, borderRadius: 8, background: 'var(--ss-glass-subtle-fallback)', border: '1px solid var(--ss-color-line)' }}>
            {JSON.stringify(inspecting.data, null, 2)}
          </pre>
        )}
      </Modal>
      <ConfirmModal {...confirm.props} busy={action.busy} />
    </Page>
  )
}
