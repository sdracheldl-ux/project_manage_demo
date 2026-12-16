import { Button, Form, Input, Radio, Space, Tag } from 'antd'
import { MinusCircleOutlined, PlusOutlined } from '@ant-design/icons'

const policyLists = [['specials', '重大专项'], ['benefits', '普惠政策']]
const layout = { labelCol: { span: 4 }, wrapperCol: { span: 20 } }

export function PolicyTags({ types }) {
  return types?.length ? <Space wrap size={4}>{types.map(t => <Tag color="blue" key={t}>{t}</Tag>)}</Space> : '-'
}

// 三项合并校验，“否”也是有效回答，但不生成一企一策标签。
async function validatePolicy({ getFieldValue }, onePolicy) {
  if (['是', '否'].includes(onePolicy)) return
  if (policyLists.some(([field]) => getFieldValue(field)?.some(value => value?.trim()))) return
  throw new Error('请至少填写一项落地政策信息')
}

export default function LandingPolicyFields({ form }) {
  const specials = Form.useWatch('specials', form) || []
  const benefits = Form.useWatch('benefits', form) || []
  const nameCol = { flex: '0 0 96px', display: 'flex', alignItems: 'center', fontWeight: 500, color: 'rgba(0,0,0,0.88)' }

  return (
    <Form.Item {...layout} label="落地政策" required>
      <div style={{
        width: '100%', display: 'flex', flexDirection: 'column', gap: 10,
        background: '#fafafa', border: '1px solid #f0f0f0', borderRadius: 8, padding: '12px 16px',
      }}>
        {/* 一企一策：是/否 */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, minHeight: 32 }}>
          <span style={nameCol}>一企一策</span>
          <Form.Item name="onePolicy" noStyle
            dependencies={['specials', 'benefits', ...specials.map((_, i) => ['specials', i]), ...benefits.map((_, i) => ['benefits', i])]}
            rules={[{ validator: (_, value) => validatePolicy(form, value) }]}>
            <Radio.Group aria-label="一企一策" options={['是', '否']} />
          </Form.Item>
        </div>

        {policyLists.map(([field, label]) => (
          <Form.List key={field} name={field} initialValue={['']}>
            {(fields, { add, remove }) => (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {fields.map(({ key, name, ...rest }, idx) => (
                  <div key={key} style={{ display: 'flex', alignItems: 'center', gap: 12, minHeight: 32 }}>
                    {idx === 0 ? <span style={nameCol}>{label}</span> : <span style={nameCol} />}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flex: 1, minWidth: 0 }}>
                      <Form.Item {...rest} name={name} wrapperCol={{ span: 24 }} style={{ flex: 1, marginBottom: 0 }}>
                        <Input placeholder={`请输入${label}名称，可添加多条`} allowClear />
                      </Form.Item>
                      <Button type="text" aria-label={`删除第${idx + 1}条${label}`} danger
                        style={{ visibility: fields.length > 1 ? 'visible' : 'hidden' }}
                        icon={<MinusCircleOutlined />} onClick={() => remove(name)} />
                    </div>
                  </div>
                ))}
                <div style={{ paddingLeft: 108 }}>
                  <Button type="link" style={{ padding: 0 }} icon={<PlusOutlined />} onClick={() => add('')}>添加{label}</Button>
                </div>
              </div>
            )}
          </Form.List>
        ))}
      </div>
    </Form.Item>
  )
}
