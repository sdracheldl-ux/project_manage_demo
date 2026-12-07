import { useState, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { Tag, Drawer, Select, Button } from 'antd'
import { EyeOutlined, EditOutlined, LeftOutlined, RightOutlined } from '@ant-design/icons'
import dayjs from 'dayjs'
import {
  getCurrentWeekInfo, getWeekInfo, getAllWeeklyReports, buildWeeklyTitle,
  summarize, WEEKLY_UNITS,
} from '../utils/weeklyReportStore'
import { sectionTitleStyle } from '../constants/uiStyles'

const muted = '#bfbfbf'

/** 生成周切换下拉选项（当前周往前 12 周，倒序） */
function buildWeekOptions() {
  return Array.from({ length: 12 }, (_, i) => {
    const info = getWeekInfo(dayjs().subtract(7 * i, 'day'))
    return { value: info.weekKey, label: `${info.year}年第${info.weekIndex}周（${info.rangeLabel}）`, info }
  })
}

/** 驻外周报页：周切换 + 汇报统计卡片（仅 3 个驻外小组，卡片视图即全量） */
export default function WeeklyReport() {
  const navigate = useNavigate()
  const currentWeek = getCurrentWeekInfo()
  const [tick, setTick] = useState(0)
  const [weekKey, setWeekKey] = useState(currentWeek.weekKey)
  const [viewRecord, setViewRecord] = useState(null)

  const weekOptions = useMemo(buildWeekOptions, [])
  const isCurrentWeek = weekKey === currentWeek.weekKey

  const all = useMemo(() => getAllWeeklyReports(), [tick])
  const weekRecords = useMemo(
    () => all.filter((r) => r.weekKey === weekKey),
    [all, weekKey]
  )
  const submitted = weekRecords.length
  const unsubmitted = WEEKLY_UNITS.length - submitted
  const weekIdx = weekOptions.findIndex((w) => w.value === weekKey)

  /** 汇报统计卡片：每单位一张卡，标记所选周是否提交 */
  const cardsTab = (
    <div className="zw-unit-card-grid">
      {WEEKLY_UNITS.map((unit) => {
        const record = weekRecords.find((r) => r.unitName === unit)
        return (
          <div key={unit} className={`zw-unit-card${record ? ' submitted' : ''}`}>
            {/* 头部：单位名 + 状态标签 */}
            <div className="zw-unit-card-head">
              <div className="zw-unit-card-name">{unit}</div>
              {record
                ? <Tag color="success" className="zw-unit-card-tag">已提交</Tag>
                : <Tag className="zw-unit-card-tag unsubmitted">未提交</Tag>}
            </div>
            {record ? (
              <>
                {/* 摘要：本周重点工作（两行截断） */}
                <div className="zw-unit-card-summary">
                  {summarize(record.thisWeekWork) || <span style={{ color: '#bfbfbf' }}>（无内容）</span>}
                </div>
                {/* 底部：期号/保存时间 + 查看/编辑按钮（历史周报也可编辑） */}
                <div className="zw-unit-card-foot">
                  <span className="zw-unit-card-meta">
                    {record.year}年第{record.issueNo}期 · {dayjs(record.savedAt).format('MM-DD HH:mm')}
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                    <Button
                      type="link"
                      size="small"
                      icon={<EditOutlined />}
                      className="zw-unit-card-view"
                      onClick={() => navigate(`/overseas/weekly/edit/${record.id}`)}
                    >
                      编辑
                    </Button>
                    <Button
                      type="link"
                      size="small"
                      icon={<EyeOutlined />}
                      className="zw-unit-card-view"
                      onClick={() => setViewRecord(record)}
                    >
                      查看
                    </Button>
                  </span>
                </div>
              </>
            ) : (
              <div className="zw-unit-card-summary empty">
                {isCurrentWeek ? '本周周报尚未提交' : '该周周报未提交'}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )

  return (
    <div className="page-container">
      {/* ===== 周切换 + 汇报统计条 ===== */}
      <div className="table-card" style={{ padding: '14px 16px', marginBottom: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
        {/* 左：统计 */}
        <div style={{ fontSize: 14, color: '#595959', display: 'flex', alignItems: 'center', gap: 16 }}>
          <span>应报 <b style={{ color: '#262626' }}>{WEEKLY_UNITS.length}</b> 份</span>
          <span>已报 <b style={{ color: '#52c41a' }}>{submitted}</b> 份</span>
          <span>未报 <b style={{ color: unsubmitted > 0 && isCurrentWeek ? '#fa8c16' : muted }}>{unsubmitted}</b> 份</span>
        </div>
        {/* 右：周切换 */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Button
            type="text"
            icon={<LeftOutlined />}
            disabled={weekIdx >= weekOptions.length - 1}
            onClick={() => setWeekKey(weekOptions[weekIdx + 1].value)}
          />
          <Select
            value={weekKey}
            onChange={setWeekKey}
            options={weekOptions.map(({ value, label }) => ({ value, label }))}
            style={{ width: 300 }}
          />
          <Button
            type="text"
            icon={<RightOutlined />}
            disabled={weekIdx <= 0}
            onClick={() => setWeekKey(weekOptions[weekIdx - 1].value)}
          />
        </div>
      </div>

      {/* ===== 汇报统计卡片 ===== */}
      {/* 「填写周报」绝对定位右上角，不占卡片行内空间 */}
      <div className="table-card" style={{ position: 'relative', padding: '8px 16px 16px' }}>
        <Button
          type="primary"
          icon={<EditOutlined />}
          style={{ position: 'absolute', top: 14, right: 16, zIndex: 1 }}
          onClick={() => navigate('/overseas/weekly/edit')}
        >
          填写周报
        </Button>
        <div style={{ fontSize: 15, fontWeight: 600, color: '#262626', padding: '10px 0 12px' }}>
          汇报统计{isCurrentWeek && unsubmitted > 0 && <span className="zw-tab-badge">{unsubmitted}</span>}
        </div>
        {cardsTab}
      </div>

      {/* 周报查看抽屉（只读） */}
      <Drawer
        open={!!viewRecord}
        onClose={() => setViewRecord(null)}
        width={720}
        title={viewRecord ? (
          <span style={{ fontSize: 15 }}>
            {buildWeeklyTitle(viewRecord)}
            {viewRecord.weekKey === currentWeek.weekKey && <Tag color="blue" style={{ margin: '0 0 0 8px' }}>本周</Tag>}
          </span>
        ) : null}
      >
        {viewRecord && (
          <>
            <div style={sectionTitleStyle}>本周重点工作</div>
            <div className="zw-weekly-view" dangerouslySetInnerHTML={{ __html: viewRecord.thisWeekWork }} />
            <div style={{ ...sectionTitleStyle, marginTop: 24 }}>下周主要工作</div>
            <div className="zw-weekly-view" dangerouslySetInnerHTML={{ __html: viewRecord.nextWeekWork }} />
            <div style={{ marginTop: 32, fontSize: 12, color: '#8c8c8c' }}>
              汇报单位：{viewRecord.unitName}
              <span style={{ margin: '0 12px', color: '#d9d9d9' }}>|</span>
              最近保存：{dayjs(viewRecord.savedAt).format('YYYY-MM-DD HH:mm:ss')}
            </div>
          </>
        )}
      </Drawer>
    </div>
  )
}
