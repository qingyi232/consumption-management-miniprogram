const cloudDb = require('../../utils/cloud')
const util = require('../../utils/util')

const COLORS = ['#52b788', '#457b9d', '#e76f51', '#f4a261', '#9c88ff', '#e17055', '#00b894', '#6c5ce7']

Page({
  data: {
    year: 0,
    month: 0,
    monthText: '',
    isCurrentMonth: true,
    incomeText: '0.00',
    expenseText: '0.00',
    balanceText: '0.00',
    balance: 0,
    statType: 'expense',
    categoryList: [],
    loading: true
  },

  onLoad() {
    const now = new Date()
    this.setData({
      year: now.getFullYear(),
      month: now.getMonth()
    })
    this.updateMonth()
    this.loadData()
  },

  updateMonth() {
    const now = new Date()
    const isCurrentMonth = this.data.year === now.getFullYear() && this.data.month === now.getMonth()
    this.setData({
      monthText: `${this.data.year}年${this.data.month + 1}月`,
      isCurrentMonth
    })
  },

  prevMonth() {
    let { year, month } = this.data
    month--
    if (month < 0) {
      month = 11
      year--
    }
    this.setData({ year, month })
    this.updateMonth()
    this.loadData()
  },

  nextMonth() {
    if (this.data.isCurrentMonth) return
    let { year, month } = this.data
    month++
    if (month > 11) {
      month = 0
      year++
    }
    this.setData({ year, month })
    this.updateMonth()
    this.loadData()
  },

  switchStatType(e) {
    this.setData({ statType: e.currentTarget.dataset.type })
    this.loadCategoryData()
  },

  async loadData() {
    this.setData({ loading: true })
    try {
      const records = await cloudDb.getMonthRecords(this.data.year, this.data.month)
      this._monthRecords = records
      const summary = cloudDb.calcSummary(records)
      this.setData({
        incomeText: util.formatAmount(summary.totalIncome),
        expenseText: util.formatAmount(summary.totalExpense),
        balanceText: util.formatAmount(Math.abs(summary.balance)),
        balance: summary.balance,
        loading: false
      })
      this.loadCategoryData()
    } catch (e) {
      console.error('加载统计数据失败:', e)
      this.setData({ loading: false })
    }
  },

  loadCategoryData() {
    const records = this._monthRecords || []
    const catList = cloudDb.getCategorySummary(records, this.data.statType)
    const total = catList.reduce((sum, c) => sum + c.total, 0)
    const maxTotal = catList.length > 0 ? catList[0].total : 1

    catList.forEach((item, i) => {
      item.color = COLORS[i % COLORS.length]
      item.totalText = util.formatAmount(item.total)
      item.percent = total > 0 ? Math.round((item.total / total) * 100) : 0
      item.barWidth = Math.round((item.total / maxTotal) * 100)
    })

    this.setData({ categoryList: catList })
    this.drawRingChart(catList, total)
  },

  drawRingChart(catList, total) {
    if (catList.length === 0) return
    const query = wx.createSelectorQuery()
    query.select('#ringChart').fields({ node: true, size: true }).exec((res) => {
      if (!res[0] || !res[0].node) return
      const canvas = res[0].node
      const ctx = canvas.getContext('2d')
      const sysInfo = wx.getWindowInfo()
      const dpr = sysInfo.pixelRatio
      const size = 140
      canvas.width = size * 2 * dpr
      canvas.height = size * 2 * dpr
      ctx.scale(dpr, dpr)

      const cx = size
      const cy = size
      const outerR = size - 10
      const innerR = outerR * 0.6

      ctx.clearRect(0, 0, size * 2, size * 2)

      ctx.beginPath()
      ctx.arc(cx, cy, outerR, 0, Math.PI * 2)
      ctx.fillStyle = '#f0f4f3'
      ctx.fill()

      let startAngle = -Math.PI / 2
      catList.forEach(item => {
        if (total <= 0) return
        const angle = (item.total / total) * Math.PI * 2
        ctx.beginPath()
        ctx.moveTo(cx, cy)
        ctx.arc(cx, cy, outerR, startAngle, startAngle + angle)
        ctx.closePath()
        ctx.fillStyle = item.color
        ctx.fill()
        startAngle += angle
      })

      ctx.beginPath()
      ctx.arc(cx, cy, innerR, 0, Math.PI * 2)
      ctx.fillStyle = '#ffffff'
      ctx.fill()

      const label = this.data.statType === 'expense' ? '总支出' : '总收入'
      const amountText = '¥' + (this.data.statType === 'expense' ? this.data.expenseText : this.data.incomeText)
      ctx.textAlign = 'center'
      ctx.fillStyle = '#999999'
      ctx.font = '11px sans-serif'
      ctx.fillText(label, cx, cy - 6)
      ctx.fillStyle = '#2d3436'
      ctx.font = 'bold 14px sans-serif'
      ctx.fillText(amountText, cx, cy + 14)
    })
  }
})
