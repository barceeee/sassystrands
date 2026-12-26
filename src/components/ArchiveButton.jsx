import { useState } from 'react'
import { rpc } from '../supabase.js'
import { useAuth } from '../auth.jsx'
import { Field, ActionResult, useAction } from './ui.jsx'
import Modal from './Modal.jsx'

// Reusable "Archive" button + modal for any entity supported by public.archive_record().
export default function ArchiveButton({
  entityType,
  entityId,
  label,
  buttonText = 'Archive',
  className = 'danger small',
  onArchived,
}) {
  const { can } = useAuth()
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const action = useAction()

  if (!can('archive.create')) return null

  const submit = async (e) => {
    e.preventDefault()
    const ok = await action.run(() => rpc('archive_record', {
      p_entity_type: entityType,
      p_entity_id: String(entityId),
      p_label: label,
      p_reason: reason.trim() || null,
    }), `"${label}" moved to archive.`)
    if (ok) {
      setOpen(false)
      setReason('')
      onArchived?.()
    }
  }

  const formId = `archive-${entityType}-${String(entityId).replace(/[^a-zA-Z0-9_-]/g, '')}`

  return (
    <>
      <button type="button" className={className} onClick={() => { action.setError(null); setOpen(true) }}>
        {buttonText}
      </button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title={`Archive ${label}`}
        footer={<>
          <button type="button" onClick={() => setOpen(false)}>Cancel</button>
          <button type="submit" form={formId} className="danger" disabled={action.busy}>
            {action.busy ? 'Archiving…' : 'Confirm archive'}
          </button>
        </>}
      >
        <form id={formId} className="form" onSubmit={submit}>
          <p className="muted small wide" style={{ margin: 0 }}>
            This safely hides/deactivates the record and saves a snapshot in the Superuser Archive where it can be restored later.
          </p>
          <Field label="Reason (optional)" wide>
            <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Discontinued, duplicate, mistake" autoComplete="off" />
          </Field>
          <div className="wide"><ActionResult action={action} /></div>
        </form>
      </Modal>
    </>
  )
}
