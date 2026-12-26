import { Badge } from './ui.jsx'
import { dateTime, money, titleCase } from '../lib/format.js'

const MONEY_KEYS = new Set(['unit_price', 'price', 'amount', 'stock_value', 'order_value'])
const DATE_KEYS = new Set(['created_at', 'updated_at', 'archived_at', 'restored_at', 'issued_at', 'voided_at', 'received_at', 'imported_at', 'inspected_at', 'stage_since', 'at'])

const FIELD_LABELS = {
  id: 'ID',
  sku: 'SKU',
  or_no: 'OR no.',
  order_no: 'Order no.',
  qty: 'Quantity',
  qty_ordered: 'Qty ordered',
  unit_price: 'Unit price',
  reorder_level: 'Reorder level',
  lace_type: 'Lace type',
  lace_size: 'Lace size',
  length_in: 'Length (in)',
  full_name: 'Full name',
  file_name: 'File name',
  file_kind: 'File type',
  void_reason: 'Void reason',
  group_label: 'Group',
  sold_on: 'Sold on',
  order_date: 'Order date',
  movement_date: 'Movement date',
  movement_type: 'Movement type',
  signed_qty: 'Qty change',
  source_label: 'Source label',
}

function labelFor(key) {
  return FIELD_LABELS[key] ?? titleCase(key)
}

function formatValue(key, val) {
  if (val === null || val === undefined || val === '') return <span className="muted">—</span>
  if (typeof val === 'boolean') return <Badge value={val ? 'APPROVED' : 'CANCELED'} label={val ? 'Yes' : 'No'} />
  if (MONEY_KEYS.has(key) && !Number.isNaN(Number(val))) return money(val)
  if (DATE_KEYS.has(key) || (typeof val === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(val))) {
    return dateTime(val)
  }
  if (typeof val === 'object') {
    const entries = Object.entries(val)
    if (!entries.length) return <span className="muted">—</span>
    return (
      <div className="small muted">
        {entries.map(([k, v]) => `${labelFor(k)}: ${v ?? '—'}`).join(' · ')}
      </div>
    )
  }
  return String(val)
}

// Human-readable record snapshot view (replaces raw JSON <pre> boxes).
export function RecordDetails({ data }) {
  if (!data || typeof data !== 'object') return <p className="muted" style={{ margin: 0 }}>No details available.</p>
  const entries = Object.entries(data).filter(([, v]) => v !== undefined)
  if (!entries.length) return <p className="muted" style={{ margin: 0 }}>No fields recorded.</p>
  return (
    <dl className="dl" style={{ rowGap: 10 }}>
      {entries.map(([k, v]) => (
        <div key={k} style={{ display: 'contents' }}>
          <dt style={{ fontSize: '0.82rem', fontWeight: 500 }}>{labelFor(k)}</dt>
          <dd style={{ fontSize: '0.88rem', wordBreak: 'break-word' }}>{formatValue(k, v)}</dd>
        </div>
      ))}
    </dl>
  )
}

// Human-readable diff view for audit log events.
export function AuditDiffDetails({ action, oldData, newData }) {
  if (action === 'UPDATE' && oldData && newData) {
    const keys = [...new Set([...Object.keys(oldData), ...Object.keys(newData)])]
      .filter((k) => !['updated_at', 'updated_by'].includes(k) && String(oldData[k] ?? '') !== String(newData[k] ?? ''))
    if (!keys.length) return <p className="muted" style={{ margin: 0 }}>No visible field changes recorded.</p>
    return (
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Field</th>
              <th>Previous</th>
              <th>New</th>
            </tr>
          </thead>
          <tbody>
            {keys.map((k) => (
              <tr key={k}>
                <td><strong>{labelFor(k)}</strong></td>
                <td className="muted">{formatValue(k, oldData[k])}</td>
                <td>{formatValue(k, newData[k])}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  }

  if (action === 'DELETE' && oldData) {
    return (
      <>
        <p className="muted small" style={{ margin: '0 0 12px' }}>Deleted record snapshot:</p>
        <RecordDetails data={oldData} />
      </>
    )
  }

  if (newData) {
    return <RecordDetails data={newData} />
  }

  if (oldData) {
    return <RecordDetails data={oldData} />
  }

  return <p className="muted" style={{ margin: 0 }}>No additional details recorded.</p>
}
