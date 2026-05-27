const util = require('./util')

function getDb() {
  return wx.cloud.database()
}

// ==================== 记录 ====================

async function getRecords(limit = 1000) {
  const db = getDb()
  const res = await db.collection('records')
    .orderBy('createTime', 'desc')
    .limit(limit)
    .get()
  return res.data
}

async function addRecord(record) {
  const db = getDb()
  record.createTime = Date.now()
  const res = await db.collection('records').add({ data: record })
  record._id = res._id
  return record
}

async function deleteRecord(id) {
  const db = getDb()
  await db.collection('records').doc(id).remove()
}

async function getRecordsByDateRange(startDate, endDate) {
  const db = getDb()
  const _ = db.command
  const res = await db.collection('records')
    .where({
      date: _.gte(startDate).and(_.lte(endDate))
    })
    .orderBy('date', 'desc')
    .orderBy('createTime', 'desc')
    .limit(1000)
    .get()
  return res.data
}

async function getMonthRecords(year, month) {
  const range = util.getMonthRange(year, month)
  const startDate = util.formatDate(range.start)
  const endDate = util.formatDate(range.end)
  return getRecordsByDateRange(startDate, endDate)
}

async function getWeekRecords() {
  const range = util.getWeekRange()
  const startDate = util.formatDate(range.start)
  const endDate = util.formatDate(range.end)
  return getRecordsByDateRange(startDate, endDate)
}

function calcSummary(records) {
  let totalIncome = 0
  let totalExpense = 0
  records.forEach(r => {
    if (r.type === 'income') totalIncome += r.amount
    else totalExpense += r.amount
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
        map[r.categoryId] = {
          categoryId: r.categoryId,
          categoryName: r.categoryName,
          icon: r.icon,
          total: 0,
          count: 0
        }
      }
      map[r.categoryId].total += r.amount
      map[r.categoryId].count++
    }
  })
  const list = Object.values(map)
  list.sort((a, b) => b.total - a.total)
  return list
}

// ==================== 预算 ====================

async function getBudget() {
  const db = getDb()
  const res = await db.collection('budget').limit(1).get()
  if (res.data.length > 0) return res.data[0]
  return { monthly: 0, enabled: false }
}

async function setBudget(budget) {
  const db = getDb()
  const existing = await db.collection('budget').limit(1).get()
  if (existing.data.length > 0) {
    await db.collection('budget').doc(existing.data[0]._id).update({
      data: { monthly: budget.monthly, enabled: budget.enabled }
    })
  } else {
    await db.collection('budget').add({ data: budget })
  }
}

// ==================== 储蓄目标 ====================

async function getSavings() {
  const db = getDb()
  const res = await db.collection('savings')
    .orderBy('createTime', 'desc')
    .limit(100)
    .get()
  return res.data
}

async function addSaving(saving) {
  const db = getDb()
  saving.createTime = Date.now()
  saving.current = 0
  saving.logs = []
  const res = await db.collection('savings').add({ data: saving })
  saving._id = res._id
  return saving
}

async function updateSaving(id, amount, note) {
  const db = getDb()
  const _ = db.command
  const doc = await db.collection('savings').doc(id).get()
  const item = doc.data
  const newCurrent = parseFloat((item.current + amount).toFixed(2))

  await db.collection('savings').doc(id).update({
    data: {
      current: newCurrent,
      logs: _.push({
        each: [{ amount, note: note || '', date: util.formatDate(new Date()) }]
      })
    }
  })
  item.current = newCurrent
  return item
}

async function deleteSaving(id) {
  const db = getDb()
  await db.collection('savings').doc(id).remove()
}

// ==================== 用户资料 ====================

async function getUserProfile() {
  const db = getDb()
  const res = await db.collection('userProfile').limit(1).get()
  if (res.data.length > 0) return res.data[0]
  return { nickname: '同学', avatar: '' }
}

async function setUserProfile(profile) {
  const db = getDb()
  const existing = await db.collection('userProfile').limit(1).get()
  const { _id, _openid, ...cleanData } = profile
  if (existing.data.length > 0) {
    await db.collection('userProfile').doc(existing.data[0]._id).update({
      data: cleanData
    })
  } else {
    await db.collection('userProfile').add({ data: cleanData })
  }
}

// ==================== 汇总 ====================

async function getAllTimeSummary() {
  const records = await getRecords()
  return calcSummary(records)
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
