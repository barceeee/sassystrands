import { useEffect, useState } from 'react'
import { supabase } from '../supabase.js'
import { useAuth } from '../auth.jsx'
import { useLoad, loadLookups } from '../lib/data.js'
import { Page, Card, Alert, Table, Badge, Field, ActionResult, useAction } from '../components/ui.jsx'
import { CardSkeleton } from '../components/Skeleton.jsx'
import Modal from '../components/Modal.jsx'
import ConfirmModal, { useConfirm } from '../components/ConfirmModal.jsx'
import ArchiveButton from '../components/ArchiveButton.jsx'
import { ROLE_LABELS, ROLE_TONES, STATIONS, isStationRole } from '../lib/perms.js'
import { dateTime } from '../lib/format.js'

const ROLE_HELP = {
  OWNER: 'Everything, including users',
  ADMIN: 'Same as Owner',
  INVENTORY: 'Everything except user management; receives hair, links, ships and stocks pieces',
  PRODUCTION: 'Watches production progress (view only)',
  QA: 'Watches production and QA results (view only)',
  STATION: 'Scans pieces in and out at one station',
  LEADER: 'Scans at one station and leads that team',
}

// Reuse cached production_stages from loadLookups() instead of making a separate query.
function useStations() {
  const stages = useLoad(async () => {
    const L = await loadLookups()
    return (L.stages ?? []).filter((x) => STATIONS.includes(x.code))
  }, [])
  return { list: stages.data ?? [], ready: !!stages.data, error: stages.error }
}

function StationSelect({ stations, value, onChange, disabled, label }) {
  return (
    <select value={value ?? ''} disabled={disabled} onChange={(e) => onChange(e.target.value)} aria-label={label} required>
      <option value="" disabled>Choose a station</option>
      {stations.map((x) => <option key={x.code} value={x.code}>{x.label}</option>)}
    </select>
  )
}

// Creating users and changing passwords happens in the admin-users Edge Function (service key stays server-side).
async function adminUsers(body) {
  const { data, error } = await supabase.functions.invoke('admin-users', { body })
  if (error) {
    let msg = error.message
    try { msg = (await error.context.json()).error ?? msg } catch { /* keep generic message */ }
    throw new Error(msg)
  }
  if (data?.error) throw new Error(data.error)
  return data
}

// Cache users list in memory so revisiting /users renders immediately without waiting for cold starts.
let usersCache = null
let usersPromise = null
async function fetchUsersList(force = false) {
  if (usersCache && !force) return usersCache
  if (usersPromise && !force) return usersPromise
  usersPromise = (async () => {
    try {
      const list = (await adminUsers({ action: 'list' })).users
      usersCache = list
      return list
    } finally {
      usersPromise = null
    }
  })()
  return usersPromise
}

export default function Users() {
  const { profile } = useAuth()
  const [list, setList] = useState(usersCache)
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(!usersCache)
  const reloadUsers = async (force = true) => {
    setError(null)
    try {
      const next = await fetchUsersList(force)
      setList(next)
    } catch (e) {
      setError(e.message ?? String(e))
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => {
    let active = true
    fetchUsersList(false)
      .then((next) => { if (active) { setList(next); setLoading(false) } })
      .catch((e) => { if (active) { setError(e.message ?? String(e)); setLoading(false) } })
    const onChange = (e) => {
      const tables = e.detail?.tables ?? []
      if (tables.includes('profiles') || tables.includes('archived_records')) {
        fetchUsersList(true)
          .then((next) => { if (active) setList(next) })
          .catch(() => {})
      }
    }
    window.addEventListener('ss:data-change', onChange)
    return () => { active = false; window.removeEventListener('ss:data-change', onChange) }
  }, [])
  const users = { data: list, error, loading, reload: () => reloadUsers(true) }
  const action = useAction()
  const confirm = useConfirm()
  const [showNew, setShowNew] = useState(false)
  const [editing, setEditing] = useState(null)
  const [resetting, setResetting] = useState(null)
  const stationLoad = useStations()
  const stations = stationLoad.list
  const stationLabel = (code) => stations.find((x) => x.code === code)?.label ?? code ?? '—'

  const toggleActive = async (u) => {
    const next = !u.active
    const okConfirm = await confirm.ask({
      title: next ? `Activate ${u.full_name}` : `Deactivate ${u.full_name}`,
      message: `${next ? 'Activate' : 'Deactivate'} "${u.full_name}"? ${next ? 'They will be able to sign in again.' : 'They will be blocked from signing in without archiving.'}`,
      confirmLabel: next ? 'Activate' : 'Deactivate',
      danger: !next,
    })
    if (!okConfirm) return
    action.run(async () => {
      await adminUsers({ action: 'update', id: u.id, active: next })
      users.reload()
    }, `${u.full_name} ${next ? 'activated' : 'deactivated'}.`)
  }

  return (
    <Page
      title="Users"
      subtitle="Staff sign in with a username. Each role sees only its own modules."
      actions={<button className="primary" onClick={() => setShowNew(true)}>Add user</button>}
    >
      <Alert>{stationLoad.error && `Could not load the station list: ${stationLoad.error}`}</Alert>
      <NewUserModal
        open={showNew}
        onClose={() => setShowNew(false)}
        onSaved={(msg) => { setShowNew(false); action.setDone(msg); users.reload() }}
        stations={stations}
        stationsReady={stationLoad.ready}
      />
      <EditUserModal
        user={editing}
        isSelf={editing?.id === profile.id}
        stations={stations}
        stationsReady={stationLoad.ready}
        onClose={() => setEditing(null)}
        onSaved={(msg) => { setEditing(null); action.setDone(msg); users.reload() }}
      />
      <ResetPasswordModal
        user={resetting}
        onClose={() => setResetting(null)}
        onSaved={(msg) => { setResetting(null); action.setDone(msg) }}
      />
      <ConfirmModal {...confirm.props} busy={action.busy} />
      <Card>
        <ActionResult action={action} />
        <Alert>{users.error}</Alert>
        {users.loading ? <CardSkeleton cols={6} /> : (
          <Table
            columns={[
              { key: 'full_name', label: 'Name', render: (u) => <>{u.full_name}<div className="muted small">{u.username}{u.email ? ` · ${u.email}` : ''}</div></> },
              { key: 'role', label: 'Role', render: (u) => <span className={`role role-${ROLE_TONES[u.role] ?? 'station'}`}>{ROLE_LABELS[u.role] ?? u.role}</span> },
              { key: 'station', label: 'Station', render: (u) => isStationRole(u.role) ? stationLabel(u.station) : <span className="muted">—</span> },
              { key: 'active', label: 'Status', render: (u) => <Badge value={u.active ? 'ACTIVE' : 'CANCELED'} label={u.active ? 'Active' : 'Deactivated'} /> },
              { key: 'last_sign_in_at', label: 'Last sign-in', render: (u) => dateTime(u.last_sign_in_at) },
              { key: 'act', label: '', render: (u) => (
                <div className="actions">
                  <button className="small" onClick={() => setEditing(u)}>Edit</button>
                  {u.id !== profile.id && (
                    <button className="small" disabled={action.busy} onClick={() => toggleActive(u)}>
                      {u.active ? 'Deactivate' : 'Activate'}
                    </button>
                  )}
                  <button className="small" onClick={() => setResetting(u)}>Reset password</button>
                  {u.id !== profile.id && (
                    <ArchiveButton entityType="user" entityId={u.id} label={u.full_name} onArchived={() => users.reload()} />
                  )}
                </div>
              ) },
            ]}
            rows={users.data ?? []}
          />
        )}
      </Card>
    </Page>
  )
}

function NewUserModal({ open, onClose, onSaved, stations, stationsReady }) {
  const [f, setF] = useState({ username: '', full_name: '', role: 'PRODUCTION', station: '', password: '', email: '' })
  const action = useAction()
  const confirm = useConfirm()
  useEffect(() => {
    if (!open) return
    action.setError(null); action.setDone(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])
  const submit = async (e) => {
    e.preventDefault()
    const okConfirm = await confirm.ask({
      title: 'Create user',
      message: `Add "${f.full_name}" (${f.username}) as ${ROLE_LABELS[f.role] ?? f.role}?`,
      confirmLabel: 'Create user',
    })
    if (!okConfirm) return
    const createdName = f.username
    const ok = await action.run(() => adminUsers({ action: 'create', ...f }))
    if (ok) {
      setF({ username: '', full_name: '', role: f.role, station: f.station, password: '', email: '' })
      onSaved(`User ${createdName} created. Give them their username and password.`)
    }
  }
  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title="Add a user"
        footer={<>
          <button type="button" onClick={onClose}>Cancel</button>
          <button type="submit" form="new-user-form" className="primary" disabled={action.busy}>Create user</button>
        </>}
      >
        <form id="new-user-form" className="form" onSubmit={submit} autoComplete="off">
          <Field label="Full name"><input value={f.full_name} onChange={(e) => setF({ ...f, full_name: e.target.value })} required /></Field>
          <Field label="Username" hint="Lowercase letters, numbers, . _ -"><input value={f.username} onChange={(e) => setF({ ...f, username: e.target.value.toLowerCase() })} pattern="[a-z0-9._\-]{3,32}" required /></Field>
          <Field label="Role" hint={ROLE_HELP[f.role]} wide>
            <select value={f.role} disabled={!stationsReady} onChange={(e) => setF({ ...f, role: e.target.value })}>
              {Object.keys(ROLE_LABELS).map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
            </select>
          </Field>
          {isStationRole(f.role) && (
            <Field label="Station" hint="The station this person scans at" wide>
              <StationSelect stations={stations} value={f.station} onChange={(code) => setF({ ...f, station: code })} label="Station" />
            </Field>
          )}
          <Field label="Temporary password" hint="At least 8 characters"><input type="password" autoComplete="new-password" minLength={8} value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} required /></Field>
          <Field label="Email (optional)" hint="Only if they should sign in with an email instead"><input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
          <div className="wide"><ActionResult action={action} /></div>
        </form>
      </Modal>
      <ConfirmModal {...confirm.props} busy={action.busy} />
    </>
  )
}

function EditUserModal({ user, isSelf, stations, stationsReady, onClose, onSaved }) {
  const [f, setF] = useState({ role: 'PRODUCTION', station: '', active: true })
  const action = useAction()
  const confirm = useConfirm()
  useEffect(() => {
    if (!user) return
    setF({ role: user.role, station: user.station ?? stations[0]?.code ?? '', active: user.active })
    action.setError(null); action.setDone(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user])
  const submit = async (e) => {
    e.preventDefault()
    if (!user) return
    const okConfirm = await confirm.ask({
      title: 'Save user changes',
      message: `Save updated role/status for "${user.full_name}"?`,
      confirmLabel: 'Save changes',
    })
    if (!okConfirm) return
    const patch = {
      role: f.role,
      ...(isStationRole(f.role) ? { station: f.station } : {}),
      ...(isSelf ? {} : { active: f.active }),
    }
    const ok = await action.run(() => adminUsers({ action: 'update', id: user.id, ...patch }))
    if (ok) onSaved(`${user.full_name} updated.`)
  }
  return (
    <>
      <Modal
        open={!!user}
        onClose={onClose}
        title={user ? `Edit ${user.full_name}` : 'Edit user'}
        footer={<>
          <button type="button" onClick={onClose}>Cancel</button>
          <button type="submit" form="edit-user-form" className="primary" disabled={action.busy || !stationsReady}>Save</button>
        </>}
      >
        {user && (
          <form id="edit-user-form" className="form" onSubmit={submit}>
            <Field label="Role" hint={ROLE_HELP[f.role]} wide>
              <select value={f.role} disabled={isSelf || !stationsReady} onChange={(e) => setF({ ...f, role: e.target.value, station: f.station || stations[0]?.code || '' })}>
                {Object.keys(ROLE_LABELS).map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
              </select>
            </Field>
            {isStationRole(f.role) && (
              <Field label="Station" wide>
                <StationSelect stations={stations} value={f.station} onChange={(code) => setF({ ...f, station: code })} label="Station" />
              </Field>
            )}
            {!isSelf && (
              <Field label="Status" wide>
                <select value={f.active ? '1' : '0'} onChange={(e) => setF({ ...f, active: e.target.value === '1' })}>
                  <option value="1">Active</option>
                  <option value="0">Deactivated</option>
                </select>
              </Field>
            )}
            <div className="wide"><ActionResult action={action} /></div>
          </form>
        )}
      </Modal>
      <ConfirmModal {...confirm.props} busy={action.busy} />
    </>
  )
}

function ResetPasswordModal({ user, onClose, onSaved }) {
  const [password, setPassword] = useState('')
  const action = useAction()
  useEffect(() => {
    if (!user) return
    setPassword('')
    action.setError(null); action.setDone(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user])
  const submit = async (e) => {
    e.preventDefault()
    if (!user) return
    const ok = await action.run(() => adminUsers({ action: 'reset_password', id: user.id, password }))
    if (ok) onSaved(`Password changed for ${user.full_name}.`)
  }
  return (
    <Modal
      open={!!user}
      onClose={onClose}
      title={user ? `Reset password · ${user.full_name}` : 'Reset password'}
      footer={<>
        <button type="button" onClick={onClose}>Cancel</button>
        <button type="submit" form="reset-pw-form" className="primary" disabled={action.busy}>Set password</button>
      </>}
    >
      {user && (
        <form id="reset-pw-form" className="form" onSubmit={submit}>
          <Field label="New password" hint="At least 8 characters" wide>
            <input type="password" autoComplete="new-password" minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} required />
          </Field>
          <div className="wide"><ActionResult action={action} /></div>
        </form>
      )}
    </Modal>
  )
}
