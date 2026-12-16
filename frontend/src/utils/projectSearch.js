export function matchesProjectOrInvestor(keyword, ...names) {
  const query = keyword?.trim().toLowerCase()
  return !query || names.some(name =>
    name && name !== '-' && name !== '—' && String(name).toLowerCase().includes(query)
  )
}
