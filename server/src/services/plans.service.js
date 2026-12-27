import { db } from '../db/index.js'
import { HttpError } from '../middleware/HttpError.js'

const planColumns = `
  id,
  name,
  duration_months AS durationMonths,
  price,
  active,
  (SELECT COUNT(*) FROM members WHERE members.plan_id = plans.id AND members.archived = 0) AS memberCount
`

function mapPlan(plan) {
  return { ...plan, active: Boolean(plan.active) }
}

export function listPlans() {
  return db.prepare(`SELECT ${planColumns} FROM plans ORDER BY id`).all().map(mapPlan)
}

export function assertPlanExists(id) {
  if (!db.prepare('SELECT 1 FROM plans WHERE id = ?').get(id)) {
    throw new HttpError(404, 'Plan not found')
  }
}

export function createPlan({ name, durationMonths, price, active = true }) {
  const result = db.prepare(
    'INSERT INTO plans (name, duration_months, price, active) VALUES (?, ?, ?, ?)',
  ).run(name.trim(), durationMonths, price, active ? 1 : 0)
  return mapPlan(db.prepare(`SELECT ${planColumns} FROM plans WHERE id = ?`).get(result.lastInsertRowid))
}

export function updatePlan(id, changes) {
  const current = db.prepare('SELECT id, name, duration_months, price, active FROM plans WHERE id = ?').get(id)
  if (!current) throw new HttpError(404, 'Plan not found')

  const next = {
    name: changes.name ?? current.name,
    durationMonths: changes.durationMonths ?? current.duration_months,
    price: changes.price ?? current.price,
    active: changes.active ?? Boolean(current.active),
  }
  db.prepare(
    'UPDATE plans SET name = ?, duration_months = ?, price = ?, active = ? WHERE id = ?',
  ).run(next.name.trim(), next.durationMonths, next.price, next.active ? 1 : 0, id)
  return mapPlan(db.prepare(`SELECT ${planColumns} FROM plans WHERE id = ?`).get(id))
}

export function deletePlan(id) {
  const plan = db.prepare('SELECT id FROM plans WHERE id = ?').get(id)
  if (!plan) throw new HttpError(404, 'Plan not found')

  const inUse = db.prepare(`
    SELECT 1
    FROM members
    WHERE plan_id = ? AND archived = 0
    UNION ALL
    SELECT 1 FROM payments WHERE plan_id = ?
    LIMIT 1
  `).get(id, id)
  if (inUse) throw new HttpError(409, 'Plan is in use. Deactivate it instead.')

  const remove = db.transaction(() => {
    // Archived members do not block deletion; clear their current plan reference
    // so the database foreign key remains valid.
    db.prepare('UPDATE members SET plan_id = NULL WHERE plan_id = ? AND archived = 1').run(id)
    db.prepare('DELETE FROM plans WHERE id = ?').run(id)
  })
  remove()
}
