import bcrypt from 'bcryptjs'
import { GENDERS, PAYMENT_METHODS, PLAN_DURATION_LABELS, PLAN_NAMES } from './constants.js'

const MS_PER_DAY = 24 * 60 * 60 * 1000

function pad(value) {
  return String(value).padStart(2, '0')
}

function toDateString(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

function todayString() {
  return toDateString(new Date())
}

function addDays(dateString, days) {
  const [year, month, day] = dateString.split('-').map(Number)
  return toDateString(new Date(year, month - 1, day + days))
}

function addMonths(dateString, months) {
  const [year, month, day] = dateString.split('-').map(Number)
  const target = new Date(year, month - 1 + months, 1)
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate()
  target.setDate(Math.min(day, lastDay))
  return toDateString(target)
}

function daysBetween(from, to) {
  const [fy, fm, fd] = from.split('-').map(Number)
  const [ty, tm, td] = to.split('-').map(Number)
  return Math.round((new Date(ty, tm - 1, td) - new Date(fy, fm - 1, fd)) / MS_PER_DAY)
}

/** Small deterministic PRNG so every seed run produces the same data. */
function mulberry32(seed) {
  let state = seed
  return function random() {
    state |= 0
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function shuffle(items, random) {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}

const MEMBER_NAMES = [
  'Aarav Sharma',
  'Sita Thapa',
  'Bikash Gurung',
  'Priya Karki',
  'Rohan Adhikari',
  'Anisha Shrestha',
  'Suman Rai',
  'Nisha Maharjan',
  'Kiran Tamang',
  'Pooja Bhattarai',
  'Dipesh Poudel',
  'Manisha Joshi',
  'Sagar Basnet',
  'Ritu Khadka',
  'Nabin Magar',
  'Sabina Lama',
  'Prakash Bhandari',
  'Sneha Pandey',
  'Milan Dhakal',
  'Asmita Ghimire',
  'Rajesh Chaudhary',
  'Bina Subedi',
  'Suraj Koirala',
  'Kritika Regmi',
  'Hari Bahadur',
]

const NOTE_TEXTS = [
  'Prefers morning sessions.',
  'Knee injury — avoid heavy squats.',
  'Referred by an existing member.',
  'Interested in personal training.',
  null,
  null,
  null,
  null,
]

function buildMemberRows(today, planIds) {
  const rows = []
  const statuses = [
    ...Array.from({ length: 15 }, (_, i) => ({ kind: 'active', offset: 8 + i * 12 })),
    { kind: 'expiring', offset: 1 },
    { kind: 'expiring', offset: 3 },
    { kind: 'expiring', offset: 5 },
    ...Array.from({ length: 6 }, (_, i) => ({ kind: 'expired', offset: -(2 + i * 8) })),
    { kind: 'archived', offset: -90 },
  ]

  statuses.forEach((status, index) => {
    const name = MEMBER_NAMES[index]
    const planId = planIds[index % planIds.length]
    const plan = PLAN_DURATION_LABELS[1]
    const durationMonths = planId === planIds[0] ? 1 : planId === planIds[1] ? 3 : 12
    const membershipEnd = addDays(today, status.offset)
    const membershipStart = addMonths(membershipEnd, -durationMonths)
    const joinDate = addDays(membershipStart, -(5 + (index % 20)))
    const phonePrefix = ['9841', '9851', '9861', '9801', '9811'][index % 5]

    rows.push({
      name,
      phone: `${phonePrefix}${String(100001 + index)}`,
      email: index % 3 === 0 ? `${name.split(' ')[0].toLowerCase()}${index + 1}@example.com` : null,
      gender: index % 4 === 3 ? null : GENDERS[index % 3],
      joinDate,
      photoUrl: null,
      notes: NOTE_TEXTS[index % NOTE_TEXTS.length],
      planId,
      membershipStart,
      membershipEnd,
      archived: status.kind === 'archived' ? 1 : 0,
      createdAt: `${joinDate}T09:00:00`,
      durationMonths,
    })
  })

  return rows
}

/**
 * Seeds admin, plans, members, attendance and payments.
 * Returns true when rows were inserted, false when the database was already seeded.
 */
export function seedDatabase(db) {
  const existing = db.prepare('SELECT COUNT(*) AS count FROM admin').get()
  if (existing.count > 0) return false

  const today = todayString()
  const random = mulberry32(20260101)

  const insertAdmin = db.prepare(
    'INSERT INTO admin (username, password_hash, name) VALUES (?, ?, ?)',
  )
  insertAdmin.run('admin', bcrypt.hashSync('admin123', 10), 'Front Desk')

  const planSeed = [
    { name: PLAN_NAMES.MONTHLY, durationMonths: 1, price: 2500 },
    { name: PLAN_NAMES.QUARTERLY, durationMonths: 3, price: 6500 },
    { name: PLAN_NAMES.YEARLY, durationMonths: 12, price: 22000 },
  ]
  const insertPlan = db.prepare(
    'INSERT INTO plans (name, duration_months, price, active) VALUES (?, ?, ?, 1)',
  )
  const planIds = planSeed.map(
    (plan) => Number(insertPlan.run(plan.name, plan.durationMonths, plan.price).lastInsertRowid),
  )

  const members = buildMemberRows(today, planIds)
  const insertMember = db.prepare(`
    INSERT INTO members (
      name, phone, email, gender, join_date, photo_url, notes,
      plan_id, membership_start, membership_end, archived, created_at
    ) VALUES (
      @name, @phone, @email, @gender, @joinDate, @photoUrl, @notes,
      @planId, @membershipStart, @membershipEnd, @archived, @createdAt
    )
  `)
  const memberRows = members.map((member) => ({
    ...member,
    id: Number(insertMember.run(member).lastInsertRowid),
  }))

  const insertAttendance = db.prepare(
    'INSERT INTO attendance (member_id, check_in_at, local_date) VALUES (?, ?, ?)',
  )
  const seedAttendance = db.transaction(() => {
    for (let offset = 59; offset >= 0; offset -= 1) {
      const date = addDays(today, -offset)
      const eligible = memberRows.filter(
        (member) =>
          member.archived === 0 &&
          member.membershipStart <= date &&
          date <= member.membershipEnd,
      )
      if (eligible.length === 0) continue

      const requested = 5 + Math.floor(random() * 11)
      const count = Math.min(requested, eligible.length)
      const picked = shuffle(eligible, random).slice(0, count)

      picked.forEach((member) => {
        const minutes = 330 + Math.floor(random() * 931)
        const hour = Math.floor(minutes / 60)
        const minute = minutes % 60
        insertAttendance.run(
          member.id,
          `${date}T${pad(hour)}:${pad(minute)}:00`,
          date,
        )
      })
    }
  })
  seedAttendance()

  const insertPayment = db.prepare(`
    INSERT INTO payments (member_id, plan_id, amount, method, paid_at, status)
    VALUES (?, ?, ?, ?, ?, ?)
  `)
  const seedPayments = db.transaction(() => {
    for (let index = 0; index < 40; index += 1) {
      const member = memberRows[index % memberRows.length]
      const planIndex = planIds.indexOf(member.planId)
      const plan = planSeed[planIndex >= 0 ? planIndex : 0]
      const candidate = addDays(today, -(3 + index * 4))
      const paidAt = daysBetween(member.joinDate, candidate) < 0 ? addDays(member.joinDate, 1) : candidate
      insertPayment.run(
        member.id,
        member.planId,
        plan.price,
        PAYMENT_METHODS[index % PAYMENT_METHODS.length],
        paidAt,
        index % 5 === 0 ? 'pending' : 'paid',
      )
    }
  })
  seedPayments()

  return true
}

