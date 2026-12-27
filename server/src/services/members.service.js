import { db } from '../db/index.js'
import { HttpError } from '../middleware/HttpError.js'

function today() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

function daysBetween(from, to) {
  const [fy, fm, fd] = from.split('-').map(Number)
  const [ty, tm, td] = to.split('-').map(Number)
  return Math.round((Date.UTC(ty, tm - 1, td) - Date.UTC(fy, fm - 1, fd)) / 86400000)
}

function addMonths(date, months) {
  const [year, month, day] = date.split('-').map(Number)
  const target = new Date(Date.UTC(year, month - 1 + months, 1))
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate()
  target.setUTCDate(Math.min(day, lastDay))
  return `${target.getUTCFullYear()}-${String(target.getUTCMonth() + 1).padStart(2, '0')}-${String(target.getUTCDate()).padStart(2, '0')}`
}

const summarySelect = `m.id, m.name, m.phone, m.plan_id AS planId, p.name AS planName,
  m.membership_start AS membershipStart, m.membership_end AS membershipEnd, m.archived`

function summary(row, now = today()) {
  const daysRemaining = row.membershipEnd == null ? null : daysBetween(now, row.membershipEnd)
  const archived = Boolean(row.archived)
  return {
    id: row.id, name: row.name, phone: row.phone,
    plan: row.planId == null ? null : { id: row.planId, name: row.planName },
    status: archived ? 'Archived' : daysRemaining !== null && daysRemaining >= 0 ? 'Active' : 'Expired',
    membershipStart: row.membershipStart, membershipEnd: row.membershipEnd,
    daysRemaining, isExpiring: !archived && daysRemaining !== null && daysRemaining >= 0 && daysRemaining <= 7,
    archived,
  }
}

function rowById(id) {
  return db.prepare(`SELECT ${summarySelect} FROM members m LEFT JOIN plans p ON p.id = m.plan_id WHERE m.id = ?`).get(id)
}

export function list({ search = '', status, page = 1, limit = 20 }) {
  const now = today()
  const where = []
  const params = []
  if (status === 'archived') where.push('m.archived = 1')
  else where.push('m.archived = 0')
  if (search) { where.push('(m.name LIKE ? COLLATE NOCASE OR m.phone LIKE ? COLLATE NOCASE)'); params.push(`%${search}%`, `%${search}%`) }
  if (status === 'active') { where.push('m.membership_end >= ?'); params.push(now) }
  if (status === 'expired') { where.push('(m.membership_end IS NULL OR m.membership_end < ?)'); params.push(now) }
  if (status === 'expiring') { where.push('m.membership_end BETWEEN ? AND date(?, \'+7 days\')'); params.push(now, now) }
  const clause = where.join(' AND ')
  const total = db.prepare(`SELECT COUNT(*) AS total FROM members m WHERE ${clause}`).get(...params).total
  const rows = db.prepare(`SELECT ${summarySelect} FROM members m LEFT JOIN plans p ON p.id = m.plan_id WHERE ${clause} ORDER BY m.id LIMIT ? OFFSET ?`).all(...params, limit, (page - 1) * limit)
  return { items: rows.map(row => summary(row, now)), total, page, limit }
}

export function getById(id) {
  const row = rowById(id)
  if (!row) throw new HttpError(404, 'Member not found')
  const detail = db.prepare(`SELECT email, gender, join_date AS joinDate, photo_url AS photoUrl, notes FROM members WHERE id = ?`).get(id)
  const attendance = db.prepare('SELECT id, check_in_at AS checkInAt, local_date AS localDate FROM attendance WHERE member_id = ? ORDER BY local_date DESC, check_in_at DESC LIMIT 30').all(id)
  const payments = db.prepare(`SELECT pay.id, pay.amount, pay.method, pay.paid_at AS paidAt, pay.status, pay.plan_id AS planId, p.name AS planName FROM payments pay JOIN plans p ON p.id = pay.plan_id WHERE pay.member_id = ? ORDER BY pay.paid_at DESC, pay.id DESC LIMIT 10`).all(id)
  return { ...summary(row), ...detail, attendance, payments }
}

function ensureUniquePhone(phone, exceptId) {
  const existing = exceptId == null
    ? db.prepare('SELECT 1 FROM members WHERE phone = ?').get(phone)
    : db.prepare('SELECT 1 FROM members WHERE phone = ? AND id <> ?').get(phone, exceptId)
  if (existing) throw new HttpError(409, 'This phone number is already registered.')
}

function memberValues(input, current = {}) {
  const value = key => Object.hasOwn(input, key) ? input[key] : current[key] ?? null
  let planId = value('planId')
  let membershipStart = value('membershipStart')
  let membershipEnd = value('membershipEnd')
  if (!current.id && planId != null) {
    const plan = db.prepare('SELECT duration_months FROM plans WHERE id = ?').get(planId)
    if (!plan) throw new HttpError(400, 'Plan not found', 'planId')
    membershipStart = today()
    membershipEnd = addMonths(membershipStart, plan.duration_months)
  }
  if (current.id && planId != null && !db.prepare('SELECT 1 FROM plans WHERE id = ?').get(planId)) {
    throw new HttpError(400, 'Plan not found', 'planId')
  }
  if (membershipStart && membershipEnd && membershipEnd < membershipStart) throw new HttpError(400, 'Membership end must be on or after membership start', 'membershipEnd')
  return {
    name: value('name'), phone: value('phone'), email: value('email'), gender: value('gender'),
    joinDate: value('joinDate') ?? today(), photoUrl: value('photoUrl'), notes: value('notes'),
    planId, membershipStart, membershipEnd,
  }
}

export function create(input) {
  const values = memberValues(input)
  ensureUniquePhone(values.phone)
  const result = db.prepare(`INSERT INTO members (name, phone, email, gender, join_date, photo_url, notes, plan_id, membership_start, membership_end, created_at)
    VALUES (@name, @phone, @email, @gender, @joinDate, @photoUrl, @notes, @planId, @membershipStart, @membershipEnd, @createdAt)`)
    .run({ ...values, createdAt: new Date().toISOString() })
  return getById(result.lastInsertRowid)
}

export function update(id, changes) {
  const currentRow = db.prepare('SELECT * FROM members WHERE id = ?').get(id)
  if (!currentRow) throw new HttpError(404, 'Member not found')
  const current = {
    id, name: currentRow.name, phone: currentRow.phone, email: currentRow.email, gender: currentRow.gender,
    joinDate: currentRow.join_date, photoUrl: currentRow.photo_url, notes: currentRow.notes,
    planId: currentRow.plan_id, membershipStart: currentRow.membership_start, membershipEnd: currentRow.membership_end,
  }
  const values = memberValues(changes, current)
  ensureUniquePhone(values.phone, id)
  db.prepare(`UPDATE members SET name=@name, phone=@phone, email=@email, gender=@gender, join_date=@joinDate,
    photo_url=@photoUrl, notes=@notes, plan_id=@planId, membership_start=@membershipStart, membership_end=@membershipEnd WHERE id=@id`).run({ ...values, id })
  return getById(id)
}

export function archive(id) {
  if (!db.prepare('SELECT 1 FROM members WHERE id = ?').get(id)) throw new HttpError(404, 'Member not found')
  db.prepare('UPDATE members SET archived = 1 WHERE id = ?').run(id)
  return getById(id)
}

