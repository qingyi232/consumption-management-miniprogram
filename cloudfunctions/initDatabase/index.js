const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

const COLLECTIONS = ['records', 'budget', 'savings', 'userProfile']

const SAMPLE_DATA = {
  records: [
    { type: 'expense', amount: 15.5, categoryId: 'food', categoryName: '餐饮', icon: '/images/icons/food.svg', date: '2026-05-20', remark: '午餐', createTime: 1747728000000 },
    { type: 'expense', amount: 3, categoryId: 'transport', categoryName: '交通', icon: '/images/icons/transport.svg', date: '2026-05-20', remark: '公交', createTime: 1747728060000 },
    { type: 'expense', amount: 89.9, categoryId: 'shopping', categoryName: '购物', icon: '/images/icons/shopping.svg', date: '2026-05-19', remark: '文具和生活用品', createTime: 1747641600000 },
    { type: 'expense', amount: 30, categoryId: 'study', categoryName: '学习', icon: '/images/icons/study.svg', date: '2026-05-19', remark: '打印资料', createTime: 1747641660000 },
    { type: 'expense', amount: 25, categoryId: 'entertainment', categoryName: '娱乐', icon: '/images/icons/entertainment.svg', date: '2026-05-18', remark: '电影票', createTime: 1747555200000 },
    { type: 'expense', amount: 12, categoryId: 'food', categoryName: '餐饮', icon: '/images/icons/food.svg', date: '2026-05-18', remark: '早餐+晚餐', createTime: 1747555260000 },
    { type: 'expense', amount: 45, categoryId: 'other_expense', categoryName: '其他', icon: '/images/icons/other.svg', date: '2026-05-17', remark: '话费充值', createTime: 1747468800000 },
    { type: 'income', amount: 2000, categoryId: 'allowance', categoryName: '生活费', icon: '/images/icons/allowance.svg', date: '2026-05-01', remark: '5月生活费', createTime: 1746086400000 },
    { type: 'income', amount: 500, categoryId: 'parttime', categoryName: '兼职', icon: '/images/icons/parttime.svg', date: '2026-05-10', remark: '周末兼职', createTime: 1746864000000 },
    { type: 'income', amount: 1000, categoryId: 'scholarship', categoryName: '奖学金', icon: '/images/icons/scholarship.svg', date: '2026-05-15', remark: '三等奖学金', createTime: 1747296000000 },
    { type: 'expense', amount: 18, categoryId: 'food', categoryName: '餐饮', icon: '/images/icons/food.svg', date: '2026-05-16', remark: '外卖', createTime: 1747382400000 },
    { type: 'expense', amount: 6, categoryId: 'transport', categoryName: '交通', icon: '/images/icons/transport.svg', date: '2026-05-15', remark: '地铁', createTime: 1747296060000 }
  ],
  budget: [
    { monthly: 2000, enabled: true }
  ],
  savings: [
    { name: '暑假旅行基金', target: 3000, current: 800, createTime: 1746086400000, logs: [{ amount: 500, note: '第一笔存入', date: '2026-05-01' }, { amount: 300, note: '兼职收入存入', date: '2026-05-10' }] },
    { name: '新耳机', target: 500, current: 200, createTime: 1746172800000, logs: [{ amount: 200, note: '攒钱中', date: '2026-05-05' }] }
  ],
  userProfile: [
    { nickname: '同学', avatar: '' }
  ]
}

exports.main = async (event) => {
  const results = { created: [], imported: [], errors: [] }

  for (const name of COLLECTIONS) {
    try {
      await db.createCollection(name)
      results.created.push(name)
    } catch (e) {
      if (e.errCode === -502005) {
        results.created.push(name + '(already exists)')
      } else {
        results.errors.push({ collection: name, step: 'create', error: e.errMsg })
        continue
      }
    }

    const data = SAMPLE_DATA[name] || []
    let count = 0
    for (const item of data) {
      try {
        await db.collection(name).add({ data: item })
        count++
      } catch (e) {
        results.errors.push({ collection: name, step: 'import', error: e.errMsg })
      }
    }
    results.imported.push({ collection: name, count })
  }

  return results
}
