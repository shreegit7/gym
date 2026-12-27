import bcrypt from 'bcryptjs'
import { Admin, Attendance, Counter, Member, Payment, Plan } from './models/index.js'
import { GENDERS, PAYMENT_METHODS, PLAN_NAMES } from './constants.js'

const MS_PER_DAY = 24 * 60 * 60 * 1000
const MEMBER_NAMES = [
  'Aarav Sharma', 'Sita Thapa', 'Bikash Gurung', 'Priya Karki', 'Rohan Adhikari',
  'Anisha Shrestha', 'Suman Rai', 'Nisha Maharjan', 'Kiran Tamang', 'Pooja Bhattarai',
  'Dipesh Poudel', 'Manisha Joshi', 'Sagar Basnet', 'Ritu Khadka', 'Nabin Magar',
  'Sabina Lama', 'Prakash Bhandari', 'Sneha Pandey', 'Milan Dhakal', 'Asmita Ghimire',
  'Rajesh Chaudhary', 'Bina Subedi', 'Suraj Koirala', 'Kritika Regmi', 'Hari Bahadur',
]
const NOTE_TEXTS = [
  'Prefers morning sessions.', 'Knee injury — avoid heavy squats.', 'Referred by an existing member.',
  'Interested in personal training.', null, null, null, null,
]

function pad(value) { return String(value).padStart(2, '0') }
function todayString() { return toDateString(new Date()) }
function toDateString(date) { return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` }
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
function mulberry32(seed) {
  let state = seed
  return function random() {
    state |= 0
    state = (state + 0x6d2b79f5) | 0
    let value = Math.imul(state ^ (state >>> 15), 1 | state)
    value = (value + Math.imul(value ^ (value >>> 7), 61 | value)) ^ value
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296
  }
}
function shuffle(items, random) {
  const copy = [...items]
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const next = Math.floor(random() * (index + 1))
    ;[copy[index], copy[next]] = [copy[next], copy[index]]
  }
  return copy
}

function buildMembers(today, plans) {
  const statuses = [
    ...Array.from({ length: 15 }, (_, index) => ({ kind: 'active', offset: 8 + index * 12 })),
    { kind: 'expiring', offset: 1 }, { kind: 'expiring', offset: 3 }, { kind: 'expiring', offset: 5 },
    ...Array.from({ length: 6 }, (_, index) => ({ kind: 'expired', offset: -(2 + index * 8) })),
    { kind: 'archived', offset: -90 },
  ]

  return statuses.map((status, index) => {
    const plan = plans[index % plans.length]
    const membershipEnd = addDays(today, status.offset)
    const membershipStart = addMonths(membershipEnd, -plan.duration_months)
    const joinDate = addDays(membershipStart, -(5 + (index % 20)))
    const phonePrefix = ['9841', '9851', '9861', '9801', '9811'][index % 5]
    return {
      id: index + 1,
      name: MEMBER_NAMES[index],
      phone: `${phonePrefix}${String(100001 + index)}`,
      email: index % 3 === 0 ? `${MEMBER_NAMES[index].split(' ')[0].toLowerCase()}${index + 1}@example.com` : null,
      gender: index % 4 === 3 ? null : GENDERS[index % 3],
      join_date: joinDate,
      photo_url: null,
      notes: NOTE_TEXTS[index % NOTE_TEXTS.length],
      plan_id: plan.id,
      membership_start: membershipStart,
      membership_end: membershipEnd,
      archived: status.kind === 'archived',
      created_at: `${joinDate}T09:00:00`,
    }
  })
}

function buildAttendance(today, members) {
  const random = mulberry32(20260101)
  const rows = []
  for (let offset = 59; offset >= 0; offset -= 1) {
    const date = addDays(today, -offset)
    const eligible = members.filter(member => !member.archived && member.membership_start <= date && date <= member.membership_end)
    if (eligible.length === 0) continue
    const requested = 5 + Math.floor(random() * 11)
    const picked = shuffle(eligible, random).slice(0, Math.min(requested, eligible.length))
    picked.forEach(member => {
      const minutes = 330 + Math.floor(random() * 931)
      rows.push({
        id: rows.length + 1,
        member_id: member.id,
        check_in_at: `${date}T${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}:00`,
        local_date: date,
      })
    })
  }
  return rows
}

function buildPayments(today, members, plans) {
  return Array.from({ length: 40 }, (_, index) => {
    const member = members[index % members.length]
    const plan = plans.find(item => item.id === member.plan_id) || plans[0]
    const candidate = addDays(today, -(3 + index * 4))
    return {
      id: index + 1,
      member_id: member.id,
      plan_id: member.plan_id,
      amount: plan.price,
      method: PAYMENT_METHODS[index % PAYMENT_METHODS.length],
      paid_at: daysBetween(member.join_date, candidate) < 0 ? addDays(member.join_date, 1) : candidate,
      status: index % 5 === 0 ? 'pending' : 'paid',
    }
  })
}

async function setCounters() {
  await Counter.bulkWrite([
    ['admin', 1], ['plans', 3], ['members', 25], ['attendance', await Attendance.countDocuments()], ['payments', 40],
  ].map(([name, next_id]) => ({ updateOne: { filter: { name }, update: { $set: { name, next_id } }, upsert: true } })))
}

export async function seedMongo() {
  if (await Admin.exists({})) return false

  const plans = [
    { id: 1, name: PLAN_NAMES.MONTHLY, duration_months: 1, price: 2500, active: true },
    { id: 2, name: PLAN_NAMES.QUARTERLY, duration_months: 3, price: 6500, active: true },
    { id: 3, name: PLAN_NAMES.YEARLY, duration_months: 12, price: 22000, active: true },
  ]
  const members = buildMembers(todayString(), plans)
  await Admin.create({ id: 1, username: 'admin', password_hash: bcrypt.hashSync('admin123', 10), name: 'Front Desk' })
  await Plan.insertMany(plans)
  await Member.insertMany(members)
  await Attendance.insertMany(buildAttendance(todayString(), members))
  await Payment.insertMany(buildPayments(todayString(), members, plans))
  await setCounters()
  return true
}
