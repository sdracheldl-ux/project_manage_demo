import FilterBar from '../components/FilterBar'
import * as XLSX from 'xlsx'
import { activityStore } from '../utils/activityStore'
import { ownerFilter } from '../store/owners'
import { getSignSubject, matchesProjectKeyword, PROJECT_SEARCH_PLACEHOLDER } from '../utils/projectSearch'
import { assignedProjects, saveCoUnits, addNegotiation, negotiations, projectAssignments, saveAssignments, createAssignments, negotiationUnits, signProject } from '../store/projectUnits'
import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Table,
  Tag,
  Button,
  Input,
  InputNumber,
  Select,
  DatePicker,
  Space,
  Tooltip,
  Popover,
  Checkbox,
  Dropdown,
  Divider,
  Modal,
  Form,
  message,
} from 'antd'
import {
  SearchOutlined,
  ExportOutlined,
  ReloadOutlined,
  SettingOutlined,
  MoreOutlined,
  EyeOutlined,
  EditOutlined,
  FileTextOutlined,
  PauseCircleOutlined,
  SendOutlined,
  SwapOutlined,
  ExclamationCircleOutlined,
  PlusOutlined,
  ImportOutlined,
} from '@ant-design/icons'
import mockData from '../mock/data.json'
import { getDecisionNodes } from '../components/DecisionFlow'
import UpdateDecisionModal from '../components/UpdateDecisionModal'
import ZaitanEditModal from '../components/ZaitanEditModal'
import AssignModal from '../components/AssignModal'
import ZhuanQianyueModal from '../components/ZhuanQianyueModal'
import TransferZaitanModal from '../components/TransferZaitanModal'
import DuplicateWarningModal from '../components/DuplicateWarningModal'
import ImportModal from '../components/ImportModal'
import ZaitanFormFields from '../components/ZaitanFormFields'
import { DISTRICT_CODE_SEEDS } from '../constants/projectEnums'
import { checkDuplicates, buildMouhuaZaitanLib } from '../utils/duplicateCheck'
import { useViewRole, msgStore, transferStore, useTransferStore, useImported } from '../store/viewStore'
import AiSummaryBar, { hl } from '../components/AiSummaryBar'

const { RangePicker } = DatePicker

// 所有列定义（带key用于列管理）
const ALL_COLUMNS = [
  { key: 'index', title: '序号', dataIndex: 'index', width: 55, align: 'center', fixed: 'left', required: true },
  { key: 'districtProjectCode', title: '区级项目编码', dataIndex: 'districtProjectCode', width: 130, align: 'center' },
  { key: 'reporter', title: '申报人', dataIndex: 'reporter', width: 176, align: 'left', fixed: 'left', ellipsis: true },
  { key: 'projectName', title: '项目名称', dataIndex: 'projectName', width: 220, ellipsis: true, required: true },
  { key: 'ownerNames', title: '当前责任人', dataIndex: 'ownerNames', width: 245, align: 'left' },
  { key: 'coUnits', title: '协同单位', dataIndex: 'coUnits', width: 220 },
  { key: 'projectCategory', title: '项目分类', dataIndex: 'projectCategory', width: 85, align: 'center' },
  { key: 'currentNode', title: '当前节点', dataIndex: 'currentNode', width: 100, align: 'center',
    render: v => <Tag color={v === '不涉及' ? 'default' : 'processing'}>{v}</Tag> },
  { key: 'needInvestAmount', title: '需投资金额(亿元)', dataIndex: 'needInvestAmount', width: 130, align: 'right' },
  { key: 'sourceArea', title: '来源地', dataIndex: 'sourceArea', width: 100, ellipsis: true },
  { key: 'domesticForeign', title: '内外资', dataIndex: 'domesticForeign', width: 70, align: 'center' },
  { key: 'industryCategory', title: '产业类别', dataIndex: 'industryCategory', width: 80, align: 'center' },
  { key: 'industryType', title: '行业类别', dataIndex: 'industryType', width: 160, ellipsis: true },
  { key: 'secondaryIndustryCategory', title: '次要行业类别', dataIndex: 'secondaryIndustryCategory', width: 140, ellipsis: true },
  { key: 'investorEntity', title: '投资主体', dataIndex: 'investorEntity', width: 180, ellipsis: true },
  { key: 'dockingDate', title: '对接时间', dataIndex: 'dockingDate', width: 105, align: 'center' },
  { key: 'investAmount', title: '计划投资总额(亿元)', dataIndex: 'investAmount', width: 145, align: 'right', sorter: true },
  { key: 'enterpriseCategory', title: '企业类别', dataIndex: 'enterpriseCategory', width: 150, ellipsis: true },
  { key: 'isStock', title: '是否存量企业', dataIndex: 'isStock', width: 100, align: 'center' },
  { key: 'registeredCapitalAmount', title: '注册资本(亿元)', dataIndex: 'registeredCapitalAmount', width: 120, align: 'right' },
  { key: 'isEnclave', title: '是否飞地园区', dataIndex: 'isEnclave', width: 100, align: 'center' },
  { key: 'isOverflow', title: '是否产业外溢', dataIndex: 'isOverflow', width: 100, align: 'center' },
  { key: 'chushangType', title: '楚商类型', dataIndex: 'chushangType', width: 110, align: 'center' },
  { key: 'projectDesc', title: '项目简介', dataIndex: 'projectDesc', width: 260, ellipsis: true },
  { key: 'reportTime', title: '申报时间', dataIndex: 'reportTime', width: 110, align: 'center' },
  { key: 'action', title: '操作', dataIndex: 'action', width: 180, fixed: 'right', align: 'center', required: true },
]

// 默认显示的列
const DEFAULT_VISIBLE_KEYS = ALL_COLUMNS.map(c => c.key)

export default function Zaitan() {
  const navigate = useNavigate()
  const { role, isSponsor, myDeptKey } = useViewRole()
  // 订阅移交记录变化（移交后菜单/列表同步刷新）
  const transfers = useTransferStore()

  // 接收方视角下可见项目：分派给我的 ∪ 移交给我的（sponsor 为 null 表示全量）
  const allowedProjectIds = (() => {
    if (isSponsor) return null
    const ids = new Set(['1', ...assignedProjects(myDeptKey)])
    transferStore.getTransfersByDept(myDeptKey).forEach(t => ids.add(String(t.projectId)))
    return ids
  })()
  const [filters, setFilters] = useState({
    projectName: '',
    industryType: undefined,
    category: undefined,
    chushangType: undefined,
    domesticForeign: undefined,
    projectCategory: undefined,
    currentNode: undefined,
    minAmount: undefined,
    maxAmount: undefined,
    dateRange: null,
    ownerUnits: undefined,
    isOverflow: undefined,
    isKeyProject: undefined,
  })
  const [selectedRowKeys, setSelectedRowKeys] = useState([])
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10 })
  const [visibleColumnKeys, setVisibleColumnKeys] = useState(DEFAULT_VISIBLE_KEYS)
  const [columnPopoverOpen, setColumnPopoverOpen] = useState(false)

  // 列表弹窗状态
  const [progressForm] = Form.useForm()
  const [progressModalVisible, setProgressModalVisible] = useState(false)
  const [progressLoading, setProgressLoading] = useState(false)
  const [currentProject, setCurrentProject] = useState(null)
  const [decisionModalVisible, setDecisionModalVisible] = useState(false)
  const [editModalVisible, setEditModalVisible] = useState(false)
  const [assignModalVisible, setAssignModalVisible] = useState(false)
  const [zhuanQianyueVisible, setZhuanQianyueVisible] = useState(false)
  const [transferVisible, setTransferVisible] = useState(false)
  const [tuikuVisible, setTuikuVisible] = useState(false)
  const [tuikuReason, setTuikuReason] = useState('')

  // ===== 新增在谈项目 + 批量导入 =====
  const [addForm] = Form.useForm()
  const [addModalVisible, setAddModalVisible] = useState(false)
  const [addLoading, setAddLoading] = useState(false)
  const [extraRows, setExtraRows] = useState(() => [...negotiations]) // 页面态新增行（置顶展示）
  const [warnVisible, setWarnVisible] = useState(false)
  const [warnHits, setWarnHits] = useState([])
  const [warnValues, setWarnValues] = useState(null) // 暂存的表单值（「仍要提交」时使用）
  const [upgradeHint, setUpgradeHint] = useState('') // 命中谋划库项目时的升阶建议文案
  const [importVisible, setImportVisible] = useState(false)
  const imported = useImported()

  // 批量导入成功行（无冲突）：置顶进入在谈列表；冲突行已由 ImportModal 转入研判池（Yanpan 消费）
  const importedRows = useMemo(
    () => (imported?.stage === 'zaitan' ? imported.successProjects : []),
    [imported],
  )

  const data = useMemo(() => {
    return [...importedRows, ...extraRows, ...mockData.zaitan].map((item, idx) => {
      const projectCategory = item['项目分类'] || ['政策类', '投资类', '供地类', '其他'][idx % 4]
      return {
        key: item.id,
        index: idx + 1,
        districtProjectCode: item['区级项目编码'] || DISTRICT_CODE_SEEDS[idx % DISTRICT_CODE_SEEDS.length],
        reporter: item['申报人'] || '-',
        projectStatus: item['项目状态'] || '在谈',
        projectName: item['项目名称'] || '-',
        sourceArea: item['来源地'] || '-',
        domesticForeign: item['内外资'] || '-',
        industryCategory: item['产业类别'] || '-',
        industryType: item['行业类别'] || '-',
        projectDesc: item['项目简介'] || '-',
        investorEntity: item['投资主体'] || '-',
        signSubject: getSignSubject(item),
        investAmount: item['投资金额（亿元）'] || 0,
        reportTime: item['申报时间'] || '-',
        isEnclave: item['是否飞地园区'] || '否',
        isKeyProject: item['是否重点在谈项目'],
        isOverflow: item['是否产业外溢'] || (idx % 2 === 0 ? '是' : '否'),
        // ===== 在谈字段（存量行按行号轮转补种子，保证演示有值）=====
        projectCategory,
        // 需投资金额：仅投资类项目有值
        needInvestAmount: projectCategory === '投资类' ? [1.2, 2.5, 0.8, 3.2][idx % 4] : undefined,
        secondaryIndustryCategory: ['生物医药', '智能机器人', '先进半导体', '高端医疗器械'][idx % 4],
        dockingDate: item['对接时间'] || ['2026-05-08', '2026-05-12', '2026-04-20', '2026-05-06'][idx % 4],
        enterpriseCategory: item['企业类别'] || ['国家级高新技术企业', '国家级专精特新', '中国500强', '金种子'][idx % 4],
        isStock: '否',
        registeredCapitalAmount: item['注册资本'] || [0.1, 0.5, 0.08, 0.2][idx % 4],
        chushangType: item['楚商类型'] || ['湖北籍企业家', '武汉校友', '非楚商', '泛楚商'][idx % 4],
        ...negotiationUnits(item, mockData.zaitan.indexOf(item)),
        // 当前节点：根据项目分类和投资额获取节点序列，按idx模拟当前推进节点
        currentNode: (() => {
          const nodes = getDecisionNodes(projectCategory, item['投资金额（亿元）'] || 0)
          if (!nodes || nodes.length === 0) return '不涉及'
          // 按idx模拟推进进度
          const step = idx % nodes.length
          return nodes[step].label
        })(),
      }
    })
  }, [importedRows, extraRows, transfers])

  // ===== 新增在谈项目（判重：谋划库 + 在谈库，命中弹 DuplicateWarningModal）=====
  const handleAddProject = () => {
    addForm.resetFields()
    setAddModalVisible(true)
  }

  // 执行保存（判重通过或确认「仍要提交」后调用）：中文键入库，经 data 统一映射置顶展示
  const doAddSave = async (values) => {
    try {
      setAddLoading(true)
      const newItem = addNegotiation(values, { reporterOrg: '区投促局', reporter: role.userName })
      const districtProjectCode = newItem['区级项目编码']
      setExtraRows(prev => [newItem, ...prev])
      message.success(`在谈项目新增成功，区级项目编码：${districtProjectCode}`)
      setAddModalVisible(false)
      addForm.resetFields()
    } finally {
      setAddLoading(false)
    }
  }

  const handleAddOk = async () => {
    let values
    try {
      values = await addForm.validateFields()
    } catch (e) {
      return // 校验失败，保持弹窗
    }
    const now = new Date()
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
    // 判重库：谋划 + 在谈（含页面新增/导入增量行）；字段口径与转在谈弹窗一致（industryType=产业类别）
    const hits = checkDuplicates({
      projectName: values.projectName,
      investorEntity: values.investorEntity,
      investAmount: values.investAmount,
      industryCategory: values.industryType || '',
      industryType: Array.isArray(values.industryCategory) ? values.industryCategory.join(' / ') : '',
      reporter: role ? role.userName : '',
      reportTime: today,
    }, buildMouhuaZaitanLib([...extraRows, ...importedRows]))
    const strongHits = hits.filter(h => h.level !== 'L4')
    if (strongHits.length > 0) {
      // 命中谋划库项目 → 升阶建议：建议从谋划转入而非重复新增
      setUpgradeHint(
        strongHits.some(h => h.target.stage === '谋划')
          ? '该名称与谋划库项目高度相似，建议从谋划转入而非重复新增（可在谋划列表使用「转在谈」流转本项目）。'
          : '',
      )
      setWarnValues(values)
      setWarnHits(hits)
      setWarnVisible(true)
      return
    }
    if (hits.length > 0) message.warning('检测到弱相似信号（L4），建议核实是否重复')
    await doAddSave(values)
  }

  const handleWarnReturn = () => {
    setWarnVisible(false)
    setWarnHits([])
    setWarnValues(null)
    setUpgradeHint('')
  }

  const handleWarnForce = async () => {
    setWarnVisible(false)
    setWarnHits([])
    setUpgradeHint('')
    const values = warnValues
    setWarnValues(null)
    if (values) await doAddSave(values)
  }

  // ===== 板块概述（实时统计）：让用户一眼掌握在谈库核心信息 =====
  const summary = useMemo(() => {
    const total = data.length
    const investSum = data.reduce((s, r) => s + (Number(r.investAmount) || 0), 0)
    // 产业类别计数（工业/服务业；农业等其余类别不计入）
    const byCat = { 工业: 0, 服务业: 0 }
    // 行业门类计数（行业类别可能为「门类 / 大类」拼接，取门类部分）
    const byType = {}
    // 项目分类计数（投资类/政策类/供地类，其余归入其他）
    const byCls = { 投资类: 0, 政策类: 0, 供地类: 0, 其他: 0 }
    // 优质企业计数（企业类别为国家级高新技术企业/国家级专精特新）
    let quality = 0
    data.forEach((r) => {
      if (byCat[r.industryCategory] !== undefined) byCat[r.industryCategory] += 1
      const gate = String(r.industryType || '').split(' / ')[0]
      if (gate && gate !== '-') byType[gate] = (byType[gate] || 0) + 1
      byCls[byCls[r.projectCategory] !== undefined ? r.projectCategory : '其他'] += 1
      const ent = String(r.enterpriseCategory || '')
      if (ent.includes('国家级高新技术企业') || ent.includes('国家级专精特新')) quality += 1
    })
    const topList = Object.entries(byType).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    return { total, investSum, byCat, topList, byCls, quality }
  }, [data])

  const pctOf = (n) => (summary.total ? Math.round((n / summary.total) * 100) : 0)
  const catText = ['工业', '服务业'].filter((c) => summary.byCat[c] > 0)
    .map((c) => <span key={c}>{c}项目{hl(summary.byCat[c])}个</span>)
    .reduce((acc, item, i) => (i === 0 ? [item] : [...acc, '，', item]), [])
  const clsText = ['投资类', '政策类', '供地类', '其他']
    .map((k) => <span key={k}>{k} {hl(summary.byCls[k])}个</span>)
    .reduce((acc, item, i) => (i === 0 ? [item] : [...acc, '、', item]), [])

  const summaryNode = summary.total === 0 ? null : (
    <AiSummaryBar>
      当前在谈项目{hl(summary.total)}个，投资总额{hl(`${summary.investSum.toFixed(1)} 亿元`)}；其中{catText}。
      {summary.topList.length > 0 && (
        <span>按产业分布，占比最高为 {summary.topList[0][0]} {hl(`${summary.topList[0][1]}个（${pctOf(summary.topList[0][1])}%）`)}。</span>
      )}
      <span>按项目分类，{clsText}；其中国家级高企/专精特新等优质企业 {hl(summary.quality)}家。</span>
    </AiSummaryBar>
  )

  const filteredData = useMemo(() => {
    return data.filter(r => {
      // 接收方视角：只展示分派给自己的项目
      if (allowedProjectIds && !allowedProjectIds.has(String(r.key))) return false
      if (!matchesProjectKeyword(filters.projectName, r.projectName, r.investorEntity, r.signSubject)) return false
      if (filters.industryType && r.industryType !== filters.industryType) return false
      if (filters.category && r.industryCategory !== filters.category) return false
      if (filters.domesticForeign && r.domesticForeign !== filters.domesticForeign) return false
      if (filters.projectCategory && r.projectCategory !== filters.projectCategory) return false
      if (filters.currentNode && r.currentNode !== filters.currentNode) return false
      if (filters.isKeyProject && r.isKeyProject !== filters.isKeyProject) return false
      if (filters.isOverflow && r.isOverflow !== filters.isOverflow) return false
      if (Array.isArray(filters.ownerUnits) && filters.ownerUnits.length > 0) {
        if (!filters.ownerUnits.some(unit => r.ownerUnits.includes(unit))) return false
      }
      const amt = Number(r.investAmount) || 0
      if (filters.minAmount !== undefined && filters.minAmount !== '' && amt < Number(filters.minAmount)) return false
      if (filters.maxAmount !== undefined && filters.maxAmount !== '' && amt > Number(filters.maxAmount)) return false
      return true
    })
  }, [data, filters, allowedProjectIds])

  // 分页数据
  const pageData = useMemo(() => {
    const start = (pagination.current - 1) * pagination.pageSize
    return filteredData.slice(start, start + pagination.pageSize)
  }, [filteredData, pagination])

  // 当页投资总额（按分页数据计算）
  const pageInvest = pageData.reduce((sum, r) => sum + (Number(r.investAmount) || 0), 0)
  const filteredInvest = filteredData.reduce((sum, r) => sum + (Number(r.investAmount) || 0), 0)

  const industryTypeOptions = [...new Set(data.map(r => r.industryType).filter(v => v && v !== '-'))].map(v => ({ label: v, value: v }))
  const industryCategoryOptions = [...new Set(data.map(r => r.industryCategory).filter(v => v && v !== '-'))].map(v => ({ label: v, value: v }))

  const handleSearch = () => {
    message.success('查询完成')
    setPagination(p => ({ ...p, current: 1 }))
  }

  const handleReset = () => {
    setFilters({
      projectName: '', industryType: undefined, category: undefined,
      chushangType: undefined, domesticForeign: undefined, projectCategory: undefined,
      minAmount: undefined, maxAmount: undefined, dateRange: null,
      ownerUnits: undefined, isOverflow: undefined, isKeyProject: undefined,
    })
  }

  // 是否显示更新决策节点入口
  const canUpdateDecision = (record) => {
    if (record.projectCategory === '政策类' || record.projectCategory === '供地类') return true
    if (record.projectCategory === '投资类' && Number(record.investAmount) > 0.5) return true
    return false
  }

  const getMoreMenuItems = (record) => {
    if (!isSponsor) {
      // 接收方视角：只能查看详情（从项目名称或详情入口进入），更多菜单不提供操作
      return [
        { key: 'view', icon: <EyeOutlined />, label: '查看详情' },
      ]
    }
    const items = [
      { key: 'report', icon: <FileTextOutlined />, label: '进展汇报' },
      { key: 'edit', icon: <EditOutlined />, label: '编辑' },
      { key: 'assign', icon: <SendOutlined />, label: '分派' },
    ]
    // 移交：仅发起方、且该项目未移交过（仅支持一次）
    if (!transferStore.hasTransferred(record.key)) {
      items.push({ key: 'transfer', icon: <SwapOutlined />, label: '移交' })
    }
    if (canUpdateDecision(record)) {
      items.push({ key: 'decision', icon: <SettingOutlined />, label: '更新决策节点' })
    }
    items.push({ key: 'stop', icon: <PauseCircleOutlined />, label: '标记退库', danger: true })
    return items
  }

  const handleMoreClick = (e, record) => {
    setCurrentProject(record)
    if (e.key === 'view') {
      navigate(`/project/zaitan/detail/${record.key}`)
    } else if (e.key === 'stop') {
      setTuikuReason('')
      setTuikuVisible(true)
    } else if (e.key === 'report') {
      progressForm.resetFields()
      setProgressModalVisible(true)
    } else if (e.key === 'decision') {
      setDecisionModalVisible(true)
    } else if (e.key === 'edit') {
      setEditModalVisible(true)
    } else if (e.key === 'assign') {
      setAssignModalVisible(true)
    } else if (e.key === 'transfer') {
      setTransferVisible(true)
    }
  }

  const handleAssignOk = (values) => {
    const targets = createAssignments(values)
    saveAssignments(currentProject.key, [...targets, ...projectAssignments(currentProject.key)])
    setExtraRows(prev => [...prev])
    setAssignModalVisible(false)
    setCurrentProject(null)
    targets.forEach(t => {
      msgStore.addMessage({
        toDeptKey: t.toDeptKey,
        title: '【协作任务分派】',
        content: `您有一条来自"市投促局"的"${currentProject?.projectName || ''}"协作配合任务，请及时查看并跟进处理。`,
        projectId: String(currentProject?.key || ''),
        projectName: currentProject?.projectName || '',
        type: 'assign',
      })
    })
    message.success(`已成功分派给 ${targets.length} 个单位`)
  }

  const exportProjects = () => {
    if (!filteredData.length) return message.info('当前无数据可导出')
    const progress = activityStore.getAll().filter(a => a.stage === 'zaitan' && a.type === 'progress')
    const rows = filteredData.map(row => {
      const latest = progress.find(a => String(a.projectId) === String(row.key))
      return {
        区级项目编码: row.districtProjectCode, 项目名称: row.projectName, 申报人: row.reporter,
        当前责任人: row.ownerNames.join('、'), 协同单位: row.coUnits.join('、'), 当前责任单位: row.ownerUnits.join('、'),
        招商小组: row.owners.map(o => o.group).filter(Boolean).join('、'),
        是否重点在谈项目: row.isKeyProject, 投资主体: row.investorEntity, '计划投资总额(亿元)': row.investAmount,
        项目简介: row.projectDesc, 最新进展: latest?.summary || '', 进展时间: latest?.time || '',
      }
    })
    const book = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(book, XLSX.utils.json_to_sheet(rows), '跟踪洽谈')
    XLSX.writeFile(book, '跟踪洽谈项目.xlsx')
  }

  const handleProgressOk = async () => {
    try {
      const { content } = await progressForm.validateFields()
      activityStore.addActivity({ stage: 'zaitan', projectId: currentProject.key, projectName: currentProject.projectName, type: 'progress', summary: content })
      setProgressLoading(true)
      message.success('进展汇报已提交（demo示意）')
      setProgressModalVisible(false)
      progressForm.resetFields()
    } catch (e) {
      // validation
    } finally {
      setProgressLoading(false)
    }
  }

  const handleDecisionOk = () => {
    setDecisionModalVisible(false)
    setCurrentProject(null)
    message.success('决策节点已更新（demo示意）')
  }

  const handleEditOk = (values) => {
    saveCoUnits(currentProject.key, values.coUnits)
    setExtraRows(prev => [...prev])
    setEditModalVisible(false)
    setCurrentProject(null)
  }

  const selectCommon = { allowClear: true, style: { width: '100%' } }

  const actionLinkStyle = { color: '#1677ff', display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 14, cursor: 'pointer' }

  // 渲染单元格
  const renderCell = (col, record) => {
    const v = record[col.dataIndex]
    if (col.dataIndex === 'reporter') {
      return <div style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{v}</div>
    }
    if (col.dataIndex === 'projectName') {
      return (
        <Tooltip title={v}>
          <span style={{ color: '#1677ff', cursor: 'pointer' }} onClick={() => navigate(`/project/zaitan/detail/${record.key}`)}>{v}</span>
        </Tooltip>
      )
    }
    if (col.dataIndex === 'chushangType') {
      return v === '-' || v === '' || v === undefined ? <span style={{ color: '#bfbfbf' }}>-</span> : v
    }
    if (col.dataIndex === 'projectDesc') {
      return <Tooltip title={v} placement="topLeft" overlayStyle={{ maxWidth: 480 }}><span>{v}</span></Tooltip>
    }
    if (col.dataIndex === 'investAmount') {
      return <span style={{ fontWeight: 600 }}>{Number(v).toFixed(2)}</span>
    }
    if (col.dataIndex === 'needInvestAmount') {
      // 需投资金额：非投资类项目无值显示 '-'
      return v === undefined || v === null || v === ''
        ? <span style={{ color: '#bfbfbf' }}>-</span>
        : <span style={{ fontWeight: 600 }}>{Number(v).toFixed(2)}</span>
    }
    if (col.dataIndex === 'registeredCapitalAmount') {
      return v === undefined || v === null || v === ''
        ? <span style={{ color: '#bfbfbf' }}>-</span>
        : Number(v).toFixed(2)
    }
    if (col.dataIndex === 'ownerNames' || col.dataIndex === 'coUnits') {
      return v?.join('、') || '-'
    }
    if (col.dataIndex === 'action') {
      return (
        <Space size={0} split={<Divider type="vertical" style={{ margin: '0 6px', borderColor: '#d9d9d9' }} />}>
          <span style={actionLinkStyle} onClick={() => navigate(`/project/zaitan/detail/${record.key}`)}>
            <EyeOutlined /> 详情
          </span>
          {isSponsor && (
            <>
              <span style={actionLinkStyle} onClick={() => {
                setCurrentProject(record)
                Modal.confirm({
                  title: '转签约',
                  content: `确定将项目「${record.projectName}」推进至签约阶段吗？需要补充签约阶段必填字段信息。`,
                  okText: '去补充信息', cancelText: '取消',
                  onOk: () => setZhuanQianyueVisible(true),
                })
              }}>
                <EditOutlined /> 签约
              </span>
              <Dropdown menu={{ items: getMoreMenuItems(record), onClick: (e) => handleMoreClick(e, record) }} trigger={['click']}>
                <span style={actionLinkStyle} onClick={(e) => e.preventDefault()}>
                  <MoreOutlined />
                </span>
              </Dropdown>
            </>
          )}
        </Space>
      )
    }
    return v
  }

  // 根据visibleColumnKeys构建显示列
  const columns = useMemo(() => {
    return ALL_COLUMNS
      .filter(c => visibleColumnKeys.includes(c.key))
      .map(c => {
        const col = { ...c }
        col.render = (_, record) => renderCell(c, record)
        return col
      })
  }, [visibleColumnKeys])

  // 表头管理Popover内容
  const columnPopoverContent = (
    <div style={{ width: 200, maxHeight: 360, overflowY: 'auto' }}>
      <div style={{ marginBottom: 8, fontWeight: 600, fontSize: 13, color: '#666' }}>列显示设置</div>
      <Checkbox.Group
        style={{ display: 'flex', flexDirection: 'column', gap: 6 }}
        value={visibleColumnKeys}
        onChange={(keys) => {
          // 确保必选列始终选中
          const requiredKeys = ALL_COLUMNS.filter(c => c.required).map(c => c.key)
          const merged = [...new Set([...keys, ...requiredKeys])]
          setVisibleColumnKeys(merged)
        }}
      >
        {ALL_COLUMNS.map(c => (
          <Checkbox key={c.key} value={c.key} disabled={c.required} style={{ fontSize: 13 }}>
            {c.title}
          </Checkbox>
        ))}
      </Checkbox.Group>
      <Divider style={{ margin: '8px 0' }} />
      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
        <Button type="link" size="small" style={{ padding: 0 }} onClick={() => setVisibleColumnKeys(DEFAULT_VISIBLE_KEYS)}>
          重置默认
        </Button>
        <Button type="link" size="small" style={{ padding: 0 }} onClick={() => {
          const optional = ALL_COLUMNS.filter(c => !c.required).map(c => c.key)
          setVisibleColumnKeys([...visibleColumnKeys.filter(k => ALL_COLUMNS.find(c => c.key === k)?.required), ...optional])
        }}>
          全选
        </Button>
      </div>
    </div>
  )

  return (
    <div className="page-container">
      {summaryNode}
      {/* 筛选区域 */}
      <FilterBar actions={<>
        <Button type="primary" icon={<SearchOutlined />} onClick={handleSearch}>
          搜索
        </Button>
        {isSponsor && (
          <Button icon={<ExportOutlined />} onClick={exportProjects}>
            导出
          </Button>
        )}
        <Button icon={<ReloadOutlined />} onClick={handleReset}>
          重置
        </Button>
      </>}>
        <Input placeholder={PROJECT_SEARCH_PLACEHOLDER}
          prefix={<SearchOutlined style={{ color: '#bfbfbf' }} />}
          value={filters.projectName} allowClear
          onChange={e => {
            setFilters({ ...filters, projectName: e.target.value })
            setPagination(p => ({ ...p, current: 1 }))
          }}
          onPressEnter={handleSearch}
        />
        <Select placeholder="项目分类" {...selectCommon}
          value={filters.projectCategory} onChange={(v) => setFilters({ ...filters, projectCategory: v, currentNode: undefined })}
          options={['政策类', '投资类', '供地类', '其他'].map(v => ({ label: v, value: v }))} />
        <Select placeholder="当前节点" {...selectCommon}
          value={filters.currentNode} onChange={(v) => setFilters({ ...filters, currentNode: v })}
          options={['国企投决会', '投委会', '常务会', '供地会', '不涉及'].map(v => ({ label: v, value: v }))} />
        <Select placeholder="产业类别" {...selectCommon}
          value={filters.category} onChange={(v) => setFilters({ ...filters, category: v })}
          options={industryCategoryOptions} />
        <Select placeholder="行业类别" {...selectCommon}
          value={filters.industryType} onChange={(v) => setFilters({ ...filters, industryType: v })}
          options={industryTypeOptions} />
        <div className="filter-amount">
          <span style={{ color: '#595959' }}>投资额(亿)</span>
          <InputNumber aria-label="投资下限（亿元）" placeholder="最低" style={{ width: '100%' }}
            value={filters.minAmount} onChange={(v) => setFilters({ ...filters, minAmount: v })}
            min={0} precision={2} />
          <span style={{ color: '#bfbfbf' }}>--</span>
          <InputNumber aria-label="投资上限（亿元）" placeholder="最高" style={{ width: '100%' }}
            value={filters.maxAmount} onChange={(v) => setFilters({ ...filters, maxAmount: v })}
            min={0} precision={2} />
        </div>
        <RangePicker value={filters.dateRange}
          onChange={(v) => setFilters({ ...filters, dateRange: v })} />
        <Select
          mode="multiple"
          placeholder="当前责任单位"
          value={filters.ownerUnits}
          onChange={(v) => setFilters({ ...filters, ownerUnits: v })}
          options={ownerFilter.options}
          allowClear
          showSearch
          maxTagCount="responsive"
        />
        <Select placeholder="楚商类型" {...selectCommon}
          value={filters.chushangType} onChange={(v) => setFilters({ ...filters, chushangType: v })}
          options={['湖北籍企业家', '武汉校友', '非楚商', '泛楚商'].map(v => ({ label: v, value: v }))} />
        <Select placeholder="内外资" {...selectCommon}
          value={filters.domesticForeign} onChange={(v) => setFilters({ ...filters, domesticForeign: v })}
          options={[{ label: '内资', value: '内资' }, { label: '外资', value: '外资' }]} />
        <Select placeholder="是否产业外溢" {...selectCommon}
          value={filters.isOverflow} onChange={(v) => setFilters({ ...filters, isOverflow: v })}
          options={[{ label: '是', value: '是' }, { label: '否', value: '否' }]} />
        <Select placeholder="是否重点在谈项目" {...selectCommon}
          value={filters.isKeyProject} onChange={(v) => setFilters({ ...filters, isKeyProject: v })}
          options={[{ label: '是', value: '是' }, { label: '否', value: '否' }]} />
      </FilterBar>

      {/* 表格区域 */}
      <div className="table-card">
        {/* 工具栏：左侧统计数据，右侧操作按钮 */}
        <div className="table-toolbar">
          <div className="table-toolbar-left" style={{ fontSize: 14, color: '#666' }}>
            共 <span style={{ color: '#1677ff', fontWeight: 600, fontSize: 16, margin: '0 4px' }}>{filteredData.length}</span> 个项目
            <span style={{ color: '#d9d9d9', margin: '0 16px' }}>|</span>
            当页投资额：<span style={{ color: '#1677ff', fontWeight: 600, fontSize: 16, margin: '0 4px' }}>{pageInvest.toFixed(1)} 亿元</span>
            <span style={{ color: '#d9d9d9', margin: '0 16px' }}>|</span>
            筛选投资总额：<span style={{ color: '#1677ff', fontWeight: 600, fontSize: 16, margin: '0 4px' }}>{filteredInvest.toFixed(1)} 亿元</span>
            {selectedRowKeys.length > 0 && (
              <span style={{ color: '#1677ff', fontSize: 13, marginLeft: 16 }}>已选 {selectedRowKeys.length} 项</span>
            )}
          </div>
          <Space size={8}>
            {isSponsor && (
              <Button type="primary" icon={<PlusOutlined />} onClick={handleAddProject}>新增在谈项目</Button>
            )}
            {isSponsor && (
              <Button icon={<ImportOutlined />} onClick={() => setImportVisible(true)}>导入</Button>
            )}
            <Tooltip title="搜索">
              <Button type="text" icon={<SearchOutlined />} />
            </Tooltip>
            <Tooltip title="刷新">
              <Button type="text" icon={<ReloadOutlined />} onClick={() => window.location.reload()} />
            </Tooltip>
            <Popover
              content={columnPopoverContent}
              title={null}
              trigger="click"
              placement="bottomRight"
              open={columnPopoverOpen}
              onOpenChange={setColumnPopoverOpen}
            >
              <Tooltip title="表头管理">
                <Button type="text" icon={<SettingOutlined />} />
              </Tooltip>
            </Popover>
          </Space>
        </div>

        <Table
          columns={columns}
          dataSource={pageData}
          rowKey="key"
          scroll={{ x: 3540 }}
          sticky={{ offsetHeader: 0 }}
          size="middle"
          rowSelection={{
            selectedRowKeys,
            onChange: setSelectedRowKeys,
            columnWidth: 40,
          }}
          pagination={{
            ...pagination,
            total: filteredData.length,
            showSizeChanger: true,
            showQuickJumper: true,
            pageSizeOptions: ['10', '20', '50'],
            showTotal: (total) => `共 ${total} 条`,
            onChange: (page, pageSize) => setPagination({ current: page, pageSize }),
          }}
        />
      </div>

      {/* 列表页弹窗：进展汇报 */}
      <Modal
        title={`进展汇报 - ${currentProject?.projectName || ''}`}
        open={progressModalVisible}
        onOk={handleProgressOk}
        onCancel={() => { setProgressModalVisible(false); progressForm.resetFields() }}
        confirmLoading={progressLoading}
        okText="提交"
        cancelText="取消"
        width={600}
        destroyOnClose
      >
        <Form form={progressForm} layout="vertical" requiredMark={true} style={{ marginTop: 16 }}>
          <Form.Item
            label="进展内容"
            name="content"
            rules={[{ required: true, message: '请输入进展内容' }, { max: 500, message: '进展内容不超过500个字符' }]}
          >
            <Input.TextArea rows={6} placeholder="请输入进展内容，最多500字" maxLength={500} showCount />
          </Form.Item>
        </Form>
      </Modal>

      {/* 列表页弹窗：更新决策节点 */}
      <UpdateDecisionModal
        key={`list-decision-${decisionModalVisible}`}
        open={decisionModalVisible}
        onCancel={() => { setDecisionModalVisible(false); setCurrentProject(null) }}
        onOk={handleDecisionOk}
        projectCategory={currentProject?.projectCategory}
        investAmount={currentProject?.investAmount}
        initialPassedNodes={{}}
      />

      {/* 列表页弹窗：编辑在谈项目 */}
      <ZaitanEditModal
        key={`list-edit-${editModalVisible}`}
        open={editModalVisible}
        onCancel={() => { setEditModalVisible(false); setCurrentProject(null) }}
        onOk={handleEditOk}
        projectData={currentProject}
      />

      {/* 列表页弹窗：分派 */}
      <AssignModal
        key={`list-assign-${assignModalVisible}`}
        open={assignModalVisible}
        projectName={currentProject?.projectName}
        onCancel={() => { setAssignModalVisible(false); setCurrentProject(null) }}
        onOk={handleAssignOk}
      />

      {/* 列表页弹窗：移交至园区 */}
      <TransferZaitanModal
        key={`list-transfer-${transferVisible}`}
        open={transferVisible}
        projectData={currentProject}
        onCancel={() => { setTransferVisible(false); setCurrentProject(null) }}
        onOk={() => { setTransferVisible(false); setCurrentProject(null) }}
      />

      {/* 列表页弹窗：转签约 */}
      <ZhuanQianyueModal
        key={`list-zhuanqianyue-${zhuanQianyueVisible}`}
        open={zhuanQianyueVisible}
        projectData={currentProject}
        onCancel={() => { setZhuanQianyueVisible(false); setCurrentProject(null) }}
        onOk={values => {
          signProject(currentProject, values)
          message.success('转签约成功！项目已进入签约阶段（演示）')
          setZhuanQianyueVisible(false)
          setCurrentProject(null)
        }}
      />

      {/* 列表页弹窗：退库确认 */}
      <Modal
        title={
          <span style={{ color: '#d4380d' }}>
            <ExclamationCircleOutlined style={{ marginRight: 8 }} />
            确认退库
          </span>
        }
        open={tuikuVisible}
        onCancel={() => { setTuikuVisible(false); setTuikuReason('') }}
        okText="确认退库"
        cancelText="取消"
        okButtonProps={{ danger: true }}
        onOk={() => {
          message.success('已标记为退库')
          setTuikuVisible(false)
          setTuikuReason('')
        }}
      >
        <div style={{ marginBottom: 16 }}>
          确定将项目「<strong>{currentProject?.projectName}</strong>」标记为退库吗？退库后不可恢复。
        </div>
        <div style={{ marginBottom: 20 }}>
          <div style={{ fontSize: 13, color: '#595959', marginBottom: 6 }}>
            退库说明 <span style={{ color: '#bfbfbf' }}>（非必填，最多500字）</span>
          </div>
          <Input.TextArea
            value={tuikuReason}
            onChange={(e) => setTuikuReason(e.target.value)}
            placeholder="请输入退库原因（非必填）"
            maxLength={500}
            showCount
            rows={4}
          />
        </div>
      </Modal>

      {/* 新增在谈项目：判重命中弹 DuplicateWarningModal（命中谋划库附升阶建议） */}
      <Modal
        title="新增在谈项目"
        open={addModalVisible}
        onCancel={() => { setAddModalVisible(false); addForm.resetFields() }}
        onOk={handleAddOk}
        okText="提交"
        cancelText="取消"
        confirmLoading={addLoading}
        width={960}
        destroyOnClose
      >
        <Form form={addForm} labelCol={{ span: 8 }} wrapperCol={{ span: 16 }}>
          {/* 表单字段共用定义：与「谋划转在谈」弹窗完全一致（ZaitanFormFields），新增时不预填任何承接内容 */}
          <ZaitanFormFields form={addForm} />
        </Form>
      </Modal>

      {/* 新增判重提示：L1 阻断 / L2 L3 可仍要提交；命中谋划库项目时显示升阶建议 */}
      <DuplicateWarningModal
        open={warnVisible}
        hits={warnHits}
        contextTitle="新增在谈项目"
        upgradeHint={upgradeHint}
        onReturn={handleWarnReturn}
        onForce={handleWarnForce}
        onCloseAll={() => { setAddModalVisible(false); setWarnVisible(false); setWarnValues(null); setUpgradeHint('') }}
      />

      {/* 批量导入（在谈）：三步演示导入，冲突行转入研判池（Yanpan 消费），无冲突行置顶入库 */}
      <ImportModal
        open={importVisible}
        stage="zaitan"
        stageLabel="在谈"
        onCancel={() => setImportVisible(false)}
      />
    </div>
  )
}
