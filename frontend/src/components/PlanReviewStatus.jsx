import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { LoadingOutlined, CheckCircleFilled, ExclamationCircleFilled, RightOutlined, CloseOutlined, CloseCircleFilled } from '@ant-design/icons'
import { dismiss } from '../store/planReview'
import './PlanReviewStatus.css'

const icons = {running:LoadingOutlined,confirm:ExclamationCircleFilled,done:CheckCircleFilled,failed:CloseCircleFilled}
const phases = ['解析文件','格式校验','判重检测','写入数据']
const action = {running:'查看进度',confirm:'去确认',failed:'去处理',done:'查看详情'}

export function reviewLabel(t) {
  if (t.state==='failed') return '研判失败'
  if (t.state==='running') return t.kind==='file'?phases[t.step]+'中':'研判中'
  if (t.state==='confirm') return '研判完成 · 待确认'
  if (t.issue) return '导入完成 · 有异常'
  return t.kind==='file'?'导入完成':'已入库'
}

export default function PlanReviewStatus({task,onOpen}) {
  const [slot,setSlot]=useState(null)
  useEffect(()=>{setSlot(document.getElementById('plan-review-slot'))},[])
  if (!slot||!task) return null
  const tone=task.issue?'confirm':task.state
  const Icon=icons[tone]
  return createPortal(<div className="plan-statuses" aria-live="polite">
    <div className={'plan-single '+tone}>
      <button type="button" className={'plan-status '+tone} onClick={()=>onOpen(task)}>
        <Icon/><span className="plan-kind">{task.kind==='manual'?'手动新增':'批量导入'}</span>
        <span className="plan-text">{reviewLabel(task)}</span>
        <span className="plan-link">{action[task.state]}</span><RightOutlined/>
      </button>
      {task.state==='done' && <button type="button" className="plan-hide"
        aria-label="关闭已完成的提示" title="关闭已完成的提示" onClick={()=>dismiss(task)}><CloseOutlined/></button>}
    </div>
  </div>,slot)
}
