import { db } from '../db/index.js'

export function listPayments(search = '') {
  const filter = search ? 'WHERE m.name LIKE ? COLLATE NOCASE' : ''
  const params = search ? [`%${search}%`] : []
  const total = db.prepare(`SELECT COUNT(*) AS total FROM payments pay JOIN members m ON m.id=pay.member_id ${filter}`).get(...params).total
  const items = db.prepare(`SELECT pay.id, pay.member_id AS memberId, m.name AS memberName, pay.plan_id AS planId,
    p.name AS planName, pay.amount, pay.method, pay.paid_at AS paidAt, pay.status
    FROM payments pay JOIN members m ON m.id=pay.member_id JOIN plans p ON p.id=pay.plan_id ${filter}
    ORDER BY pay.paid_at DESC, pay.id DESC`).all(...params)
  return { items, total }
}
