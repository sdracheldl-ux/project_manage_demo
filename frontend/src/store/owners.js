import { LEAD_UNIT_OPTIONS, LEAD_UNIT_SELECT_GROUPS } from '../constants/projectEnums'
import { ALL_UNITS } from '../constants/assignConfig'
import { transferStore, viewStore } from './viewStore'

export const ownerFilter = {
  key: 'ownerUnits', label: '当前责任单位', multiple: true,
  options: LEAD_UNIT_SELECT_GROUPS,
}

export const reporterFilter = {
  key: 'reporterUnit', label: '申报单位',
  options: LEAD_UNIT_SELECT_GROUPS,
}

const aliases = {
  投促局: '区投促局', 市投促局: '区投促局', 东湖高新区: '区投促局',
  生物城: '光谷生物城', 中心城: '光谷中心城', 未来城: '未来科技城', 综保区: '东湖综合保税区',
  武汉高科集团: '高科集团', 湖北科投: '省科投',
}
// 演示通讯录。生产环境使用人员所属组织和园区接口人。
const groups = {
  李俊: '半导体组', 易成豪: '半导体组', 刘千畅: '智能终端组', 张建国: '办公室',
  余萌: '人工智能组', 容伟: '半导体组', 周玲玲: '化合物半导体组', 黄琳: '生命健康组', 汪超: '智能终端组',
}
const contacts = {
  光电园: '易成龙', 服务业园: '王信', 智造园: '石丰浩', 中华园: '王颖雪',
  ...Object.fromEntries(ALL_UNITS.map(u => [u.name, u.contact.split('-').pop()])),
}

// 仅在申报单位筛选时归并招商小组（含驻外），展示保留申报时的原单位。
export function reporterUnit(org) {
  return /组$|办公室$/.test(org) ? '区投促局' : aliases[org] || org
}

export function reporterLabel({ reporterOrg, reporter }) {
  return [reporterOrg, reporter].filter(v => v && v !== '-').join(' ') || '-'
}

function person(org, name) {
  const team = org && /组$|办公室$/.test(org) && !org.startsWith('驻') ? org : ''
  const unit = team ? '区投促局' : aliases[org] || org
  const user = name || contacts[unit]
  return { unit, name: user, group: unit === '区投促局' ? team || groups[user] || '未分组' : undefined }
}

export function creatorOwner() {
  const role = viewStore.getRole()
  return person(role.deptName, role.userName)
}

export function ownerFields(owners = []) {
  const ownerUnits = [...new Set(owners.map(o => o.unit))]
  const ownerNames = owners.map(o => [o.unit, o.group, o.name].filter(Boolean).join(' '))
  return { owners, ownerUnits, ownerNames }
}

export function clueFields(owner) {
  if (!owner) return { ...ownerFields(), currentOwner: '' }
  const [org, name] = owner.split('·')
  const entry = name || LEAD_UNIT_OPTIONS.includes(org) ? person(org, name) : person(groups[owner] || '半导体组', owner)
  const fields = ownerFields([entry])
  return { ...fields, currentOwner: fields.ownerNames[0] }
}

function originalOwner(row) {
  const [org, name] = (row['申报人'] || row.reporter || '').split(/[- ·]+/)
  const responsible = row['区投促局责任人']?.split('-')[1]
  const dept = row['负责单位'] || org
  if (responsible && !LEAD_UNIT_OPTIONS.includes(aliases[org] || org)) return person('区投促局', responsible)
  if (LEAD_UNIT_OPTIONS.includes(aliases[dept] || dept)) {
    return person(dept, dept === org ? name : undefined)
  }
  if (responsible) return person('区投促局', responsible)
  return name && groups[name] ? person('区投促局', name) : null
}

export function projectOwners(row, stage) {
  const owners = row.owners ? [...row.owners] : [originalOwner(row)].filter(Boolean)
  const transfer = stage && transferStore.getTransferByProject(row.id ?? row.key, stage)
  if (transfer && owners.length < 2 && !owners.some(o => o.unit === transfer.toDeptName)) {
    owners.push(person(transfer.toDeptName))
  }
  return { ...ownerFields(owners), transferred: Boolean(row.transferred || transfer) }
}

export const ROLE_PARK_MAP = {
  光谷生物城: '生物城',
  生物城: '生物城',
  未来科技城: '未来城',
  未来城: '未来城',
  光谷中心城: '中心城',
  中心城: '中心城',
  东湖综合保税区: '综保区',
  综保区: '综保区',
  光电园: '光电园',
  服务业园: '服务业园',
  智造园: '智造园',
  中华园: '中华园',
}

export function inOwnerScope(it, type, scope) {
  if (type === 'sponsor') return scope === 'sponsor' ? it.sponsor : it.groups.includes(scope)
  if (type === 'park') return scope === 'all' ? it.parks.length > 0 : it.parks.includes(scope)
  return true
}
