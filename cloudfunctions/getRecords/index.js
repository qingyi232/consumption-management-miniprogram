const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command
const $ = db.command.aggregate

exports.main = async (event) => {
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID
  const { action, data } = event

  switch (action) {
    case 'getAll': {
      const { skip = 0, limit = 100 } = data || {}
      const countRes = await db.collection('records')
        .where({ _openid: openid })
        .count()
      const listRes = await db.collection('records')
        .where({ _openid: openid })
        .orderBy('createTime', 'desc')
        .skip(skip)
        .limit(limit)
        .get()
      return { total: countRes.total, list: listRes.data }
    }

    case 'getByMonth': {
      const { startDate, endDate } = data
      const res = await db.collection('records')
        .where({
          _openid: openid,
          date: _.gte(startDate).and(_.lte(endDate))
        })
        .orderBy('date', 'desc')
        .orderBy('createTime', 'desc')
        .limit(1000)
        .get()
      return { list: res.data }
    }

    case 'getSummary': {
      const { startDate, endDate } = data
      const res = await db.collection('records')
        .where({
          _openid: openid,
          date: _.gte(startDate).and(_.lte(endDate))
        })
        .limit(1000)
        .get()

      let totalIncome = 0, totalExpense = 0
      res.data.forEach(r => {
        if (r.type === 'income') totalIncome += r.amount
        else totalExpense += r.amount
      })

      return {
        totalIncome: parseFloat(totalIncome.toFixed(2)),
        totalExpense: parseFloat(totalExpense.toFixed(2)),
        balance: parseFloat((totalIncome - totalExpense).toFixed(2)),
        records: res.data
      }
    }

    default:
      return { error: 'unknown action' }
  }
}
