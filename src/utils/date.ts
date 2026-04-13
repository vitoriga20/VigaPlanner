import dayjs from 'dayjs'

export function formatDate(date: Date | string, format: string = 'YYYY-MM-DD'): string {
  return dayjs(date).format(format)
}

export function formatDateTime(date: Date | string, format: string = 'YYYY-MM-DD HH:mm:ss'): string {
  return dayjs(date).format(format)
}

export function isToday(date: Date | string): boolean {
  return dayjs(date).isSame(dayjs(), 'day')
}

export function isYesterday(date: Date | string): boolean {
  return dayjs(date).isSame(dayjs().subtract(1, 'day'), 'day')
}

export function isTomorrow(date: Date | string): boolean {
  return dayjs(date).isSame(dayjs().add(1, 'day'), 'day')
}

export function isFuture(date: Date | string): boolean {
  return dayjs(date).isAfter(dayjs(), 'day')
}

export function isPast(date: Date | string): boolean {
  return dayjs(date).isBefore(dayjs(), 'day')
}

export function isSameDay(date1: Date | string, date2: Date | string): boolean {
  return dayjs(date1).isSame(dayjs(date2), 'day')
}

export function getDaysDifference(date1: Date | string, date2: Date | string): number {
  return dayjs(date1).diff(dayjs(date2), 'day')
}

export function addDays(date: Date | string, days: number): Date {
  return dayjs(date).add(days, 'day').toDate()
}

export function startOfDay(date: Date | string): Date {
  return dayjs(date).startOf('day').toDate()
}

export function endOfDay(date: Date | string): Date {
  return dayjs(date).endOf('day').toDate()
}

export function getWeekDays(date: Date | string = new Date()): Date[] {
  const start = dayjs(date).startOf('week')
  return Array.from({ length: 7 }, (_, i) => start.add(i, 'day').toDate())
}

export function getMonthDays(date: Date | string = new Date()): Date[] {
  const start = dayjs(date).startOf('month')
  const daysInMonth = dayjs(date).daysInMonth()
  return Array.from({ length: daysInMonth }, (_, i) => start.add(i, 'day').toDate())
}
