const cloudDb = require('../../utils/cloud')
const util = require('../../utils/util')

Page({
  data: {
    filter: 'all',
    currentMonth: '',
    monthText: '',
    monthIncome: '0.00',
    monthExpense: '0.00',
    monthBalanceText: '0.00',
    monthBalance: 0,
    groupedRecords: [],
    loading: true
  },

  onShow() {
    const now = new Date()
    const month = util.formatMonth(now)
    this.setData({
      currentMonth: month,
      monthText: `${now.getFullYear()}年${now.getMonth() + 1}月`
    })
    this.loadRecords()
  },

  setFilter(e) {
    this.setData({ filter: e.currentTarget.dataset.filter })
    this.loadRecords()
  },

  onMonthChange(e) {
    const val = e.detail.value
    const parts = val.split('-')
    this.setData({
      currentMonth: val,
      monthText: `${parts[0]}年${parseInt(parts[1])}月`
    })
    this.loadRecords()
  },

  async loadRecords() {
    this.setData({ loading: true })
    try {
      const parts = this.data.currentMonth.split('-')
      const year = parseInt(parts[0])
      const month = parseInt(parts[1]) - 1
      const allRecords = await cloudDb.getMonthRecords(year, month)

      const summary = cloudDb.calcSummary(allRecords)
      this.setData({
        monthIncome: util.formatAmount(summary.totalIncome),
        monthExpense: util.formatAmount(summary.totalExpense),
        monthBalanceText: util.formatAmount(Math.abs(summary.balance)),
        monthBalance: summary.balance
      })

      let filtered = allRecords
      if (this.data.filter !== 'all') {
        filtered = allRecords.filter(r => r.type === this.data.filter)
      }

      filtered.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime() || b.createTime - a.createTime)

      const grouped = this.groupByDate(filtered)
      this.setData({ groupedRecords: grouped, loading: false })
    } catch (e) {
      console.error('加载记录失败:', e)
      this.setData({ loading: false })
      wx.showToast({ title: '加载失败', icon: 'none' })
    }
  },

  groupByDate(records) {
    const map = {}
    records.forEach(r => {
      const date = r.date
      if (!map[date]) {
        map[date] = {
          date,
          dateLabel: util.getRelativeDate(date),
          records: [],
          dayIncome: 0,
          dayExpense: 0
        }
      }
      r.amountText = util.formatAmount(r.amount)
      map[date].records.push(r)
      if (r.type === 'income') {
        map[date].dayIncome += r.amount
      } else {
        map[date].dayExpense += r.amount
      }
    })

    const groups = Object.values(map)
    groups.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    groups.forEach(g => {
      g.dayIncomeText = util.formatAmount(g.dayIncome)
      g.dayExpenseText = util.formatAmount(g.dayExpense)
    })
    return groups
  },

  deleteRecord(e) {
    const id = e.currentTarget.dataset.id
    wx.showModal({
      title: '删除记录',
      content: '确定删除这条记录吗？',
      success: async (res) => {
        if (res.confirm) {
          try {
            await cloudDb.deleteRecord(id)
            wx.showToast({ title: '已删除', icon: 'success' })
            this.loadRecords()
          } catch (err) {
            wx.showToast({ title: '删除失败', icon: 'none' })
          }
        }
      }
    })
  },

  async getExportData() {
    const parts = this.data.currentMonth.split('-')
    const year = parseInt(parts[0])
    const month = parseInt(parts[1]) - 1
    const records = await cloudDb.getMonthRecords(year, month)
    if (records.length === 0) {
      wx.showToast({ title: '本月暂无记录', icon: 'none' })
      return null
    }
    records.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
    return { year, month, records, summary: cloudDb.calcSummary(records) }
  },

  async exportBillText() {
    const data = await this.getExportData()
    if (!data) return
    const { year, month, records, summary } = data

    let text = `${year}年${month + 1}月账单\n`
    text += `━━━━━━━━━━━━\n`
    text += `总收入：¥${util.formatAmount(summary.totalIncome)}\n`
    text += `总支出：¥${util.formatAmount(summary.totalExpense)}\n`
    text += `结  余：¥${util.formatAmount(summary.balance)}\n`
    text += `━━━━━━━━━━━━\n\n`

    records.forEach(r => {
      const sign = r.type === 'income' ? '+' : '-'
      text += `${r.date} [${r.categoryName}] ${sign}¥${util.formatAmount(r.amount)}`
      if (r.remark) text += ` (${r.remark})`
      text += '\n'
    })

    wx.setClipboardData({
      data: text,
      success() {
        wx.showToast({ title: '账单已复制到剪贴板', icon: 'none' })
      }
    })
  },

  async exportBillImage() {
    const data = await this.getExportData()
    if (!data) return
    const { year, month, records, summary } = data

    wx.showLoading({ title: '生成图片中...' })

    const query = wx.createSelectorQuery()
    query.select('#billCanvas').fields({ node: true, size: true }).exec((res) => {
      if (!res[0]) {
        wx.hideLoading()
        wx.showToast({ title: '生成失败，请用文本导出', icon: 'none' })
        return
      }
      const canvas = res[0].node
      const ctx = canvas.getContext('2d')
      const dpr = wx.getWindowInfo().pixelRatio
      const W = 375
      const lineH = 28
      const totalLines = records.length
      const H = 240 + totalLines * lineH + 60

      canvas.width = W * dpr
      canvas.height = H * dpr
      ctx.scale(dpr, dpr)

      ctx.fillStyle = '#f0f4f3'
      ctx.fillRect(0, 0, W, H)

      ctx.fillStyle = '#52b788'
      ctx.fillRect(0, 0, W, 80)
      ctx.fillStyle = '#ffffff'
      ctx.font = 'bold 20px sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(`${year}年${month + 1}月 消费账单`, W / 2, 35)
      ctx.font = '12px sans-serif'
      ctx.fillText('— 消费管家 —', W / 2, 60)

      ctx.fillStyle = '#ffffff'
      ctx.fillRect(20, 95, W - 40, 80)
      ctx.fillStyle = '#52b788'
      ctx.font = '11px sans-serif'
      ctx.textAlign = 'center'
      const colW = (W - 40) / 3
      ctx.fillText('收入', 20 + colW * 0.5, 118)
      ctx.fillText('支出', 20 + colW * 1.5, 118)
      ctx.fillText('结余', 20 + colW * 2.5, 118)

      ctx.font = 'bold 15px sans-serif'
      ctx.fillStyle = '#52b788'
      ctx.fillText(`¥${util.formatAmount(summary.totalIncome)}`, 20 + colW * 0.5, 150)
      ctx.fillStyle = '#e76f51'
      ctx.fillText(`¥${util.formatAmount(summary.totalExpense)}`, 20 + colW * 1.5, 150)
      ctx.fillStyle = summary.balance >= 0 ? '#52b788' : '#e76f51'
      ctx.fillText(`¥${util.formatAmount(summary.balance)}`, 20 + colW * 2.5, 150)

      let y = 210
      ctx.textAlign = 'left'
      ctx.font = '11px sans-serif'
      records.forEach(r => {
        ctx.fillStyle = '#666666'
        ctx.fillText(r.date.substring(5), 28, y)
        ctx.fillText(`[${r.categoryName}]`, 80, y)
        if (r.remark) {
          ctx.fillStyle = '#999999'
          ctx.fillText(r.remark.substring(0, 6), 160, y)
        }
        ctx.textAlign = 'right'
        ctx.fillStyle = r.type === 'income' ? '#52b788' : '#e76f51'
        const sign = r.type === 'income' ? '+' : '-'
        ctx.fillText(`${sign}¥${util.formatAmount(r.amount)}`, W - 28, y)
        ctx.textAlign = 'left'
        y += lineH
      })

      ctx.textAlign = 'center'
      ctx.fillStyle = '#cccccc'
      ctx.font = '10px sans-serif'
      ctx.fillText('由「消费管家」小程序生成', W / 2, y + 30)

      wx.canvasToTempFilePath({
        canvas,
        success(res) {
          wx.hideLoading()
          wx.saveImageToPhotosAlbum({
            filePath: res.tempFilePath,
            success() {
              wx.showToast({ title: '已保存到相册', icon: 'success' })
            },
            fail() {
              wx.showToast({ title: '保存失败，请授权相册权限', icon: 'none' })
            }
          })
        },
        fail() {
          wx.hideLoading()
          wx.showToast({ title: '生成图片失败', icon: 'none' })
        }
      })
    })
  }
})
