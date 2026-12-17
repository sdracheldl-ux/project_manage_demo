import { landingPolicy } from './policies'
import { creatorOwner, ownerFields, projectOwners, reporterLabel } from './owners'
import { generateDistrictCode } from '../constants/projectEnums'
import { findUnitByKey } from '../constants/assignConfig'
import dayjs from 'dayjs'

// Demo 内存数据，仅在本次页面会话内跨路由共享。各阶段模拟数据的数字 ID 会重复。
export const plans = new Map()
export const movedPlans = new Set()
export const negotiations = []
const assignments = new Map()

export function unitFields(project) {
  return { coUnits: project.coUnits ?? [], ...ownerFields(project.owners), transferred: !!project.transferred }
}

export function planUnits(project) {
  return projectOwners(project)
}

export function negotiationUnits(item) {
  const records = projectAssignments(item.id ?? item.key)
  return {
    ...projectOwners(item, 'zaitan'),
    assigned: records.length > 0,
    coUnits: collaborationUnits(records, item.coUnits),
  }
}

// 首次分派后只汇总实际接收单位，任务记录本身不去重。
export function collaborationUnits(records, preset = []) {
  if (!records?.length) return preset
  return [...new Set(records.map(record => record.toDeptName).filter(Boolean))]
}

export function saveCoUnits(id, units) {
  if (projectAssignments(id).length) return
  const row = negotiations.find(item => item.id === id)
  if (row) row.coUnits = units ?? []
}

export function addNegotiation(values, source = {}) {
  const row = {
    id: 'zaitan-new-' + Date.now(),
    ...ownerFields(source.owners?.length ? source.owners : [creatorOwner()]),
    coUnits: values.coUnits ?? source.coUnits ?? [],
    '项目名称': values.projectName,
    '区级项目编码': source.districtProjectCode || generateDistrictCode(),
    '申报人': reporterLabel(source),
    '申报时间': dayjs().format('YYYY-MM-DD'),
    '项目状态': '在谈', '项目分类': values.projectCategory, '是否产业外溢': values.isOverflow,
    '投资主体': values.investorEntity,
    '投资金额（亿元）': values.investAmount ?? 0,
    '内外资': values.capitalNature,
    '来源地': values.sourceRegion?.join(' / '),
    '产业类别': values.industryType,
    '行业类别': values.industryCategory?.join(' / '),
    '项目简介': values.projectDescription,
    '对接时间': values.dockingDate?.format('YYYY-MM-DD'),
    '企业类别': values.enterpriseCategory,
    '注册资本': values.registeredCapitalAmount,
    '楚商类型': values.chushangType,
  }
  negotiations.unshift(row)
  return row
}

function daysAgoStr(n) {
  return dayjs(Date.now() - n * 86400000).format('YYYY-MM-DD HH:mm')
}

export function assignedProjects(deptKey) {
  return [...assignments].filter(([, records]) => records.some(a => a.toDeptKey === deptKey)).map(([id]) => id)
}

export function projectAssignments(id) {
  return assignments.get(String(id)) ?? (String(id).startsWith('zaitan-new-') ? [] : seedAssignments())
}

function seedAssignments() {
  return [
    {
      id: 'a-kcj', toDeptKey: 'kcj', fromDeptName: '市投促局', toDeptName: '科创局',
      assignTime: daysAgoStr(1),
      content: '请协助对接高企认定政策，评估该企业入选光谷英才计划的可能性，并提供对接建议。',
      attachments: [],
      feedbackEveryXDays: 15,
      status: 'processing', // processing / done
      acceptTime: daysAgoStr(1),
      finishTime: null,
      reminderSent: true,
      feedbacks: [
        {
          id: 'fb-1', user: '科创局-王科长', time: daysAgoStr(0.4),
          content: '已与企业初步对接，该企业技术创新能力较强，符合高企认定基本条件，已安排专人下周对接光谷英才申报材料准备。',
          attachments: [],
        },
      ],
    },
    {
      id: 'a-qfj', toDeptKey: 'qfj', fromDeptName: '市投促局', toDeptName: '企服局',
      assignTime: daysAgoStr(14),
      content: '企业计划投资建设AI药物研发平台，请评估该项目纳入亿元以上技改项目或光电子信息重大专项的可能性。',
      attachments: [],
      feedbackEveryXDays: 15,
      status: 'processing',
      acceptTime: null, finishTime: null, feedbacks: [],
      reminderSent: false, // 距反馈截止剩1天 → 打开详情时触发催办提醒
    },
    {
      id: 'a-wljs', toDeptKey: 'wljs', fromDeptName: '市投促局', toDeptName: '未来科技城',
      assignTime: daysAgoStr(20),
      content: '企业有意向选址未来科技城，请对接合适的楼宇载体，并提供租金优惠方案。',
      attachments: [],
      feedbackEveryXDays: 15,
      status: 'done',
      acceptTime: daysAgoStr(20),
      finishTime: daysAgoStr(5),
      reminderSent: true,
      feedbacks: [
        {
          id: 'fb-2', user: '未来科技城-陈主任', time: daysAgoStr(18),
          content: '已初步对接2处载体，A6栋3000㎡、B2栋4500㎡，均符合生物医药研发用房需求，租金可按一类企业标准给予30%优惠。',
          attachments: [],
        },
        {
          id: 'fb-3', user: '未来科技城-陈主任', time: daysAgoStr(5),
          content: '企业已实地考察A6栋，双方初步达成入驻意向，后续对接已交招商部继续跟进，本任务完成。',
          attachments: [],
        },
      ],
    },
  ]
}

export function saveAssignments(id, records) {
  assignments.set(String(id), records)
}

export function createAssignments({ groups, attachments }) {
  const now = dayjs()
  return groups.flatMap((group, i) => group.units.map((key, j) => ({
    id: `a-${now.valueOf()}-${i}-${j}`,
    toDeptKey: key, toDeptName: findUnitByKey(key)?.name || key,
    fromDeptName: '市投促局', assignTime: now.format('YYYY-MM-DD HH:mm'),
    content: group.content, attachments, feedbackEveryXDays: group.feedbackEveryXDays || 15,
    status: 'processing', acceptTime: null, finishTime: null, feedbacks: [], reminderSent: false,
  })))
}

export function archiveUnits(item) {
  return { ...projectOwners(item, 'qianyue'), coUnits: archivedCoUnits(item) }
}

// 历史演示项目的默认分派记录为发改局、住建局。真实转入的项目使用自身快照。
export function archivedCoUnits(item) {
  return collaborationUnits(item.assignments, item.coUnits ?? ['发改局', '住建局'])
}

// 保留转阶段时的单位与分派快照，避免目标详情误用其他项目的演示记录。
export const signedRows = new Map()
const landedKey = 'guanggu.landed-demo.v1'
export const landedRows = new Map(JSON.parse(sessionStorage.getItem(landedKey) || '[]'))

export function signProject(project, values) {
  const id = 'signed-' + project.key
  signedRows.set(id, {
    id, ...unitFields(project), assignments: projectAssignments(project.key),
    '项目名称': values.projectName || project.projectName,
    '申报人': project.reporter, '申报时间': project.reportTime,
    '区级项目编码': project.districtProjectCode, '市级项目编码': values.cityProjectCode,
    '项目分类': values.projectCategory, '产业类别': values.industryType,
    '行业类别（门类）': values.industryCategory?.join(' / '),
    '项目简介': values.projectDescription, '投资主体': values.investorEntity,
    '来源地': values.sourceRegion?.join(' / '), '内外资': values.capitalNature,
    '计划投资总额(亿元)': values.investAmount, '备案证金额(亿元)': values.recordAmount,
    '固投金额(亿元)': values.fixedInvestAmount, '协议类型': values.agreementType,
    '协议签订时间': values.agreementSignDate?.format('YYYY-MM-DD'),
    '签约主体(洽谈主体)': values.signSubject,
  })
}

export function landProject(raw, values, records) {
  const id = 'landed-' + raw.id
  landedRows.set(id, {
    ...raw, ...landingPolicy(values), id, '编号': raw['区级项目编码'] || raw['编号'],
    '开工开业类型': values.startWorkType, '开工/业时间': values.startDate?.format('YYYY-MM-DD'),
    assignments: records || raw.assignments,
  })
  sessionStorage.setItem(landedKey, JSON.stringify([...landedRows]))
}
