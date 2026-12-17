// 项目谋划预览专用：任务跟随当前标签页，关闭对话框和切换菜单不清除。
import { useSyncExternalStore } from 'react'
import { importStore } from './viewStore'
import { plans } from './projectUnits'
import { ownerFields } from './owners'
import { generateDistrictCode } from '../constants/projectEnums'
import { buildImportResult } from '../constants/importDemoData'
import { checkDuplicates, buildMouhuaZaitanLib } from '../utils/duplicateCheck'
import dayjs from 'dayjs'

let list = []
let serial = 0
const listeners = new Set()
function subscribe(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}
export const usePlanReviews = () => useSyncExternalStore(subscribe, () => list)
// 互斥范围为当前角色的项目谋划页，同一角色只保留一条任务。
export function currentReview(role) {
  return list.find(t=>t.role===role)
}
function update(job, changes) {
  const active=currentReview(job.role)
  if(active && active!==job) return
  Object.assign(job, changes)
  list = active ? [...list] : [job,...list]
  listeners.forEach(fn => fn())
}
function remove(job) {
  list=list.filter(t=>t!==job)
  listeners.forEach(fn=>fn())
}
export function dismiss(job) {
  if (job?.state==='done') remove(job)
}
export function abandon(job) {
  if (job?.state==='failed') remove(job)
}
function complete(job,patch) {
  update(job,{state:'done',...patch})
}
export function savePlan(job) {
  if (currentReview(job.role)!==job || job.item || job.hits?.every(h => h.level === 'L1') && job.hits.length) return
  const {values:v, owner} = job
  const item = {
    key: 'mouhua-new-'+job.id, index: job.rows.length+1, districtProjectCode:generateDistrictCode(),
    reporter: [owner.unit,owner.name].join(' '), projectStatus:'谋划中', projectName:v.projectName,
    sourceArea:v.sourceRegion?.join(' / ') || '-', industryCategory:v.industryType,
    industryType:v.industryCategory?.join(' / ') || '-', projectDesc:v.projectDescription,
    investAmount:v.investAmount, ...ownerFields([owner]), coUnits:v.coUnits ?? [],
    enterpriseNature:'-', mouhuaSource:'区级自主谋划', reportTime:dayjs().format('YYYY-MM-DD HH:mm'),
    auditStatus:'待审核', _formValues:{...v}
  }
  plans.set(item.key,item)
  complete(job,{item,rows:null})
}
function finishManual(job) {
  const {values:v, owner, rows}=job
  const added=[...plans.values()].filter(p=>p.key.startsWith('mouhua-new-') && !rows.some(r=>r.key===p.key))
  const hits=checkDuplicates({
    projectName:v.projectName, investAmount:v.investAmount, industryCategory:v.industryType || '',
    industryType:v.industryCategory?.join(' / ') || '', reporter:[owner.unit,owner.name].join(' '),
    reportTime:dayjs().format('YYYY-MM-DD')
  },buildMouhuaZaitanLib([...rows,...added]))
  job.hits=hits
  if (hits.length) update(job,{state:'confirm'})
  else savePlan(job)
}
export function submitPlan(values, rows, owner, role, previous, simulateFailure=false) {
  const active=currentReview(role)
  if(previous ? (active!==previous || !['confirm','failed'].includes(previous.state)) : !!active) return false
  const job=previous || {id:++serial,kind:'manual',role,owner}
  update(job,{name:values.projectName,values,rows,hits:[],state:'running',time:dayjs().format('HH:mm:ss')})
  setTimeout(()=>{
    if(simulateFailure) update(job,{state:'failed'})
    else finishManual(job)
  },7000)
  return true
}
export function submitFile(name,role,allSuccess=false) {
  if(currentReview(role.key)) return false
  const job={id:++serial,kind:'file',role:role.key,name,time:dayjs().format('HH:mm:ss')}
  update(job,{state:'running',step:0})
  ;[1200,2600,8300].forEach((ms,i)=>setTimeout(()=>update(job,{step:i+1}),ms))
  setTimeout(()=>{
    const result=buildImportResult({stage:'mouhua',stageLabel:'谋划',importUser:role.deptName+'-'+role.userName,importSource:role.deptName})
    // 仅供演示全部成功的批次。
    if (allSuccess) {
      result.conflicts=[]
      result.skipped=[]
      result.summary={success:result.successProjects.length,duplicate:0,skipped:0,levelCount:{}}
    }
    result.importTime=dayjs().format('YYYY-MM-DD HH:mm:ss')
    result.successProjects.forEach(p=>{p.id+='-'+job.id; p['区级项目编码']=generateDistrictCode()})
    result.conflicts.forEach(c=>{c.id+='-plan-'+job.id;c.importTime=result.importTime})
    const old=importStore.getImported()
    importStore.setImported({...result,
      successProjects:[...result.successProjects,...(old?.stage==='mouhua'?old.successProjects:[])],
      conflicts:[...result.conflicts,...(old?.conflicts || [])]})
    complete(job,{result,issue:!!(result.summary.duplicate || result.summary.skipped)})
  },9700)
  return true
}
