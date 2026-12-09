import { useMemo, useState } from 'react'
import { Button, DatePicker, Drawer } from 'antd'
import { CalendarOutlined, FilterOutlined } from '@ant-design/icons'
import ReactECharts from 'echarts-for-react'
import dayjs from 'dayjs'
import { CLUE_DATASET } from '../mock/clueStatsData'
import {
  filterClues, funnelStats, sourceBreakdown, teamRanking,
  activityTop, industryDistribution, areaDistribution,
} from '../utils/clueStats'
import { fieldYm, fmtMoney } from '../utils/projectStats'
import './DashboardClueH5.css'

const BLUE = '#1677ff'
const GREEN = '#52c41a'
const SOURCE_COLORS = ['#722ed1', BLUE, '#13c2c2']
const MONTHS = CLUE_DATASET.map((clue) => fieldYm(clue, 'reportTime')).filter(Boolean).sort()
const ALL_RANGE = { start: MONTHS[0], end: MONTHS[MONTHS.length - 1] }
const QUICK_RANGES = [
  { key: 'prevMonth', label: '上月' },
  { key: 'thisMonth', label: '本月' },
  { key: 'ytd', label: '今年至今' },
  { key: 'h1', label: '上半年' },
  { key: 'all', label: '全部' },
]

function quickRange(key) {
  const now = dayjs()
  if (key === 'thisMonth') return { start: now.format('YYYY-MM'), end: now.format('YYYY-MM') }
  if (key === 'prevMonth') {
    const month = now.subtract(1, 'month').format('YYYY-MM')
    return { start: month, end: month }
  }
  if (key === 'ytd') return { start: `${now.year()}-01`, end: now.format('YYYY-MM') }
  if (key === 'h1') return { start: `${now.year()}-01`, end: `${now.year()}-06` }
  return { ...ALL_RANGE }
}

function Section({ title, description, children }) {
  return (
    <section className="h5-clue-card" aria-label={title}>
      <h2 className="h5-clue-title">{title}</h2>
      {description && <p className="h5-clue-description">{description}</p>}
      {children}
    </section>
  )
}

function EmptyState({ children = '区间内暂无新增线索' }) {
  return <div className="h5-clue-empty" role="status">{children}</div>
}

// 用完整名称和两行数值替代窄屏下拥挤的双系列纵向柱图。
function Ranking({ rows, nameKey = 'name', emptyText }) {
  const max = Math.max(1, ...rows.map((row) => row.count))
  if (!rows.some((row) => row.count > 0)) return <EmptyState>{emptyText}</EmptyState>
  return (
    <ol className="h5-clue-ranking">
      {rows.map((row, index) => (
        <li key={row[nameKey]}>
          <div className="h5-clue-rank-heading">
            <span className={`h5-clue-rank-number h5-clue-rank-${index + 1}`}>{index + 1}</span>
            <span>{row[nameKey]}</span>
          </div>
          <div className="h5-clue-rank-bars">
            {[
              { label: '线索数', value: row.count, unit: '条', color: BLUE },
              { label: '累计转在谈', value: row.converted, unit: '个', color: GREEN },
            ].map((metric) => (
              <div className="h5-clue-bar-row" key={metric.label}>
                <span>{metric.label}</span>
                <div className="h5-clue-track" aria-hidden="true">
                  <div style={{ width: `${metric.value / max * 100}%`, background: metric.color }} />
                </div>
                <strong>{metric.value}<small>{metric.unit}</small></strong>
              </div>
            ))}
          </div>
        </li>
      ))}
    </ol>
  )
}

function Distribution({ rows, color }) {
  const max = Math.max(1, ...rows.map((row) => row.value))
  if (!rows.length) return <EmptyState />
  return (
    <ol className="h5-clue-distribution">
      {rows.map((row) => (
        <li key={row.name}>
          <div><span>{row.name}</span><strong>{row.value}<small>条</small></strong></div>
          <div className="h5-clue-track" aria-hidden="true">
            <div style={{ width: `${row.value / max * 100}%`, background: color }} />
          </div>
        </li>
      ))}
    </ol>
  )
}

function Funnel({ stats }) {
  const stages = [
    { name: '新增线索', value: stats.total, unit: '条' },
    { name: '有效线索', value: stats.valid, unit: '条' },
    { name: '累计转在谈', value: stats.converted, unit: '个' },
    { name: '签约', value: stats.signed, unit: '个' },
    { name: '落地', value: stats.landed, unit: '个' },
  ]
  const option = {
    color: [BLUE, '#4096ff', '#69b1ff', GREEN, '#fa8c16'],
    tooltip: { trigger: 'item', triggerOn: 'click', confine: true, formatter: (p) => `${p.name}：${p.value} ${p.data.unit}` },
    series: [{
      type: 'funnel', left: '4%', width: '92%', top: 8, bottom: 8,
      minSize: '32%', maxSize: '100%', sort: 'none', gap: 4,
      label: { position: 'inside', formatter: (p) => `${p.name}  ${p.value} ${p.data.unit}`, color: '#fff', fontSize: 13 },
      itemStyle: { borderWidth: 0 },
      data: stages,
    }],
  }
  return <ReactECharts option={option} notMerge style={{ height: 258 }} aria-label={stages.map((s) => `${s.name}${s.value}${s.unit}`).join('，')} />
}

export default function DashboardClueH5() {
  const [type, setType] = useState('全部')
  const [range, setRange] = useState({ ...ALL_RANGE })
  const [quickKey, setQuickKey] = useState('all')
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [draft, setDraft] = useState({ ...ALL_RANGE })
  const [draftQuickKey, setDraftQuickKey] = useState('all')
  const [error, setError] = useState('')

  // 与 Web 共用数据和计算函数；类型筛选仅作用于漏斗卡。
  const periodList = useMemo(() => filterClues(CLUE_DATASET, { dateRange: [range.start, range.end] }), [range])
  const funnelList = useMemo(() => filterClues(periodList, { types: type === '全部' ? [] : [type] }), [periodList, type])
  const funnel = useMemo(() => funnelStats(funnelList), [funnelList])
  const sources = useMemo(() => sourceBreakdown(periodList), [periodList])
  const teams = useMemo(() => teamRanking(periodList), [periodList])
  const activities = useMemo(() => activityTop(periodList, 3), [periodList])
  const industries = useMemo(() => industryDistribution(periodList), [periodList])
  const areas = useMemo(() => areaDistribution(periodList), [periodList])
  const isEmpty = !funnelList.length

  const openFilters = () => {
    setDraft({ ...range })
    setDraftQuickKey(quickKey)
    setError('')
    setDrawerOpen(true)
  }
  const chooseQuick = (key) => {
    setDraft(quickRange(key))
    setDraftQuickKey(key)
    setError('')
  }
  const applyFilters = () => {
    if (!draft.start || !draft.end) {
      setError('请选择起始年月和结束年月')
      return
    }
    if (draft.start > draft.end) {
      setError('起始年月不能晚于结束年月')
      return
    }
    setRange({ ...draft })
    setQuickKey(draftQuickKey)
    setDrawerOpen(false)
  }

  const rateRows = [
    { label: '线索→在谈率', desc: `累计转在谈 ${funnel.converted} 个 / 新增线索 ${funnel.total} 条`, value: funnel.rates.toZaitan },
    { label: '线索→签约率', desc: `签约 ${funnel.signed} 个 / 有效线索 ${funnel.valid} 条`, value: funnel.rates.toQianyue },
    { label: '线索→落地率', desc: `落地 ${funnel.landed} 个 / 有效线索 ${funnel.valid} 条`, value: funnel.rates.toLuodi },
  ]
  const sourceOption = {
    color: SOURCE_COLORS,
    tooltip: { trigger: 'item', triggerOn: 'click', confine: true, formatter: '{b}：{c} 条（{d}%）' },
    title: {
      text: String(periodList.length), subtext: '新增线索 / 条', left: 'center', top: '35%', itemGap: 6,
      textStyle: { fontSize: 30, fontWeight: 700, color: '#262626' },
      subtextStyle: { fontSize: 12, color: '#8c8c8c' },
    },
    series: [{
      type: 'pie', radius: ['66%', '86%'], center: ['50%', '50%'],
      label: { show: false }, itemStyle: { borderColor: '#fff', borderWidth: 3, borderRadius: 4 },
      data: sources.map((row) => ({ name: row.type, value: row.count })),
    }],
  }

  return (
    <div className="h5-clue">
      <button className="h5-clue-filter" onClick={openFilters} aria-label="筛选线索统计区间">
        <CalendarOutlined />
        <span><strong>统计区间{quickKey === 'all' ? ' · 全部' : ''}</strong><span>{range.start} 至 {range.end}</span></span>
        <span className="h5-clue-filter-action"><FilterOutlined />筛选</span>
      </button>

      <Section title="线索转化漏斗" description="统计区间内新增线索的后续转化情况">
        <div className="h5-clue-types" role="group" aria-label="漏斗线索类型">
          {['全部', '驻外', '活动', '日常'].map((item) => (
            <button key={item} aria-pressed={type === item} onClick={() => setType(item)}>{item}</button>
          ))}
        </div>
        <p className="h5-clue-scope-note">线索类型仅筛选本卡片</p>
        {isEmpty ? <EmptyState>该区间暂无{type === '全部' ? '' : type}新增线索</EmptyState> : <Funnel stats={funnel} />}
        <div className="h5-clue-metrics">
          {rateRows.map((row) => (
            <div className="h5-clue-metric" key={row.label}>
              <div><h3>{row.label}</h3><p>{row.desc}</p></div>
              <strong>{isEmpty ? '--' : row.value.toFixed(1)}{!isEmpty && <small>%</small>}</strong>
            </div>
          ))}
          {[
            { label: '线索转在谈投资额合计', desc: '队列内累计转在谈线索的计划投资额', value: funnel.convertedAmount },
            { label: '线索贡献签约金额', desc: '队列内已转签约线索的签约金额', value: funnel.signedAmount },
          ].map((row) => (
            <div className="h5-clue-metric h5-clue-amount" key={row.label}>
              <div><h3>{row.label}</h3><p>{row.desc}</p></div>
              <strong>{isEmpty ? '--' : fmtMoney(row.value)}{!isEmpty && <small>亿元</small>}</strong>
            </div>
          ))}
        </div>
      </Section>

      <Section title="线索来源类型分析" description="区间内新增线索的来源数量及占比">
        {!periodList.length ? <EmptyState /> : (
          <>
            <ReactECharts option={sourceOption} notMerge style={{ height: 210 }} />
            <ul className="h5-clue-sources">
              {sources.map((row, index) => (
                <li key={row.type}>
                  <span><i style={{ background: SOURCE_COLORS[index] }} />{row.type}线索</span>
                  <strong>{row.count}<small>条</small></strong>
                  <span>{(row.count / periodList.length * 100).toFixed(1)}%</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </Section>

      <Section title="驻外小组排名" description="按区间内新增线索数由高到低排名">
        <Ranking rows={teams} emptyText="区间内暂无驻外新增线索" />
      </Section>
      <Section title="活动线索 TOP3" description="按区间内活动新增线索数取前 3 名">
        <Ranking rows={activities} nameKey="activity" emptyText="区间内暂无活动新增线索" />
      </Section>
      <Section title="产业类别分布 TOP8" description="按区间内新增线索的产业类别计数">
        <Distribution rows={industries} color={BLUE} />
      </Section>
      <Section title="来源地分布 TOP8" description="按区间内新增线索的企业所在城市计数">
        <Distribution rows={areas} color="#13c2c2" />
      </Section>

      <Drawer
        title="统计区间" placement="bottom" open={drawerOpen} onClose={() => setDrawerOpen(false)}
        size="auto" rootClassName="h5-clue-drawer"
        styles={{ section: { borderRadius: '16px 16px 0 0', maxHeight: '90vh' }, body: { padding: '16px 20px' } }}
      >
        <p className="h5-clue-description">按线索申报时间筛选，应用于全部线索统计卡片</p>
        <div className="h5-clue-quick" role="group" aria-label="快捷统计区间">
          {QUICK_RANGES.map((item) => (
            <button key={item.key} aria-pressed={draftQuickKey === item.key} onClick={() => chooseQuick(item.key)}>{item.label}</button>
          ))}
        </div>
        <div className="h5-clue-dates">
          {[
            { key: 'start', label: '起始年月', placement: 'topLeft' },
            { key: 'end', label: '结束年月', placement: 'topRight' },
          ].map((item) => (
            <div key={item.key}>
              <label htmlFor={`h5-clue-${item.key}`}>{item.label}<span> *</span></label>
              <DatePicker
                id={`h5-clue-${item.key}`} picker="month" inputReadOnly allowClear={false}
                value={draft[item.key] ? dayjs(draft[item.key]) : null} placement={item.placement}
                onChange={(date) => {
                  setDraft((prev) => ({ ...prev, [item.key]: date ? date.format('YYYY-MM') : '' }))
                  setDraftQuickKey('')
                  setError('')
                }}
                style={{ width: '100%', height: 44 }}
              />
            </div>
          ))}
        </div>
        {error && <p className="h5-clue-error" role="alert">{error}</p>}
        <div className="h5-clue-filter-buttons">
          <Button size="large" onClick={() => chooseQuick('all')}>重置</Button>
          <Button size="large" type="primary" onClick={applyFilters}>确定</Button>
        </div>
      </Drawer>
    </div>
  )
}
