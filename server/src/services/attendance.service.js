import { db } from '../db/index.js'
import { HttpError } from '../middleware/HttpError.js'

function localDate(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function localTime(iso) {
  return new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false })
}

export function checkIn(memberId) {
  const now = new Date()
  const date = localDate(now)
  const member = db.prepare(`SELECT id, plan_id, membership_end, archived FROM members WHERE id = ?`).get(memberId)
  if (!member) throw new HttpError(404, 'Member not found')
  if (member.archived) throw new HttpError(400, 'This member is archived.')
  if (member.plan_id == null) throw new HttpError(400, 'No plan assigned.')
  if (member.membership_end == null || member.membership_end < date) throw new HttpError(400, 'Membership expired — renew to check in')

  const existing = db.prepare('SELECT check_in_at FROM attendance WHERE member_id = ? AND local_date = ?').get(memberId, date)
  if (existing) throw new HttpError(409, `Already checked in today at ${localTime(existing.check_in_at)}`)

  const checkInAt = now.toISOString()
  try {
    const result = db.prepare('INSERT INTO attendance (member_id, check_in_at, local_date) VALUES (?, ?, ?)').run(memberId, checkInAt, date)
    return { id: result.lastInsertRowid, memberId, checkInAt, localDate: date }
  } catch (error) {
    if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      const raced = db.prepare('SELECT check_in_at FROM attendance WHERE member_id = ? AND local_date = ?').get(memberId, date)
      throw new HttpError(409, `Already checked in today at ${localTime(raced.check_in_at)}`)
    }
    throw error
  }
}

export function list({ date = localDate(), memberId } = {}) {
  const clauses = ['a.local_date = ?']
  const params = [date]
  if (memberId !== undefined) { clauses.push('a.member_id = ?'); params.push(memberId) }
  const items = db.prepare(`SELECT a.id, a.member_id AS memberId, m.name, p.name AS plan, a.check_in_at AS checkInAt
    FROM attendance a JOIN members m ON m.id = a.member_id LEFT JOIN plans p ON p.id = m.plan_id
    WHERE ${clauses.join(' AND ')} ORDER BY a.check_in_at DESC, a.id DESC`).all(...params)
  return { items, total: items.length }
}
