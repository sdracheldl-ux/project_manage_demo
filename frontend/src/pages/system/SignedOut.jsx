import { Button, Result } from 'antd'
import { useNavigate } from 'react-router-dom'

export default function SignedOut() {
  const navigate = useNavigate()
  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', background: '#f0f2f5' }}>
      <Result status="success" title="已退出演示" subTitle="当前为 Demo 演示环境" extra={<Button type="primary" onClick={() => navigate('/', { replace: true })}>返回演示</Button>} />
    </div>
  )
}
