const cloudDb = require('../../utils/cloud')
const util = require('../../utils/util')

Page({
  data: {
    nickname: '同学',
    avatar: '',
    totalIncome: '0.00',
    totalExpense: '0.00',
    recordCount: 0,
    loading: true
  },

  onShow() {
    this.loadProfile()
    this.loadStats()
  },

  async loadProfile() {
    try {
      const profile = await cloudDb.getUserProfile()
      this.setData({
        nickname: profile.nickname || '同学',
        avatar: profile.avatar || ''
      })
    } catch (e) {
      console.error('加载用户资料失败:', e)
    }
  },

  async loadStats() {
    this.setData({ loading: true })
    try {
      const records = await cloudDb.getRecords()
      const summary = cloudDb.calcSummary(records)
      this.setData({
        totalIncome: util.formatAmount(summary.totalIncome),
        totalExpense: util.formatAmount(summary.totalExpense),
        recordCount: records.length,
        loading: false
      })
    } catch (e) {
      console.error('加载统计失败:', e)
      this.setData({ loading: false })
    }
  },

  editNickname() {
    wx.showModal({
      title: '修改昵称',
      editable: true,
      placeholderText: '请输入昵称',
      success: async (res) => {
        if (res.confirm && res.content && res.content.trim()) {
          const nickname = res.content.trim().substring(0, 10)
          try {
            const profile = await cloudDb.getUserProfile()
            await cloudDb.setUserProfile({ ...profile, nickname })
            this.setData({ nickname })
            wx.showToast({ title: '修改成功', icon: 'success' })
          } catch (e) {
            wx.showToast({ title: '修改失败', icon: 'none' })
          }
        }
      }
    })
  },

  changeAvatar() {
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sizeType: ['compressed'],
      sourceType: ['album', 'camera'],
      success: async (res) => {
        const tempFilePath = res.tempFiles[0].tempFilePath
        try {
          const cloudPath = `avatars/${Date.now()}-${Math.random().toString(36).substr(2, 6)}.jpg`
          const uploadRes = await wx.cloud.uploadFile({
            cloudPath,
            filePath: tempFilePath
          })
          const profile = await cloudDb.getUserProfile()
          await cloudDb.setUserProfile({ ...profile, avatar: uploadRes.fileID })
          this.setData({ avatar: uploadRes.fileID })
          wx.showToast({ title: '头像已更新', icon: 'success' })
        } catch (e) {
          console.error('上传头像失败:', e)
          wx.showToast({ title: '上传失败', icon: 'none' })
        }
      }
    })
  },

  goTo(e) {
    wx.navigateTo({ url: e.currentTarget.dataset.url })
  },

  async exportAllData() {
    try {
      const records = await cloudDb.getRecords()
      if (records.length === 0) {
        wx.showToast({ title: '暂无数据', icon: 'none' })
        return
      }

      const summary = cloudDb.calcSummary(records)
      let text = `消费管家 - 全部数据\n`
      text += `导出时间：${util.formatDate(new Date())}\n`
      text += `━━━━━━━━━━━━\n`
      text += `总收入：¥${util.formatAmount(summary.totalIncome)}\n`
      text += `总支出：¥${util.formatAmount(summary.totalExpense)}\n`
      text += `总结余：¥${util.formatAmount(summary.balance)}\n`
      text += `记录数：${records.length} 笔\n`
      text += `━━━━━━━━━━━━\n\n`

      const sorted = [...records].sort((a, b) => new Date(b.date) - new Date(a.date))
      sorted.forEach(r => {
        const sign = r.type === 'income' ? '+' : '-'
        text += `${r.date} [${r.categoryName}] ${sign}¥${util.formatAmount(r.amount)}`
        if (r.remark) text += ` (${r.remark})`
        text += '\n'
      })

      wx.setClipboardData({
        data: text,
        success() {
          wx.showToast({ title: '数据已复制到剪贴板', icon: 'none' })
        }
      })
    } catch (e) {
      console.error('导出数据失败:', e)
      wx.showToast({ title: '导出失败', icon: 'none' })
    }
  },

  clearData() {
    wx.showModal({
      title: '清除数据',
      content: '确定清除所有云端记录数据吗？此操作不可恢复！',
      confirmColor: '#e76f51',
      success: async (res) => {
        if (res.confirm) {
          try {
            const records = await cloudDb.getRecords()
            const db = wx.cloud.database()
            for (const r of records) {
              await db.collection('records').doc(r._id).remove()
            }

            const savings = await cloudDb.getSavings()
            for (const s of savings) {
              await db.collection('savings').doc(s._id).remove()
            }

            this.loadStats()
            wx.showToast({ title: '数据已清除', icon: 'success' })
          } catch (e) {
            console.error('清除数据失败:', e)
            wx.showToast({ title: '清除失败', icon: 'none' })
          }
        }
      }
    })
  }
})
