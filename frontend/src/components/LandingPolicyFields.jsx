import { Button, Form, Input, Radio, Select, Space, Tag } from 'antd'
import { MinusCircleOutlined, PlusOutlined } from '@ant-design/icons'
import { specialOptions, usePolicies } from '../store/policies'

const layout = { labelCol: { span: 4 }, wrapperCol: { span: 20 } }

export function PolicyTags({ types }) {
  return types?.length ? <Space wrap size={4}>{types.map(t => <Tag color="blue" key={t}>{t}</Tag>)}</Space> : '-'
}

/**
 * 落地政策（三类选填、直接填值，不用勾选框）：
 * - 一企一策：是/否 单选；- 重大专项：从已启用专项中选择，可不选；- 普惠政策：手动填写，可添加多条。
 * 「落地政策」类型标签不再由勾选产生，保存时由 landingPolicy() 依据 specialId/benefits 是否有值自动派生。
 */
export default function LandingPolicyFields({ form, initialId }) {
  const { items } = usePolicies()
  const active = specialOptions(items)
  const old = items.find(p => p.id === initialId && !p.enabled)
  const nameCol = { flex: '0 0 96px', display: 'flex', alignItems: 'center', fontWeight: 500, color: 'rgba(0,0,0,0.88)' }

  return (
    <Form.Item {...layout} label="落地政策">
      <div style={{
        width: '100%', display: 'flex', flexDirection: 'column', gap: 10,
        background: '#fafafa', border: '1px solid #f0f0f0', borderRadius: 8, padding: '12px 16px',
      }}>
        {/* 一企一策：是/否 */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, minHeight: 32 }}>
          <span style={nameCol}>一企一策</span>
          <Form.Item name="onePolicy" noStyle>
            <Radio.Group aria-label="一企一策" options={['是', '否']} />
          </Form.Item>
        </div>

        {/* 重大专项：选填，直接下拉选择 */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, minHeight: 32 }}>
          <span style={nameCol}>重大专项</span>
          <Form.Item name="specialId" style={{ flex: 1, minWidth: 0, marginBottom: 0 }} wrapperCol={{ span: 24 }}>
            <Select showSearch optionFilterProp="label" allowClear placeholder="请选择重大专项（选填）"
              options={active} notFoundContent="暂无匹配的已启用专项"
              labelRender={({ value, label }) => old && value === old.id ? old.name + '（已停用）' : label} />
          </Form.Item>
        </div>

        {/* 普惠政策：选填，首条与字段名同行，可添加多条 */}
        <Form.List name="benefits" initialValue={['']}>
          {(fields, { add, remove }) => (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {fields.map(({ key, name, ...rest }, idx) => (
                <div key={key} style={{ display: 'flex', alignItems: 'center', gap: 12, minHeight: 32 }}>
                  {idx === 0 ? <span style={nameCol}>普惠政策</span> : <span style={nameCol} />}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1, minWidth: 0 }}>
                    <Form.Item {...rest} name={name} wrapperCol={{ span: 24 }} style={{ flex: 1, marginBottom: 0 }}>
                      <Input placeholder="请输入普惠政策名称（选填，可添加多条）" allowClear />
                    </Form.Item>
                    {fields.length > 1 && (
                      <Button type="text" danger icon={<MinusCircleOutlined />} onClick={() => remove(name)} />
                    )}
                  </div>
                </div>
              ))}
              <div style={{ paddingLeft: 108 }}>
                <Button type="link" style={{ padding: 0 }} icon={<PlusOutlined />} onClick={() => add('')}>添加普惠政策</Button>
              </div>
            </div>
          )}
        </Form.List>
      </div>
    </Form.Item>
  )
}
