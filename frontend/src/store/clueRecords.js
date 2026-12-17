import { useState } from 'react'
import { creatorOwner } from './owners'

// 分派时记录操作人，退回时不能取正在操作的接收人。
export function assignClue(values, time) {
  const { group, unit, name } = creatorOwner()
  return {
    status: '跟进中', owner: values.lead, time, remark: values.remark || '',
    assigner: `${group || unit}·${name}`,
  }
}

// 退回后仍有责任人，但需重新分派才能转在谈。
export function canTransferClue(record) {
  return record?.status === '跟进中' && !!record.owner && !record.converted
}

export function returnClue(record) {
  if (record?.status !== '跟进中') return record
  return { status: '待分派', owner: record.assigner }
}

// 同一线索的列表、详情和转在谈共用本次演示会话中的分派结果，按活动隔离。
const seeds = {
  'rc-clue-1': { status: '跟进中', assigner: '办公室·张建国', owner: '李俊', time: '2026-11-06 09:40', remark: '重点线索，请优先跟进' },
  'rc-clue-3': { status: '跟进中', assigner: '办公室·张建国', owner: '光谷生物城', time: '2026-11-13 15:20', remark: '' },
  'rc-clue-4': { status: '无效', owner: '', time: '2026-11-10 11:05', reason: '企业明确表示近期无投资计划' },
  'zs-clue-1': { status: '跟进中', assigner: '办公室·张建国', owner: '李俊', time: '2026-11-05 10:30', remark: '重点项目，请优先跟进' },
  'zs-clue-3': { status: '跟进中', assigner: '办公室·张建国', owner: '光谷生物城', time: '2026-11-08 14:20', remark: '' },
  'zs-clue-4': { status: '无效', owner: '人工智能组·余萌', time: '2026-11-02 09:10', reason: '企业明确表示近期无投资计划' },
  'zhuwai-1': { status: '跟进中', assigner: '办公室·张建国', owner: '半导体组·容伟', time: '2026-11-05 10:30', remark: '重点项目，请优先跟进' },
  'zhuwai-3': { status: '跟进中', assigner: '办公室·张建国', owner: '生命健康组·黄琳', time: '2026-11-08 14:20', remark: '' },
  'zhuwai-4': { status: '无效', owner: '化合物半导体组·周玲玲', time: '2026-11-02 09:10', reason: '企业明确表示近期无投资计划' },
}
const records = new Map()

export function useClueRecords(scope) {
  const [rows, setRows] = useState(() => records.get(scope) || seeds)
  function update(change) {
    const next = change(records.get(scope) || seeds)
    records.set(scope, next)
    setRows(next)
  }
  return [rows, update]
}

export function useClueRecord(scope, id) {
  const [rows, update] = useClueRecords(scope)
  return [rows[id] || null, change => update(prev => ({
    ...prev,
    [id]: typeof change === 'function' ? change(prev[id]) : change,
  }))]
}

// 通过列表新增、导入的线索需在详情页使用同一条记录。
const extraRows = new Map()
export function useExtraClues(scope) {
  const [rows, setRows] = useState(() => extraRows.get(scope) || [])
  return [rows, change => {
    const next = change(extraRows.get(scope) || [])
    extraRows.set(scope, next)
    setRows(next)
  }]
}
export function findExtraClue(scope, key) {
  return extraRows.get(scope)?.find(row => row.key === key)
}
