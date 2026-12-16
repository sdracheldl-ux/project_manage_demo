import { Button, Checkbox, Form, Input, Radio, Select, Space, Tag } from 'antd'
import { MinusCircleOutlined, PlusOutlined } from '@ant-design/icons'
import { specialOptions, usePolicies } from '../store/policies'

const layout = { labelCol: { span: 4 }, wrapperCol: { span: 20 } }

export function PolicyTags({ types }) {
  return types?.length ? <Space wrap size={4}>{types.map(t => <Tag color="blue" key={t}>{t}</Tag>)}</Space> : '-'
}

/**
 * 落地政策（三类可多选）——卡片式竖排布局：
 * - 行1 一企一策：是/否 单选，恒可操作；
 * - 行2 重大专项：勾选后从已启用专项列表中选择（必选其一）；
 * - 行3 普惠政策：勾选后手动填写政策名称，可添加多条。
 * 名称列固定宽对齐；未勾选时展示灰色引导提示。字段名与校验口径保持不变。
 */
export default function LandingPolicyFields({ form, initialId }) {
  const { items } = usePolicies()
  const types = Form.useWatch('policyTypes', form) || []
  const active = specialOptions(items)
  const old = items.find(p => p.id === initialId && !p.enabled)
  const nameCol = { flex: '0 0 96px', display: 'flex', alignItems: 'center', fontWeight: 500, color: 'rgba(0,0,0,0.88)' }
  const hint = { fontSize: 12, color: '#bfbfbf', lineHeight: '32px' }

  return (
    <Form.Item {...layout} label="落地政策">
      <Form.Item name="policyTypes" noStyle>
        <Checkbox.Group style={{
          width: '100%', display: 'flex', flexDirection: 'column', gap: 10,
          background: '#fafafa', border: '1px solid #f0f0f0', borderRadius: 8, padding: '12px 16px',
        }}>
          <div style={{ fontSize: 12, color: '#999', lineHeight: '20px' }}>
            三类政策可多选：一企一策按“是/否”选择；重大专项勾选后从列表选择；普惠政策勾选后手动填写
          </div>

          {/* 一企一策：是/否 */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, minHeight: 32 }}>
            <span style={nameCol}>一企一策</span>
            <Form.Item name="onePolicy" noStyle>
              <Radio.Group aria-label="一企一策" options={['是', '否']} />
            </Form.Item>
          </div>

          {/* 重大专项：勾选后必选其一 */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, minHeight: 32 }}>
            <Checkbox value="重大专项" style={{ flex: '0 0 96px', lineHeight: '32px', fontWeight: 500 }}>重大专项</Checkbox>
            {types.includes('重大专项') ? (
              <Form.Item name="specialId" style={{ flex: 1, minWidth: 0, marginBottom: 0 }} wrapperCol={{ span: 24 }}
                rules={[{ required: true, message: '请选择重大专项' }]}>
                <Select showSearch optionFilterProp="label" placeholder="请选择重大专项（必选）"
                  options={active} notFoundContent="暂无匹配的已启用专项"
                  labelRender={({ value, label }) => old && value === old.id ? old.name + '（已停用）' : label} />
              </Form.Item>
            ) : (
              <span style={hint}>勾选后从已启用专项中选择</span>
            )}
          </div>

          {/* 普惠政策：勾选后手动填写，可多条 */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, minHeight: 32 }}>
              <Checkbox value="普惠政策" style={{ flex: '0 0 96px', lineHeight: '32px', fontWeight: 500 }}>普惠政策</Checkbox>
              {!types.includes('普惠政策') && <span style={hint}>勾选后填写政策名称，可添加多条</span>}
            </div>
            {types.includes('普惠政策') && (
              <Form.List name="benefits" initialValue={['']}>
                {(fields, { add, remove }) => (
                  <div style={{ paddingLeft: 108, display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {fields.map(({ key, name, ...rest }) => (
                      <div key={key} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        <Form.Item {...rest} name={name} wrapperCol={{ span: 24 }} style={{ flex: 1, marginBottom: 0 }}
                          rules={[{ required: true, whitespace: true, message: '请填写普惠政策名称' }]}>
                          <Input placeholder="请输入普惠政策名称（必填）" allowClear />
                        </Form.Item>
                        {fields.length > 1 && <Button type="text" danger icon={<MinusCircleOutlined />} onClick={() => remove(name)}>删除</Button>}
                      </div>
                    ))}
                    <Button type="link" style={{ padding: 0, alignSelf: 'flex-start' }} icon={<PlusOutlined />} onClick={() => add('')}>添加普惠政策</Button>
                  </div>
                )}
              </Form.List>
            )}
          </div>
        </Checkbox.Group>
      </Form.Item>
    </Form.Item>
  )
}
