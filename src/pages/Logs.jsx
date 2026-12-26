import { useMemo, useState } from 'react'
import { supabase, must } from '../supabase.js'
import { useLoad, useStaff } from '../lib/data.js'
import { Page, Card, Alert, Table, Badge } from '../components/ui.jsx'
import { CardSkeleton } from '../components/Skeleton.jsx'
import Modal from '../components/Modal.jsx'
import { AuditDiffDetails } from '../components/RecordDetails.jsx'
import { dateTime, titleCase } from '../lib/format.js'

const TABLES = [
  'items', 'stock_movements', 'stock_counts', 'orders', 'order_lines',
  'pieces', 'receipts', 'or_numbers', 'profiles', 'import_batches',
  'archived_records', 'item', 'order', 'sale_bundle', 'style', 'lace_type', 'lace_size', 'location', 'user',
]

function actionTone(act) {
  if (act === 'DELETE') return 'REJECTED'
  if (act === 'ARCHIVE') return 'ON_HOLD'
  if (act === 'RESTORE' || act === 'INSERT') return 'IN'
  return 'ADJUST'
}

export default function Logs() {
  const staff = useStaff()
  const [table, setTable] = useState('')
  const [act, setAct] = useState('')
  const [q, setQ] = useState('')
  const [selected, setSelected] = useState(null)

  const log = useLoad(() => {
    let query = supabase.from('audit_log').select('*').order('at', { ascending: false }).limit(500)
    if (table) query = query.eq('table_name', table)
    if (act) query = query.eq('action', act)
    return must(query)
  }, [table, act])

  const describe = (e) => {
    if (e.action === 'ARCHIVE') return `Archived${e.new_data?.reason ? `: ${e.new_data.reason}` : ''}`
    if (e.action === 'RESTORE') return 'Restored from archive'
    if (e.action !== 'UPDATE' || !e.old_data || !e.new_data) return ''
    return Object.keys(e.new_data)
      .filter((k) => !['updated_at', 'updated_by'].includes(k) && JSON.stringify(e.old_data[k]) !== JSON.stringify(e.new_data[k]))
      .map((k) => `${k}: ${e.old_data[k] ?? '∅'} → ${e.new_data[k] ?? '∅'}`).join('; ')
  }

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase()
    return (log.data ?? []).filter((e) =>
      !term || `${e.table_name} ${e.record_id} ${e.action} ${staff[e.actor] ?? ''} ${describe(e)}`.toLowerCase().includes(term))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [log.data, q, staff])

  return (
    <Page
      title="System logs"
      subtitle="Full audit trail of every create, update, delete, archive, and restore event (latest 500)."
    >
      <Card>
        <div className="filters">
          <select value={table} onChange={(e) => setTable(e.target.value)} aria-label="Record type">
            <option value="">All records</option>
            {TABLES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <select value={act} onChange={(e) => setAct(e.target.value)} aria-label="Action">
            <option value="">All actions</option>
            {['INSERT', 'UPDATE', 'DELETE', 'ARCHIVE', 'RESTORE'].map((a) => <option key={a} value={a}>{titleCase(a)}</option>)}
          </select>
          <input type="search" placeholder="Search user, record, change…" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <Alert>{log.error}</Alert>
        {log.loading ? <CardSkeleton cols={5} /> : (
          <Table
            onRowClick={(e) => setSelected(e)}
            columns={[
              { key: 'at', label: 'When', render: (e) => dateTime(e.at) },
              { key: 'actor', label: 'Who', render: (e) => staff[e.actor] ?? (e.actor ? 'Unknown user' : 'System / import') },
              { key: 'action', label: 'Action', render: (e) => <Badge value={actionTone(e.action)} label={titleCase(e.action)} /> },
              { key: 'table_name', label: 'Record', render: (e) => `${e.table_name} #${e.record_id}` },
              { key: 'detail', label: 'Summary', render: (e) => <span className="small muted">{describe(e) || 'Click to inspect'}</span> },
            ]}
            rows={rows}
            empty="No log entries match."
          />
        )}
      </Card>

      <Modal
        open={!!selected}
        onClose={() => setSelected(null)}
        title={selected ? `${titleCase(selected.action)} · ${titleCase(selected.table_name)}` : 'Log details'}
        footer={<button type="button" onClick={() => setSelected(null)}>Close</button>}
      >
        {selected && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <dl className="dl" style={{ paddingBottom: 12, borderBottom: '1px solid var(--ss-color-line)' }}>
              <dt>When</dt><dd>{dateTime(selected.at)}</dd>
              <dt>By</dt><dd>{staff[selected.actor] ?? (selected.actor ? 'Unknown user' : 'System / import')}</dd>
              <dt>Action</dt><dd><Badge value={actionTone(selected.action)} label={titleCase(selected.action)} /></dd>
              <dt>Record</dt><dd>{titleCase(selected.table_name)} #{selected.record_id}</dd>
            </dl>
            <AuditDiffDetails action={selected.action} oldData={selected.old_data} newData={selected.new_data} />
          </div>
        )}
      </Modal>
    </Page>
  )
}
