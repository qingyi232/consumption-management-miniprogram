App({
  globalData: {
    userInfo: null,
    cloudReady: false,
    categories: {
      expense: [
        { id: 'food', name: '餐饮', icon: '/images/icons/food.svg' },
        { id: 'transport', name: '交通', icon: '/images/icons/transport.svg' },
        { id: 'shopping', name: '购物', icon: '/images/icons/shopping.svg' },
        { id: 'study', name: '学习', icon: '/images/icons/study.svg' },
        { id: 'entertainment', name: '娱乐', icon: '/images/icons/entertainment.svg' },
        { id: 'other_expense', name: '其他', icon: '/images/icons/other.svg' }
      ],
      income: [
        { id: 'allowance', name: '生活费', icon: '/images/icons/allowance.svg' },
        { id: 'parttime', name: '兼职', icon: '/images/icons/parttime.svg' },
        { id: 'scholarship', name: '奖学金', icon: '/images/icons/scholarship.svg' },
        { id: 'other_income', name: '其他', icon: '/images/icons/gift.svg' }
      ]
    }
  },

  onLaunch() {
    if (!wx.cloud) {
      console.error('请使用 2.2.3 或以上的基础库以使用云能力')
    } else {
      wx.cloud.init({
        traceUser: true
      })
      this.globalData.cloudReady = true
    }
    this.initStorage()
    this.migrateLocalDataToCloud()
  },

  initStorage() {
    if (!wx.getStorageSync('records')) {
      wx.setStorageSync('records', [])
    }
    if (!wx.getStorageSync('budget')) {
      wx.setStorageSync('budget', { monthly: 0, enabled: false })
    }
    if (!wx.getStorageSync('savings')) {
      wx.setStorageSync('savings', [])
    }
    if (!wx.getStorageSync('userProfile')) {
      wx.setStorageSync('userProfile', { nickname: '同学', avatar: '' })
    }
  },

  async migrateLocalDataToCloud() {
    if (!this.globalData.cloudReady) return
    if (wx.getStorageSync('cloudMigrated')) return

    const db = wx.cloud.database()

    try {
      const localRecords = wx.getStorageSync('records') || []
      if (localRecords.length > 0) {
        for (const record of localRecords) {
          const { id, ...data } = record
          data.localId = id
          await db.collection('records').add({ data })
        }
      }

      const localBudget = wx.getStorageSync('budget')
      if (localBudget && (localBudget.enabled || localBudget.monthly > 0)) {
        await db.collection('budget').add({ data: localBudget })
      }

      const localSavings = wx.getStorageSync('savings') || []
      if (localSavings.length > 0) {
        for (const saving of localSavings) {
          const { id, ...data } = saving
          data.localId = id
          await db.collection('savings').add({ data })
        }
      }

      const localProfile = wx.getStorageSync('userProfile')
      if (localProfile && localProfile.nickname !== '同学') {
        await db.collection('userProfile').add({ data: localProfile })
      }

      wx.setStorageSync('cloudMigrated', true)
      console.log('本地数据迁移到云端完成')
    } catch (err) {
      console.error('数据迁移失败:', err)
    }
  }
})
