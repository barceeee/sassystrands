import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { supabase, must, rpc } from '../supabase.js'
import { useLoad, useStaff, fetchAll } from '../lib/data.js'
import { Page, Card, Alert, ActionResult, useAction } from '../components/ui.jsx'
import { CardSkeleton } from '../components/Skeleton.jsx'
import { PAGE_SKELETONS } from '../components/pageSkeletons.jsx'
import FlagTable from '../components/FlagTable.jsx'
import ConfirmModal from '../components/ConfirmModal.jsx'
import ArchiveButton from '../components/ArchiveButton.jsx'
import { dateTime, qty } from '../lib/format.js'

export default function ImportDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const staff = useStaff()
  const batch = useLoad(() => must(supabase.from('import_batches').select('*').eq('id', id).single()), [id])
  const flags = useLoad(() => fetchAll(() => supabase.from('import_flags').select('*').eq('batch_id', id).order('id')), [id])
  const [confirmDelete, setConfirmDelete] = useState(false)
  const action = useAction()

  const resolve = (flag, note) => action.run(async () => {
    await rpc('resolve_import_flag', { p_flag_id: flag.id, p_note: note || null })
    flags.reload()
  })

  const remove = async () => {
    const ok = await action.run(() => rpc('delete_import_batch', { p_batch_id: Number(id) }))
    if (ok) navigate('/imports')
    else setConfirmDelete(false)
  }

  if (batch.loading) return PAGE_SKELETONS.importDetail
  if (batch.error) return <Alert>{batch.error}</Alert>
  const b = batch.data
  const open = (flags.data ?? []).filter((x) => !x.resolved && x.severity !== 'INFO').length
  return (
    <Page
      title={b.file_name}
      subtitle={`Imported ${dateTime(b.imported_at)} by ${staff[b.imported_by] ?? '—'} · ${open} open error/warning flag(s)`}
      actions={<>
        <Link to="/imports">← Imports</Link>
        <Link className="button" to={`/labels?import=${b.id}`}>Print labels</Link>
        <ArchiveButton entityType="import_batch" entityId={b.id} label={b.file_name} className="danger" onArchived={() => navigate('/imports')} />
        <button className="danger" onClick={() => setConfirmDelete(true)} disabled={action.busy}>Delete import</button>
      </>}
    >
      <ConfirmModal
        open={confirmDelete}
        title="Delete import"
        message={`Delete "${b.file_name}"? Every movement, count, bundle, order and production record it created will be permanently removed.`}
        confirmLabel="Delete import"
        danger
        busy={action.busy}
        onConfirm={remove}
        onClose={() => setConfirmDelete(false)}
      />
      <div className="stats">
        {Object.entries(b.summary ?? {}).filter(([, v]) => typeof v === 'number').map(([k, v]) => (
          <div className="stat" key={k}>{k.replace(/_/g, ' ')}<b>{qty(Math.round(v))}</b></div>
        ))}
      </div>
      <ActionResult action={action} />
      <Card title="Flagged rows">
        {flags.loading ? <CardSkeleton cols={5} /> : <FlagTable flags={flags.data ?? []} onResolve={resolve} busy={action.busy} />}
      </Card>
    </Page>
  )
}
