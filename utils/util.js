function formatDate(date) {
  const d = new Date(date)
  const year = d.getFullYear()
  const month = padZero(d.getMonth() + 1)
  const day = padZero(d.getDate())
  return `${year}-${month}-${day}`
}

function formatMonth(date) {
  const d = new Date(date)
  return `${d.getFullYear()}-${padZero(d.getMonth() + 1)}`
}

function padZero(n) {
  return n < 10 ? '0' + n : '' + n
}

function formatAmount(amount) {
  return parseFloat(amount).toFixed(2)
}

function getWeekRange() {
  const now = new Date()
  const day = now.getDay() || 7
  const start = new Date(now)
  start.setDate(now.getDate() - day + 1)
  start.setHours(0, 0, 0, 0)
  const end = new Date(start)
  end.setDate(start.getDate() + 6)
  end.setHours(23, 59, 59, 999)
  return { start, end }
}

function getMonthRange(year, month) {
  const start = new Date(year, month, 1)
  const end = new Date(year, month + 1, 0, 23, 59, 59, 999)
  return { start, end }
}

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 5)
}

function getChineseWeekday(date) {
  const days = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
  return days[new Date(date).getDay()]
}

function isToday(dateStr) {
  return formatDate(new Date()) === formatDate(new Date(dateStr))
}

function isYesterday(dateStr) {
  const yesterday = new Date()
  yesterday.setDate(yesterday.getDate() - 1)
  return formatDate(yesterday) === formatDate(new Date(dateStr))
}

function getRelativeDate(dateStr) {
  if (isToday(dateStr)) return '今天'
  if (isYesterday(dateStr)) return '昨天'
  return formatDate(dateStr).substring(5) + ' ' + getChineseWeekday(dateStr)
}

module.exports = {
  formatDate,
  formatMonth,
  padZero,
  formatAmount,
  getWeekRange,
  getMonthRange,
  generateId,
  getChineseWeekday,
  isToday,
  isYesterday,
  getRelativeDate
}
