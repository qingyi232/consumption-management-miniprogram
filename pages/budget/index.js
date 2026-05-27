const cloudDb = require('../../utils/cloud')
const util = require('../../utils/util')

Page({
  data: {
    enabled: false,
    budgetAmount: '',
    budgetAmountText: '0.00',
    monthExpense: '0.00',
    remaining: 0,
    remainingText: '0.00',
    overBudgetText: '0.00',
    usagePercent: 0,
    daysLeft: 0,
    dailyBudget: '0.00',
    loading: true
  },

  onLoad() {
    this.loadBudget()
  },

  async loadBudget() {
    this.setData({ loading: true })
    try {
      const budget = await cloudDb.getBudget()
      this.setData({
        enabled: budget.enabled,
        budgetAmount: budget.monthly > 0 ? String(budget.monthly) : '',
        loading: false
      })
      if (budget.enabled && budget.monthly > 0) {
        await this.calcUsage()
      }
    } catch (e) {
      console.error('加载预算失败:', e)
      this.setData({ loading: false })
    }
  },

  async toggleBudget(e) {
    this.setData({ enabled: e.detail.value })
    if (!e.detail.value) {
      try {
        await cloudDb.setBudget({ monthly: 0, enabled: false })
      } catch (err) {
        console.error('关闭预算失败:', err)
      }
    }
  },

  onBudgetInput(e) {
    this.setData({ budgetAmount: e.detail.value })
    if (parseFloat(e.detail.value) > 0) {
      this.calcUsage()
    }
  },

  setQuickAmount(e) {
    const amount = e.currentTarget.dataset.amount
    this.setData({ budgetAmount: String(amount) })
    this.calcUsage()
  },

  async calcUsage() {
    const budgetVal = parseFloat(this.data.budgetAmount)
    if (!budgetVal || budgetVal <= 0) return

    try {
      const now = new Date()
      const monthRecords = await cloudDb.getMonthRecords(now.getFullYear(), now.getMonth())
      const summary = cloudDb.calcSummary(monthRecords)

      const remaining = budgetVal - summary.totalExpense
      const usagePercent = Math.round((summary.totalExpense / budgetVal) * 100)

      const lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
      const daysLeft = lastDay - now.getDate() + 1
      const dailyBudget = remaining > 0 ? (remaining / daysLeft).toFixed(2) : '0.00'

      this.setData({
        budgetAmountText: util.formatAmount(budgetVal),
        monthExpense: util.formatAmount(summary.totalExpense),
        remaining,
        remainingText: util.formatAmount(Math.abs(remaining)),
        overBudgetText: util.formatAmount(Math.abs(remaining)),
        usagePercent,
        daysLeft,
        dailyBudget
      })
    } catch (e) {
      console.error('计算预算使用情况失败:', e)
    }
  },

  async saveBudget() {
    const amount = parseFloat(this.data.budgetAmount)
    if (!amount || amount <= 0) {
      wx.showToast({ title: '请输入有效金额', icon: 'none' })
      return
    }

    try {
      await cloudDb.setBudget({ monthly: amount, enabled: true })
      wx.showToast({ title: '保存成功', icon: 'success' })
      setTimeout(() => {
        wx.navigateBack()
      }, 800)
    } catch (e) {
      console.error('保存预算失败:', e)
      wx.showToast({ title: '保存失败，请重试', icon: 'none' })
    }
  }
})
