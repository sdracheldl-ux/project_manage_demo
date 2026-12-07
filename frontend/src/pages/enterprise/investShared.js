/**
 * 投融资热点共享工具（InvestHotSection 与机构投资画像页 OrgInvestDetail 共用）
 * 字段口径对齐外采「创投市场-投融资事件」（5.3）
 */
import { enterpriseList } from '../../mock/enterpriseData'

// 在库企业（可跳转企业线索洞察详情）
export const KNOWN_COMPANIES = new Set(enterpriseList.map((e) => e.name))

/** 详细金额（万元）格式化：≥1亿显示 X.X亿，否则 X万；非人民币追加币种 */
export function formatAmount(evt) {
  if (evt.amountExact == null) return evt.amountText || '未披露'
  const v = evt.amountExact
  const text = v >= 10000 ? `${(v / 10000).toFixed(1).replace(/\.0$/, '')}亿` : `${v.toLocaleString()}万`
  return evt.currency === '人民币' ? text : `${text}（${evt.currency}）`
}

/** 人民币万元合计 → 亿/万 展示 */
export function formatSum(wan) {
  if (wan >= 10000) return `${(wan / 10000).toFixed(1)}亿`
  return `${Math.round(wan).toLocaleString()}万`
}

/** 金额排序：有精确金额的按金额降序在前，未披露的按日期降序排后 */
export function byAmountDesc(a, b) {
  if (a.amountExact != null && b.amountExact != null) return b.amountExact - a.amountExact
  if (a.amountExact != null) return -1
  if (b.amountExact != null) return 1
  return b.date.localeCompare(a.date)
}

export const roundTagColor = {
  天使轮: 'green',
  'Pre-A轮': 'cyan',
  A轮: 'blue',
  'A+轮': 'geekblue',
  B轮: 'purple',
  'B+轮': 'purple',
  C轮: 'magenta',
  战略投资: 'orange',
  'Pre-IPO': 'gold',
}
