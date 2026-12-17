import { Children, useLayoutEffect, useRef, useState } from 'react'
import { Button } from 'antd'
import { DownOutlined, UpOutlined } from '@ant-design/icons'

const minWidth = 220
const gap = 10
const maxColumns = 6

export default function FilterBar({ children, actions }) {
  const grid = useRef(null)
  const [columns, setColumns] = useState(1)
  const [expanded, setExpanded] = useState(false)
  const fields = Children.toArray(children)
  const overflow = fields.length > columns

  useLayoutEffect(() => {
    const resize = width => {
      const count = Math.floor((width + gap) / (minWidth + gap))
      setColumns(Math.max(1, Math.min(maxColumns, count)))
    }
    resize(grid.current.clientWidth)
    const observer = new ResizeObserver(([entry]) => resize(entry.contentRect.width))
    observer.observe(grid.current)
    return () => observer.disconnect()
  }, [])

  return (
    <div className="filter-bar">
      <div ref={grid} className="filter-grid" style={{
        display: 'grid', gap, gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`,
      }}>
        {expanded ? fields : fields.slice(0, columns)}
      </div>
      <div style={{ marginTop: 12, display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {actions}
        {overflow && (
          <Button type="link" aria-expanded={expanded}
            icon={expanded ? <UpOutlined /> : <DownOutlined />}
            onClick={() => setExpanded(value => !value)}
            style={{ marginLeft: 'auto', paddingInline: 0 }}>
            {expanded ? '收起' : '展开'}
          </Button>
        )}
      </div>
    </div>
  )
}
