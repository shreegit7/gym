import { db } from '../db/index.js'
import { HttpError } from '../middleware/HttpError.js'
import { getById } from './members.service.js'

function today() {
  const date = new Date()
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function addMonths(date, months) {
  const [year, month, day] = date.split('-').map(Number)
  const target = new Date(Date.UTC(year, month - 1 + months, 1))
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate()
  target.setUTCDate(Math.min(day, lastDay))
  return `${target.getUTCFullYear()}-${String(target.getUTCMonth() + 1).padStart(2, '0')}-${String(target.getUTCDate()).padStart(2, '0')}`
}

export function renew(memberId, planId) {
  const renewal = db.transaction(() => {
    const member = db.prepare('SELECT id, archived, plan_id, membership_start, membership_end FROM members WHERE id = ?').get(memberId)
    if (!member) throw new HttpError(404, 'Member not found')
    if (member.archived) throw new HttpError(400, 'Archived members cannot be renewed')

    const plan = db.prepare('SELECT id, duration_months, active FROM plans WHERE id = ?').get(planId)
    if (!plan) throw new HttpError(404, 'Plan not found')
    if (!plan.active) {
      throw new HttpError(400, 'Inactive plans cannot be used for renewal')
    }

    const renewalDate = today()
    const base = member.membership_end && member.membership_end > renewalDate
      ? member.membership_end
      : renewalDate
    const membershipEnd = addMonths(base, plan.duration_months)

    db.prepare(`UPDATE members SET plan_id = ?, membership_start = ?, membership_end = ? WHERE id = ?`)
      .run(planId, member.membership_start ?? renewalDate, membershipEnd, memberId)
    return getById(memberId)
  })

  return renewal.immediate()
}
