import { useMemo, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { supabase, must, rpc } from '../supabase.js'
import { useAuth } from '../auth.jsx'
import { useLoad, useLookups, loadItems, fetchAll } from '../lib/data.js'
import { Page, Alert, Table, Badge, Field, ItemPicker, ActionResult, useAction } from '../components/ui.jsx'
import { CardSkeleton } from '../components/Skeleton.jsx'
import Modal from '../components/Modal.jsx'
import { qty, dateTime, pieceFor, PRODUCT_NOT_SET } from '../lib/format.js'

// Read-only progress board. Pieces only move when a station scans them.
export default function Production() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const lookups = useLookups()
  const { can } = useAuth()
  const receiving = can('receiving.manage')
  const [q, setQ] = useState('')
  const [includeClosed, setIncludeClosed] = useState(false)
  const [showReceive, setShowReceive] = useState(false)
  const stage = params.get('stage') ?? ''
  // The table pages through the board (filtered by stage on the server); the tiles use stage totals.
  const board = useLoad(() => fetchAll(() => supabase.rpc('piece_board', { p_include_closed: includeClosed, p_stage: stage || null })), [includeClosed, stage])
  const totals = useLoad(() => must(supabase.rpc('piece_stage_counts')), [])
  const readyForStock = useLoad(async () => (receiving
    ? (await fetchAll(() => supabase.rpc('piece_board', { p_stage: 'READY' }).is('order_line_id', null))).filter((r) => r.status === 'ACTIVE')
    : []), [receiving])

  const stages = (lookups.data?.stages ?? []).filter((s) => includeClosed || !['SHIPPED', 'IN_STOCK'].includes(s.code))
  const counts = useMemo(() => {
    const c = {}
    for (const r of totals.data ?? []) {
      if (!includeClosed && (r.status === 'CANCELED' || ['SHIPPED', 'IN_STOCK'].includes(r.stage))) continue
      c[r.stage] = (c[r.stage] ?? 0) + r.pieces
    }
    return c
  }, [totals.data, includeClosed])

  const totalPipeline = Object.values(counts).reduce((a, b) => a + b, 0)
  const receivedCount = counts.RECEIVED ?? 0
  const qaCount = (counts.FOR_QA ?? 0) + (counts.REJECTED ?? 0)
  const readyCount = counts.READY ?? 0

  const rows = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean)
    return (board.data ?? []).filter((r) =>
      words.every((w) => `${r.serial} ${r.item_name ?? ''} ${pieceFor(r)} ${r.group_label ?? ''}`.toLowerCase().includes(w)))
  }, [board.data, q])
  const reloadAll = () => { board.reload(); totals.reload(); readyForStock.reload() }

  const pick = (code) => setParams(code && code !== stage ? { stage: code } : {})
  const readyPieces = readyForStock.data ?? []

  return (
    <Page
      title="Production"
      subtitle="Every wig unit moves from intake through RSB, wefting, ventilation, curling, and QA via barcode scan."
      actions={receiving && (
        <button className="primary" onClick={() => setShowReceive(true)}>
          Receive to stock{readyPieces.length ? ` (${readyPieces.length})` : ''}
        </button>
      )}
    >
      {/* Unified KPI strip */}
      <div className="kpi-strip">
        <div className="stat">
          Total in pipeline
          <div className="stat-meta">
            <b>{totals.data ? qty(totalPipeline) : '…'}</b>
            <Badge value="IN_PRODUCTION" label="Active" />
          </div>
        </div>
        <div className="stat">
          Received at HQ
          <div className="stat-meta">
            <b>{totals.data ? qty(receivedCount) : '…'}</b>
            <span className="muted small">{totalPipeline ? `${Math.round((receivedCount / totalPipeline) * 100)}%` : '0%'}</span>
          </div>
        </div>
        <div className={`stat ${qaCount ? 'warn' : ''}`}>
          Awaiting QA / Rework
          <div className="stat-meta">
            <b>{totals.data ? qty(qaCount) : '…'}</b>
            <span className="muted small">{qaCount ? 'Needs review' : 'Clear'}</span>
          </div>
        </div>
        <div className="stat">
          Ready to ship
          <div className="stat-meta">
            <b>{totals.data ? qty(readyCount) : '…'}</b>
            <Badge value="READY" label="QA passed" />
          </div>
        </div>
      </div>

      <Alert>{board.error || totals.error || readyForStock.error}</Alert>
      {receiving && (
        <ReceiveToStockModal
          open={showReceive}
          onClose={() => setShowReceive(false)}
          pieces={readyPieces}
          locations={lookups.data?.locations ?? []}
          onDone={() => { reloadAll(); setShowReceive(false) }}
        />
      )}

      {/* Main table card with integrated stage pills & search */}
      <section className="card card-table">
        <div className="table-toolbar">
          <div className="stage-pills" role="tablist" aria-label="Production stage">
            <button type="button" className={`stage-pill ${!stage ? 'active' : ''}`} onClick={() => pick('')}>
              All <span>{totals.data ? qty(totalPipeline) : '…'}</span>
            </button>
            {stages.map((s) => (
              <button
                type="button"
                key={s.code}
                className={`stage-pill ${stage === s.code ? 'active' : ''}`}
                aria-pressed={stage === s.code}
                onClick={() => pick(s.code)}
              >
                {s.label} <span>{totals.data ? qty(counts[s.code] ?? 0) : '…'}</span>
              </button>
            ))}
          </div>
          <div className="actions">
            <input type="search" placeholder="Search serial, product, order…" value={q} onChange={(e) => setQ(e.target.value)} style={{ minWidth: 220 }} />
            <label className="muted small" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}>
              <input type="checkbox" checked={includeClosed} onChange={(e) => setIncludeClosed(e.target.checked)} />
              Include closed
            </label>
          </div>
        </div>

        {board.loading ? (
          <div style={{ padding: 20 }}><CardSkeleton cols={6} /></div>
        ) : (
          <Table
            onRowClick={(r) => navigate(`/pieces/${r.serial}`)}
            columns={[
              { key: 'serial', label: 'Serial', render: (r) => <Link to={`/pieces/${r.serial}`} onClick={(e) => e.stopPropagation()} style={{ fontFamily: 'var(--ss-font-mono)', fontSize: '0.82rem' }}>{r.serial}</Link> },
              { key: 'item_name', label: 'Product', render: (r) => r.item_name ?? <span className="muted">{PRODUCT_NOT_SET}</span> },
              { key: 'stage_label', label: 'Stage', render: (r) => <Badge value={r.stage} label={r.stage_label} /> },
              { key: 'status', label: 'Status', render: (r) => <Badge value={r.status} /> },
              { key: 'client_name', label: 'For', render: (r) => pieceFor(r) },
              { key: 'stage_since', label: 'In stage since', render: (r) => <span className="muted small">{dateTime(r.stage_since)}</span> },
            ]}
            rows={rows}
            empty="No pieces in this stage."
          />
        )}

        <div className="table-footer">
          <span>Showing {qty(rows.length)} piece{rows.length === 1 ? '' : 's'}</span>
          <span>Scroll inside table · Header stays pinned</span>
        </div>
      </section>
    </Page>
  )
}

function ReceiveToStockModal({ open, onClose, pieces, locations, onDone }) {
  const items = useLoad(() => loadItems(), [], { enabled: open })
  const [sel, setSel] = useState([])
  const [item, setItem] = useState(null)
  const [location, setLocation] = useState('HQ')
  const action = useAction()
  const chosen = sel.filter((s) => pieces.some((p) => p.serial === s))
  const toggle = (serial) => setSel(chosen.includes(serial) ? chosen.filter((s) => s !== serial) : [...chosen, serial])
  const submit = async (e) => {
    e.preventDefault()
    const ok = await action.run(() => rpc('receive_to_stock', { p_serials: chosen, p_item_id: item, p_location: location }),
      (n) => `Received ${n} piece${n === 1 ? '' : 's'} to stock.`)
    if (ok) { setSel([]); onDone() }
  }
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Receive to stock (${pieces.length} ready)`}
      footer={<>
        <button type="button" onClick={onClose}>{pieces.length > 0 ? 'Cancel' : 'Close'}</button>
        {pieces.length > 0 && (
          <button type="submit" form="receive-stock-form" className="primary" disabled={action.busy || !item || chosen.length === 0}>
            Receive {chosen.length} to stock
          </button>
        )}
      </>}
    >
      {pieces.length === 0 ? <p className="muted">No ready pieces waiting for stock.</p> : (
        <form id="receive-stock-form" className="form" onSubmit={submit}>
          <Field label="Pieces" wide>
            <div>{pieces.map((p) => (
              <label key={p.serial} style={{ display: 'inline-block', marginRight: 12 }}>
                <input type="checkbox" checked={chosen.includes(p.serial)} onChange={() => toggle(p.serial)} /> {p.serial}
              </label>
            ))}</div>
          </Field>
          <Field label="Product" wide><ItemPicker items={items.data} value={item} onChange={setItem} required /></Field>
          <Field label="Location" wide>
            <select value={location} onChange={(e) => setLocation(e.target.value)}>{locations.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}</select>
          </Field>
          <div className="wide"><ActionResult action={action} /></div>
        </form>
      )}
    </Modal>
  )
}
