import { useSyncExternalStore } from 'react'
import dayjs from 'dayjs'

export const showBusinessConfig = false
export const policyTypes = ['一企一策', '重大专项', '普惠政策'].map(value => ({ value, label: value }))
export const policyActions = [
  { key: 'policy_view', title: '查看' },
  { key: 'policy_create', title: '新增' },
  { key: 'policy_edit', title: '编辑' },
  { key: 'policy_toggle', title: '启用/停用' },
]
export const policyKeys = policyActions.map(item => item.key)

const storageKey = 'guanggu.policy-demo.v1'
const listeners = new Set()
let state = JSON.parse(sessionStorage.getItem(storageKey)) || {
  items: ['先进制造业', '四新专项'].map((name, i) => ({
    id: 'ZX00' + (i + 1), name, sort: i + 1, enabled: true, operator: '系统管理员', time: '2026-12-16 09:00:00',
  })),
  logs: [],
  edits: {
    1: { policyTypes: ['一企一策', '重大专项', '普惠政策'], specialId: 'ZX001', benefits: ['现代服务业政策', '外贸政策'] },
    2: { policyTypes: ['重大专项'], specialId: 'ZX002' },
    3: { policyTypes: ['普惠政策'], benefits: ['现代服务业政策'] },
    4: { policyTypes: ['一企一策'] },
  },
}

// 兼容已打开的演示会话，保留自行修改过的专项名称和项目关联。
const legacySpecial = state.items.find(p => p.id === 'ZX001' && p.name === '先进制造业重大专项')
if (legacySpecial && !state.items.some(p => p.name === '先进制造业')) {
  legacySpecial.name = '先进制造业'
  sessionStorage.setItem(storageKey, JSON.stringify(state))
}

function commit(patch) {
  state = { ...state, ...patch }
  sessionStorage.setItem(storageKey, JSON.stringify(state))
  listeners.forEach(fn => fn())
}
function subscribe(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}
export function usePolicies() {
  return useSyncExternalStore(subscribe, () => state)
}

export function saveRoles(roles) {
  commit({ roles })
}

// 演示视角对应角色管理中的区投促局、园区管理员和项目专员。
export function usePolicyAccess(role) {
  const { roles } = usePolicies()
  const roleId = role.isSponsor ? 3 : role.key === 'wljs' ? 4 : 5
  const keys = roles ? roles.find(r => r.key === roleId)?.permissions || [] : role.isSponsor ? policyKeys : []
  return action => keys.includes('policy_view') && keys.includes('policy_' + action)
}

export function saveSpecial(values, role, original, toggle = false) {
  const time = dayjs().format('YYYY-MM-DD HH:mm:ss')
  const operator = role.userName
  const item = { ...original, ...values, id: original?.id || 'ZX' + String(state.items.length + 1).padStart(3, '0'), time, operator }
  const items = original ? state.items.map(p => p.id === item.id ? item : p) : [...state.items, item]
  const action = toggle ? (item.enabled ? '启用' : '停用') : original ? '编辑' : '新增'
  const log = {
    key: 'policy-' + state.logs.length, opType: original ? 'update' : 'create', operator, opTime: time, ip: '-',
    content: action + '重大专项「' + item.name + '」 (' + item.id + ')',
  }
  commit({ items: items.sort((a,b) => a.sort - b.sort), logs: [log, ...state.logs] })
}

export function specialOptions(items, includeInactive = false) {
  return items.filter(p => p.enabled || includeInactive).map(p => ({
    value: p.id, label: p.name + (p.enabled ? '' : '（已停用）'),
  }))
}

export function landingPolicy(values) {
  const clean = names => (names || []).map(v => v?.trim()).filter(Boolean)
  const specials = clean(values.specials)
  const benefits = clean(values.benefits)
  const types = [
    ...(specials.length ? ['重大专项'] : []),
    ...(benefits.length ? ['普惠政策'] : []),
  ]
  return {
    policyTypes: values.onePolicy === '是' ? ['一企一策', ...types] : types,
    onePolicy: values.onePolicy,
    specials,
    benefits,
  }
}

export function saveLanding(id, values) {
  const patch = { ...landingPolicy(values), '开工开业类型': values.startWorkType, '开工/业时间': values.startDate.format('YYYY-MM-DD') }
  commit({ edits: { ...state.edits, [id]: patch } })
  return patch
}

export function landingRow(raw) {
  const row = { ...raw, ...state.edits[raw.id] }
  // 旧版记录保存专项编号，首次编辑时按名称回显，清空后不再回填。
  if (!row.specials && row.specialId) {
    const old = state.items.find(item => item.id === row.specialId)
    if (old) row.specials = [old.name]
  }
  return row
}
