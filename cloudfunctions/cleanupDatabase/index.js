const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

const KEEP_COLLECTIONS = ['records', 'budget', 'savings', 'userProfile']

const REMOVE_COLLECTIONS = [
  'admins', 'announcements', 'health_data',
  'messages', 'orders', 'pairs', 'service_records'
]

async function clearCollection(name) {
  let totalDeleted = 0
  while (true) {
    const { data } = await db.collection(name).limit(100).get()
    if (data.length === 0) break
    for (const doc of data) {
      await db.collection(name).doc(doc._id).remove()
      totalDeleted++
    }
  }
  return totalDeleted
}

exports.main = async (event) => {
  const { action } = event || {}
  const results = { cleared: [], errors: [], tips: [] }

  const collectionsToClean = (action === 'clear_all')
    ? REMOVE_COLLECTIONS
    : (event.collections || REMOVE_COLLECTIONS)

  for (const name of collectionsToClean) {
    if (KEEP_COLLECTIONS.includes(name)) {
      results.errors.push({ collection: name, msg: 'SKIP: protected collection' })
      continue
    }
    try {
      const deleted = await clearCollection(name)
      results.cleared.push({ collection: name, deletedDocs: deleted })
    } catch (e) {
      if (e.errCode === -502003) {
        results.cleared.push({ collection: name, deletedDocs: 0, msg: 'not found' })
      } else {
        results.errors.push({ collection: name, msg: e.errMsg })
      }
    }
  }

  results.tips.push(
    '文档已全部清空。请手动到云开发控制台 → 数据库页面，逐个点击空集合 → 删除集合。',
    '云函数删除：云开发控制台 → 云函数页面，勾选不需要的函数 → 删除。',
    'SDK 不支持直接删除集合和云函数，需要在控制台手动操作。'
  )

  return results
}
