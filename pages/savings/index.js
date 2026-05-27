const cloudDb = require('../../utils/cloud')
const util = require('../../utils/util')

Page({
  data: {
    savings: [],
    showForm: false,
    formName: '',
    formTarget: '',
    loading: true
  },

  onShow() {
    this.loadSavings()
  },

  async loadSavings() {
    this.setData({ loading: true })
    try {
      const list = await cloudDb.getSavings()
      list.forEach(item => {
        item.currentText = util.formatAmount(item.current)
        item.targetText = util.formatAmount(item.target)
        item.percent = item.target > 0 ? Math.round((item.current / item.target) * 100) : 0
        item.completed = item.current >= item.target
        if (item.logs) {
          item.logs = item.logs.slice(-3).reverse()
          item.logs.forEach(log => {
            log.amountText = util.formatAmount(log.amount)
          })
        }
      })
      this.setData({ savings: list, loading: false })
    } catch (e) {
      console.error('加载储蓄目标失败:', e)
      this.setData({ loading: false })
    }
  },

  showAddForm() {
    this.setData({ showForm: true, formName: '', formTarget: '' })
  },

  hideForm() {
    this.setData({ showForm: false })
  },

  onFormNameInput(e) {
    this.setData({ formName: e.detail.value })
  },

  onFormTargetInput(e) {
    this.setData({ formTarget: e.detail.value })
  },

  async createSaving() {
    const { formName, formTarget } = this.data
    if (!formName.trim()) {
      wx.showToast({ title: '请输入目标名称', icon: 'none' })
      return
    }
    const target = parseFloat(formTarget)
    if (!target || target <= 0) {
      wx.showToast({ title: '请输入有效金额', icon: 'none' })
      return
    }

    try {
      await cloudDb.addSaving({ name: formName.trim(), target })
      this.setData({ showForm: false })
      wx.showToast({ title: '创建成功', icon: 'success' })
      this.loadSavings()
    } catch (e) {
      console.error('创建储蓄目标失败:', e)
      wx.showToast({ title: '创建失败，请重试', icon: 'none' })
    }
  },

  addFund(e) {
    const id = e.currentTarget.dataset.id
    wx.showModal({
      title: '存入金额',
      editable: true,
      placeholderText: '请输入存入金额',
      success: async (res) => {
        if (res.confirm) {
          const amount = parseFloat(res.content)
          if (!amount || amount <= 0) {
            wx.showToast({ title: '请输入有效金额', icon: 'none' })
            return
          }
          try {
            const updated = await cloudDb.updateSaving(id, amount, '')
            if (updated && updated.current >= updated.target) {
              wx.showModal({
                title: '恭喜！',
                content: `「${updated.name}」储蓄目标已达成！`,
                showCancel: false,
                confirmText: '太棒了'
              })
            } else {
              wx.showToast({ title: '存入成功', icon: 'success' })
            }
            this.loadSavings()
          } catch (err) {
            wx.showToast({ title: '存入失败，请重试', icon: 'none' })
          }
        }
      }
    })
  },

  deleteSaving(e) {
    const id = e.currentTarget.dataset.id
    wx.showModal({
      title: '删除目标',
      content: '确定删除这个储蓄目标吗？',
      confirmColor: '#e76f51',
      success: async (res) => {
        if (res.confirm) {
          try {
            await cloudDb.deleteSaving(id)
            wx.showToast({ title: '已删除', icon: 'success' })
            this.loadSavings()
          } catch (err) {
            wx.showToast({ title: '删除失败', icon: 'none' })
          }
        }
      }
    })
  }
})
