const util = require('./util')

function getRecords() {
  return wx.getStorageSync('records') || []
}

function addRecord(record) {
  const records = getRecords()
  record.id = util.generateId()
  record.createTime = Date.now()
  records.unshift(record)
  wx.setStorageSync('records', records)
  return record
}

function deleteRecord(id) {
  let records = getRecords()
  records = records.filter(r => r.id !== id)
  wx.setStorageSync('records', records)
}

function getRecordsByDateRange(startDate, endDate) {
  const records = getRecords()
  const start = new Date(startDate).getTime()
  const end = new Date(endDate).getTime()
  return records.filter(r => {
    const t = new Date(r.date).getTime()
    return t >= start && t <= end
  })
}

function getMonthRecords(year, month) {
  const range = util.getMonthRange(year, month)
  return getRecordsByDateRange(range.start, range.end)
}

function getWeekRecords() {
  const range = util.getWeekRange()
  return getRecordsByDateRange(range.start, range.end)
}

function calcSummary(records) {
  let totalIncome = 0
  let totalExpense = 0
  records.forEach(r => {
    if (r.type === 'income') {
      totalIncome += r.amount
    } else {
      totalExpense += r.amount
    }
  })
  return {
    totalIncome: parseFloat(totalIncome.toFixed(2)),
    totalExpense: parseFloat(totalExpense.toFixed(2)),
    balance: parseFloat((totalIncome - totalExpense).toFixed(2))
  }
}

function getCategorySummary(records, type) {
  const map = {}
  records.forEach(r => {
    if (r.type === type) {
      if (!map[r.categoryId]) {
        map[r.categoryId] = { categoryId: r.categoryId, categoryName: r.categoryName, icon: r.icon, total: 0, count: 0 }
      }
      map[r.categoryId].total += r.amount
      map[r.categoryId].count++
    }
  })
  const list = Object.values(map)
  list.sort((a, b) => b.total - a.total)
  return list
}

function getBudget() {
  return wx.getStorageSync('budget') || { monthly: 0, enabled: false }
}

function setBudget(budget) {
  wx.setStorageSync('budget', budget)
}

function getSavings() {
  return wx.getStorageSync('savings') || []
}

function addSaving(saving) {
  const list = getSavings()
  saving.id = util.generateId()
  saving.createTime = Date.now()
  saving.current = 0
  saving.logs = []
  list.unshift(saving)
  wx.setStorageSync('savings', list)
  return saving
}

function updateSaving(id, amount, note) {
  const list = getSavings()
  const item = list.find(s => s.id === id)
  if (item) {
    item.current = parseFloat((item.current + amount).toFixed(2))
    item.logs.push({
      amount,
      note: note || '',
      date: util.formatDate(new Date())
    })
    wx.setStorageSync('savings', list)
  }
  return item
}

function deleteSaving(id) {
  let list = getSavings()
  list = list.filter(s => s.id !== id)
  wx.setStorageSync('savings', list)
}

function getUserProfile() {
  return wx.getStorageSync('userProfile') || { nickname: '同学', avatar: '' }
}

function setUserProfile(profile) {
  wx.setStorageSync('userProfile', profile)
}

function getAllTimeSummary() {
  return calcSummary(getRecords())
}

module.exports = {
  getRecords,
  addRecord,
  deleteRecord,
  getRecordsByDateRange,
  getMonthRecords,
  getWeekRecords,
  calcSummary,
  getCategorySummary,
  getBudget,
  setBudget,
  getSavings,
  addSaving,
  updateSaving,
  deleteSaving,
  getUserProfile,
  setUserProfile,
  getAllTimeSummary
}
