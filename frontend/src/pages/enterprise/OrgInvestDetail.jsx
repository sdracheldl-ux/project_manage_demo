import { useMemo, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Button, Col, Empty, Row, Segmented, Select, Table, Tag } from 'antd'
import { ArrowLeftOutlined } from '@ant-design/icons'
import { sectionTitleStyle } from '../../constants/uiStyles'
import { INVEST_EVENTS, INVEST_ROUNDS, INVEST_META } from '../../mock/investEventData'
import { KNOWN_COMPANIES, formatAmount, formatSum, byAmountDesc, roundTagColor } from './investShared'

/**
 * 机构投资画像页（热点榜单「活跃投资机构」点击机构名进入）
 * 数据来源：外采「创投市场-投融资事件」+「创投市场-投融资事件-关联投资机构」，
 * 按「投资机构ID」关联聚合该机构全部出手事件（全量历史，不受榜单时间窗/轮次筛选影响）
 * 结构：返回 → 机构概要卡片（统计条） → 出手记录列表（轮次筛选 + 排序 + 展开事件明细）
 */

export default function OrgInvestDetail() {
  const { orgId } = useParams()
  const navigate = useNavigate()
  const [rounds, setRounds] = useState([])
  const [sort, setSort] = useState('时间倒序')

  // 机构维度聚合：按投资机构ID 关联投融资事件（对应外采关联投资机构表 JOIN 事件表，按事件去重）
  const profile = useMemo(() => {
    const events = INVEST_EVENTS.filter((e) => e.investors.some((i) => i.id === orgId))
    if (!events.length) return null
    const name = events[0].investors.find((i) => i.id === orgId)?.name
    const companies = new Set(events.map((e) => e.companyFull))
    const cnySum = events
      .filter((e) => e.amountExact != null && e.currency === '人民币')
      .reduce((s, e) => s + e.amountExact, 0)
    const latest = events.map((e) => e.date).sort().at(-1)
    const roundCount = new Map()
    const regionCount = new Map()
    events.forEach((e) => {
      roundCount.set(e.round, (roundCount.get(e.round) || 0) + 1)
      regionCount.set(e.region, (regionCount.get(e.region) || 0) + 1)
    })
    const topRounds = [...roundCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 2).map(([r]) => r)
    const topRegion = [...regionCount.entries()].sort((a, b) => b[1] - a[1])[0]?.[0]
    return { name, events, companies: companies.size, cnySum, latest, topRounds, topRegion }
  }, [orgId])

  // 出手记录列表：轮次筛选 + 排序（全量历史，默认时间倒序）
  const list = useMemo(() => {
    if (!profile) return []
    const filtered = rounds.length ? profile.events.filter((e) => rounds.includes(e.round)) : profile.events
    return sort === '金额降序' ? [...filtered].sort(byAmountDesc) : [...filtered].sort((a, b) => b.date.localeCompare(a.date))
  }, [profile, rounds, sort])

  const goOrg = (id) => navigate(`/intelligence/enterprise/org/${encodeURIComponent(id)}`)

  // 公司名：在库企业渲染为链接（跳转企业线索洞察详情）
  const companyCell = (evt) =>
    KNOWN_COMPANIES.has(evt.companyFull) ? (
      <a onClick={() => navigate(`/intelligence/enterprise/detail/${encodeURIComponent(evt.companyFull)}`)}>
        {evt.companyShort}
      </a>
    ) : (
      <span>{evt.companyShort}</span>
    )

  if (!profile) {
    return (
      <div className="page-container">
        <Button
          type="text"
          icon={<ArrowLeftOutlined />}
          onClick={() => navigate('/intelligence/enterprise/rankings')}
          style={{ marginLeft: -8, marginBottom: 12 }}
        >
          返回
        </Button>
        <div className="table-card">
          <Empty description="未找到该投资机构" style={{ padding: '48px 0' }} />
        </div>
      </div>
    )
  }

  const columns = [
    { title: '投资日期', dataIndex: 'date', key: 'date', width: 110 },
    {
      title: '融资公司',
      key: 'company',
      width: 160,
      render: (_, evt) => companyCell(evt),
    },
    {
      title: '轮次',
      dataIndex: 'round',
      key: 'round',
      width: 100,
      render: (r) => <Tag color={roundTagColor[r] || 'default'} style={{ margin: 0 }}>{r}</Tag>,
    },
    {
      title: '金额',
      key: 'amount',
      width: 150,
      render: (_, evt) =>
        evt.amountExact != null ? (
          <span style={{ fontWeight: 600 }}>{formatAmount(evt)}</span>
        ) : (
          <span style={{ color: '#8c8c8c' }}>{evt.amountText || '未披露'}</span>
        ),
    },
    {
      title: '估值',
      key: 'valuation',
      width: 110,
      render: (_, evt) => <span style={{ color: '#595959' }}>{evt.valuationText || '-'}</span>,
    },
    { title: '地区', dataIndex: 'region', key: 'region', width: 160 },
  ]

  return (
    <div className="page-container">
      <Button
        type="text"
        icon={<ArrowLeftOutlined />}
        onClick={() => navigate('/intelligence/enterprise/rankings')}
        style={{ marginLeft: -8, marginBottom: 12 }}
      >
        返回
      </Button>

      {/* 机构概要卡片 */}
      <div className="table-card" style={{ padding: '16px 24px' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
          <span style={{ fontSize: 18, fontWeight: 600, color: '#262626' }}>{profile.name}</span>
          <span style={{ fontSize: 12, color: '#bfbfbf' }}>
            数据来源：{INVEST_META.source} · 更新至 {INVEST_META.updateTime} · 展示该机构全部出手记录
          </span>
        </div>
        <div className="inv-stat-bar" style={{ marginTop: 12, marginBottom: 0 }}>
          <span className="inv-stat">
            出手 <span className="inv-stat-num">{profile.events.length}</span> 起
          </span>
          <span className="inv-stat-divider">|</span>
          <span className="inv-stat">
            投资公司 <span className="inv-stat-num">{profile.companies}</span> 家
          </span>
          <span className="inv-stat-divider">|</span>
          <span className="inv-stat">
            累计披露金额 <span className="inv-stat-num">¥{formatSum(profile.cnySum)}</span>（人民币）
          </span>
          <span className="inv-stat-divider">|</span>
          <span className="inv-stat">最近出手 {profile.latest}</span>
          <span className="inv-stat-divider">|</span>
          <span className="inv-stat">偏好轮次：{profile.topRounds.join('、')}</span>
          <span className="inv-stat-divider">|</span>
          <span className="inv-stat">主要地区：{profile.topRegion}</span>
        </div>
      </div>

      {/* 出手记录列表 */}
      <div className="table-card" style={{ padding: '16px 24px 12px', marginTop: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <span style={sectionTitleStyle}>出手记录</span>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Segmented size="small" options={['时间倒序', '金额降序']} value={sort} onChange={setSort} />
            <Select
              mode="multiple"
              allowClear
              size="small"
              placeholder="轮次筛选"
              value={rounds}
              onChange={setRounds}
              options={INVEST_ROUNDS.map((r) => ({ value: r, label: r }))}
              style={{ minWidth: 160 }}
              maxTagCount="responsive"
            />
          </div>
        </div>
        <Table
          size="small"
          rowKey="eventId"
          tableLayout="fixed"
          scroll={{ x: 790 }}
          columns={columns}
          dataSource={list}
          pagination={{ pageSize: 10, showTotal: (t) => `共 ${t} 起` }}
          expandable={{
            expandedRowRender: (e) => (
              <div className="inv-expand">
                <div className="inv-expand-title">{e.title}</div>
                <div className="inv-expand-text">{e.summary}</div>
                <Row gutter={[8, 4]} style={{ marginTop: 8 }}>
                  <Col span={12}><span className="inv-expand-label">融资公司：</span>{e.companyFull}</Col>
                  <Col span={12}><span className="inv-expand-label">轮次：</span>{e.round}</Col>
                  <Col span={12}><span className="inv-expand-label">详细金额：</span>{e.amountExact != null ? formatAmount(e) : '未披露'}</Col>
                  <Col span={12}><span className="inv-expand-label">近似金额：</span>{e.amountText || '-'}</Col>
                  <Col span={12}><span className="inv-expand-label">估值：</span>{e.valuationDetail || e.valuationText || '未披露'}</Col>
                  <Col span={12}><span className="inv-expand-label">股权占比：</span>{e.equityRatio}</Col>
                  <Col span={24}>
                    <span className="inv-expand-label">投资机构：</span>
                    {e.investors.map((i, idx) => (
                      <span key={i.id}>
                        {idx > 0 && '、'}
                        {i.id === orgId ? (
                          <span style={{ fontWeight: 600, color: '#fa541c' }}>{i.name}（本机构）</span>
                        ) : (
                          <a onClick={() => goOrg(i.id)}>{i.name}</a>
                        )}
                      </span>
                    )) || '-'}
                  </Col>
                  <Col span={24}><span className="inv-expand-label">事件ID：</span>{e.eventId}</Col>
                </Row>
              </div>
            ),
            rowExpandable: () => true,
          }}
        />
      </div>
    </div>
  )
}
