export const PROJECT_SEARCH_PLACEHOLDER = '项目/投资/签约主体名称'

export function getSignSubject(row) {
  return row?.signSubject || row?.['签约主体(洽谈主体)'] || row?.['签约主体']
}

export function matchesProjectKeyword(keyword, ...names) {
  const query = keyword?.trim().toLowerCase()
  return !query || names.some(name =>
    name && name !== '-' && name !== '—' && String(name).toLowerCase().includes(query)
  )
}
