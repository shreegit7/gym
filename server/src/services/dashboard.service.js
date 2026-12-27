import { db } from '../db/index.js'

function localDate(date = new Date()) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function addDays(date, days) {
  const result = new Date(`${date}T00:00:00`)
  result.setDate(result.getDate() + days)
  return localDate(result)
}

export function getDashboard() {
  const today = localDate()
  const firstDay = addDays(today, -13)
  const read = db.transaction(() => {
    const counts = db.prepare(`SELECT
      (SELECT COUNT(*) FROM members WHERE archived = 0) AS totalMembers,
      (SELECT COUNT(*) FROM members WHERE archived = 0 AND membership_end >= ?) AS activeMembers,
      (SELECT COUNT(*) FROM attendance WHERE local_date = ?) AS todayCheckins,
      (SELECT COUNT(*) FROM members WHERE archived = 0 AND membership_end BETWEEN ? AND ?) AS expiringSoon`)
      .get(today, today, today, addDays(today, 7))
    const grouped = db.prepare(`SELECT local_date AS date, COUNT(*) AS count FROM attendance
      WHERE local_date BETWEEN ? AND ? GROUP BY local_date`).all(firstDay, today)
    const byDate = new Map(grouped.map(row => [row.date, row.count]))
    const last14Days = Array.from({ length: 14 }, (_, index) => {
      const date = addDays(firstDay, index)
      return { date, count: byDate.get(date) ?? 0 }
    })
    const expiringMembers = db.prepare(`SELECT id, name, phone, membership_end AS membershipEnd,
      CAST(julianday(membership_end) - julianday(?) AS INTEGER) AS daysRemaining
      FROM members WHERE archived = 0 AND membership_end BETWEEN ? AND ?
      ORDER BY membership_end ASC, id ASC LIMIT 6`).all(today, today, addDays(today, 7))
    const todayAttendance = db.prepare(`SELECT a.id, m.name, a.check_in_at AS checkInAt FROM attendance a
      JOIN members m ON m.id = a.member_id WHERE a.local_date = ?
      ORDER BY a.check_in_at DESC, a.id DESC LIMIT 8`).all(today)
    const latestPayments = db.prepare(`SELECT pay.id, m.name, p.name AS plan, pay.amount, pay.paid_at AS paidAt
      FROM payments pay JOIN members m ON m.id = pay.member_id JOIN plans p ON p.id = pay.plan_id
      ORDER BY pay.paid_at DESC, pay.id DESC LIMIT 3`).all()

    return { ...counts, expiringMembers, last14Days, todayAttendance, latestPayments }
  })
  return read()
}
