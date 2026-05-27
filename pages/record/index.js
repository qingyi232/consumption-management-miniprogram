const app = getApp()
const cloudDb = require('../../utils/cloud')
const util = require('../../utils/util')

Page({
  data: {
    type: 'expense',
    amount: '',
    categories: [],
    selectedCategory: '',
    selectedCategoryName: '',
    selectedIcon: '',
    date: '',
    dateText: '',
    maxDate: '',
    remark: '',
    amountFocus: true,
    saving: false
  },

  onLoad() {
    this.setData({
      categories: app.globalData.categories.expense
    })
  },

  onShow() {
    const today = util.formatDate(new Date())
    this.setData({
      date: today,
      dateText: '今天',
      maxDate: today,
      amountFocus: true
    })
  },

  switchType(e) {
    const type = e.currentTarget.dataset.type
    this.setData({
      type,
      categories: app.globalData.categories[type],
      selectedCategory: '',
      selectedCategoryName: '',
      selectedIcon: ''
    })
  },

  onAmountInput(e) {
    let val = e.detail.value
    if (val.includes('.')) {
      const parts = val.split('.')
      if (parts[1] && parts[1].length > 2) {
        val = parts[0] + '.' + parts[1].substring(0, 2)
      }
    }
    this.setData({ amount: val })
  },

  selectCategory(e) {
    const { id, name, icon } = e.currentTarget.dataset
    this.setData({
      selectedCategory: id,
      selectedCategoryName: name,
      selectedIcon: icon
    })
  },

  onDateChange(e) {
    const date = e.detail.value
    const today = util.formatDate(new Date())
    let dateText = date
    if (date === today) {
      dateText = '今天'
    } else {
      dateText = date.substring(5) + ' ' + util.getChineseWeekday(date)
    }
    this.setData({ date, dateText })
  },

  onRemarkInput(e) {
    this.setData({ remark: e.detail.value })
  },

  async saveRecord() {
    const { type, amount, selectedCategory, selectedCategoryName, selectedIcon, date, remark, saving } = this.data

    if (saving) return
    if (!amount || parseFloat(amount) <= 0) {
      wx.showToast({ title: '请输入金额', icon: 'none' })
      return
    }
    if (!selectedCategory) {
      wx.showToast({ title: '请选择分类', icon: 'none' })
      return
    }

    this.setData({ saving: true })

    const record = {
      type,
      amount: parseFloat(amount),
      categoryId: selectedCategory,
      categoryName: selectedCategoryName,
      icon: selectedIcon,
      date,
      remark
    }

    try {
      await cloudDb.addRecord(record)
      wx.showToast({ title: '记录成功', icon: 'success' })

      setTimeout(() => {
        this.setData({
          amount: '',
          selectedCategory: '',
          selectedCategoryName: '',
          selectedIcon: '',
          remark: '',
          amountFocus: true,
          saving: false
        })
      }, 500)

      this.checkBudgetAfterSave(record)
    } catch (e) {
      console.error('保存记录失败:', e)
      wx.showToast({ title: '保存失败，请重试', icon: 'none' })
      this.setData({ saving: false })
    }
  },

  async checkBudgetAfterSave(record) {
    if (record.type !== 'expense') return
    try {
      const budget = await cloudDb.getBudget()
      if (!budget.enabled || budget.monthly <= 0) return

      const now = new Date()
      const monthRecords = await cloudDb.getMonthRecords(now.getFullYear(), now.getMonth())
      const summary = cloudDb.calcSummary(monthRecords)
      const ratio = summary.totalExpense / budget.monthly

      if (ratio >= 0.9) {
        setTimeout(() => {
          wx.showModal({
            title: '预算警告',
            content: `本月支出已达预算的 ${Math.round(ratio * 100)}%，请注意控制消费~`,
            showCancel: false,
            confirmText: '知道了'
          })
        }, 1500)
      }
    } catch (e) {
      console.error('检查预算失败:', e)
    }
  }
})
