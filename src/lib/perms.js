// Mirrors public.has_perm() in the database. The database is the real gate; this only
// decides which navigation and buttons to show.
const MANAGERS = ['OWNER', 'ADMIN', 'INVENTORY']

export function isStationRole(role) {
  return role === 'STATION' || role === 'LEADER'
}

export function can(role, perm) {
  if (!role) return false
  switch (perm) {
    case 'users.manage': return role === 'SUPERUSER'
    case 'archive.manage': return role === 'SUPERUSER'
    case 'logs.view': return role === 'SUPERUSER'
    case 'archive.create': return role === 'SUPERUSER' || MANAGERS.includes(role)
    case 'production.view': return role !== 'SUPERUSER'
    case 'station.scan': return isStationRole(role)
    case 'station.lead': return role === 'LEADER'
    case 'receiving.manage': return MANAGERS.includes(role)
    // Retired: kept so old callers fail closed (mirrors has_perm).
    case 'production.manage':
    case 'qa.manage': return false
    case 'qa.view': return [...MANAGERS, 'QA'].includes(role)
    default: return MANAGERS.includes(role)
  }
}

export const ROLE_LABELS = {
  SUPERUSER: 'Superuser',
  OWNER: 'Owner',
  ADMIN: 'Admin',
  INVENTORY: 'Inventory',
  PRODUCTION: 'Production',
  QA: 'QA',
  STATION: 'Station',
  LEADER: 'Team leader',
}

// Distinct, tasteful color tones for each role badge.
export const ROLE_TONES = {
  SUPERUSER: 'superuser',
  OWNER: 'owner',
  ADMIN: 'admin',
  INVENTORY: 'inventory',
  PRODUCTION: 'production',
  QA: 'qa',
  STATION: 'station',
  LEADER: 'leader',
}

// Stations where pieces are scanned (RECEIVED is intake, not a station). Mirrors profiles_station_codes.
export const STATIONS = ['RSB', 'WEFTING', 'VENT_MARINDUQUE', 'VENT_HQ_PCR', 'VENT_HQ_FIXING', 'CURLING', 'FOR_QA']
