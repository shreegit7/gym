export const MEMBER_STATUS = Object.freeze({
  ACTIVE: 'active',
  EXPIRING: 'expiring',
  EXPIRED: 'expired',
  ARCHIVED: 'archived',
})

export const MEMBER_STATUS_LABELS = Object.freeze({
  active: 'Active',
  expiring: 'Expiring',
  expired: 'Expired',
  archived: 'Archived',
  none: 'No plan',
})

export const EXPIRING_WINDOW_DAYS = 7

export const PAYMENT_METHODS = Object.freeze(['cash', 'esewa', 'khalti', 'bank'])

export const PAYMENT_METHOD_LABELS = Object.freeze({
  cash: 'Cash',
  esewa: 'eSewa',
  khalti: 'Khalti',
  bank: 'Bank',
})

export const PAYMENT_STATUS = Object.freeze(['paid', 'pending'])

export const GENDERS = Object.freeze(['male', 'female', 'other'])

export const PLAN_NAMES = Object.freeze({
  MONTHLY: 'Monthly',
  QUARTERLY: 'Quarterly',
  YEARLY: 'Yearly',
})

export const PLAN_DURATION_LABELS = Object.freeze({
  1: 'Monthly',
  3: 'Quarterly',
  12: 'Yearly',
})

export const DEFAULT_PAGE_SIZE = 20
export const MAX_PAGE_SIZE = 100
