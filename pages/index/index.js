const cloudDb = require('../../utils/cloud')
const util = require('../../utils/util')

Page({
  data: {
    nickname: '同学',
    greeting: '',
    today: '',
    period: 'month',
    incomeText: '0.00',
    expenseText: '0.00',
    balanceText: '0.00',
    balance: 0,
    budgetEnabled: false,
    budgetAmount: '0.00',
    budgetRatio: 0,
    recentRecords: [],
    loading: true
  },

  onShow() {
    this.loadData()
  },

  async loadData() {
    this.setData({ loading: true })

    const hour = new Date().getHours()
    let greeting = '晚上好'
    if (hour < 6) greeting = '凌晨好'
    else if (hour < 12) greeting = '上午好'
    else if (hour < 14) greeting = '中午好'
    else if (hour < 18) greeting = '下午好'

    const today = util.formatDate(new Date())
    const weekday = util.getChineseWeekday(new Date())

    try {
      const profile = await cloudDb.getUserProfile()
      this.setData({
        nickname: profile.nickname || '同学',
        greeting,
        today: today + ' ' + weekday
      })
    } catch (e) {
      this.setData({ greeting, today: today + ' ' + weekday })
    }

    await Promise.all([
      this.loadSummary(),
      this.loadRecentRecords(),
      this.loadBudget()
    ])

    this.setData({ loading: false })
  },

  async loadSummary() {
    try {
      const now = new Date()
      let records
      if (this.data.period === 'month') {
        records = await cloudDb.getMonthRecords(now.getFullYear(), now.getMonth())
      } else {
        records = await cloudDb.getWeekRecords()
      }
      const summary = cloudDb.calcSummary(records)
      this.setData({
        incomeText: util.formatAmount(summary.totalIncome),
        expenseText: util.formatAmount(summary.totalExpense),
        balanceText: util.formatAmount(Math.abs(summary.balance)),
        balance: summary.balance
      })
    } catch (e) {
      console.error('加载汇总失败:', e)
    }
  },

  async loadBudget() {
    try {
      const budget = await cloudDb.getBudget()
      if (budget.enabled && budget.monthly > 0) {
        const now = new Date()
        const monthRecords = await cloudDb.getMonthRecords(now.getFullYear(), now.getMonth())
        const summary = cloudDb.calcSummary(monthRecords)
        const ratio = Math.round((summary.totalExpense / budget.monthly) * 100)
        this.setData({
          budgetEnabled: true,
          budgetAmount: util.formatAmount(budget.monthly),
          budgetRatio: ratio
        })
      } else {
        this.setData({ budgetEnabled: false })
      }
    } catch (e) {
      console.error('加载预算失败:', e)
    }
  },

  async loadRecentRecords() {
    try {
      const records = await cloudDb.getRecords(5)
      records.forEach(r => {
        r.amountText = util.formatAmount(r.amount)
      })
      this.setData({ recentRecords: records })
    } catch (e) {
      console.error('加载最近记录失败:', e)
    }
  },

  switchPeriod(e) {
    this.setData({ period: e.currentTarget.dataset.period })
    this.loadSummary()
  },

  goTo(e) {
    wx.navigateTo({ url: e.currentTarget.dataset.url })
  },

  goToDetail() {
    wx.switchTab({ url: '/pages/detail/index' })
  }
})
