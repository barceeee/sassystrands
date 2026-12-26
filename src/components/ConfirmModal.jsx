import { useCallback, useState } from 'react'
import Modal from './Modal.jsx'

// Reusable approval / confirmation modal for sign-out, add, edit, and delete actions.
export default function ConfirmModal({
  open,
  title = 'Please confirm',
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  danger = false,
  busy = false,
  onConfirm,
  onClose,
}) {
  return (
    <Modal
      open={open}
      onClose={busy ? undefined : onClose}
      title={title}
      footer={<>
        <button type="button" onClick={onClose} disabled={busy}>{cancelLabel}</button>
        <button
          type="button"
          className={danger ? 'danger' : 'primary'}
          onClick={onConfirm}
          disabled={busy}
        >
          {busy ? 'Working…' : confirmLabel}
        </button>
      </>}
    >
      <p style={{ margin: 0, lineHeight: 1.55 }}>{message}</p>
    </Modal>
  )
}

// Hook for imperative confirmation flows:
//   const confirm = useConfirm()
//   const ok = await confirm.ask({ title: 'Delete item?', message: '...', danger: true })
//   if (!ok) return
//   ...
//   <ConfirmModal {...confirm.props} />
export function useConfirm() {
  const [req, setReq] = useState(null)

  const ask = useCallback((options) => new Promise((resolve) => {
    setReq({ ...options, resolve })
  }), [])

  const close = useCallback((result) => {
    setReq((cur) => {
      cur?.resolve(result)
      return null
    })
  }, [])

  const props = {
    open: !!req,
    title: req?.title ?? 'Please confirm',
    message: req?.message ?? '',
    confirmLabel: req?.confirmLabel ?? 'Confirm',
    cancelLabel: req?.cancelLabel ?? 'Cancel',
    danger: !!req?.danger,
    onConfirm: () => close(true),
    onClose: () => close(false),
  }

  return { ask, props }
}
