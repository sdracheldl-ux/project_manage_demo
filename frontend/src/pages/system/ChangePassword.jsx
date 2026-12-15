import { Button, Card, Form, Input, message } from 'antd'
import { CheckCircleFilled, CloseCircleFilled, LockOutlined } from '@ant-design/icons'

const PASSWORD_REQUIREMENTS = [
  { label: '至少 8 位', test: value => value.length >= 8 },
  { label: '包含小写字母', test: value => /[a-z]/.test(value) },
  { label: '包含大写字母', test: value => /[A-Z]/.test(value) },
  { label: '包含数字', test: value => /[0-9]/.test(value) },
]
const PASSWORD_RULE_MESSAGE = '密码至少8位，且须由大小写字母和数字混合组成'

export default function ChangePassword() {
  const [form] = Form.useForm()
  const newPassword = Form.useWatch('newPassword', form) || ''

  const handleFinish = () => {
    // Demo 仅展示表单校验与反馈，不存储或发送密码。
    form.resetFields()
    message.success('密码修改成功')
  }

  return (
    <div className="page-container">
      <Card
        title={<span><LockOutlined style={{ color: '#1677ff', marginRight: 10 }} />修改密码</span>}
        style={{ maxWidth: 960, margin: '0 auto', borderRadius: 14 }}
        styles={{ header: { textAlign: 'center', minHeight: 82, fontSize: 22 }, body: { padding: '36px clamp(24px, 8vw, 96px)' } }}
      >
        <Form form={form} layout="vertical" onFinish={handleFinish} requiredMark>
          <Form.Item label="原密码" name="oldPassword" rules={[{ required: true, whitespace: true, message: '请输入原密码' }]} style={{ marginBottom: 32 }}>
            <Input.Password size="large" autoComplete="current-password" placeholder="请输入原密码" />
          </Form.Item>
          <Form.Item
            label="新密码" name="newPassword" dependencies={['oldPassword']}
            rules={[
              { required: true, whitespace: true, message: '请输入新密码' },
              { validator(_, value) {
                return !value || PASSWORD_REQUIREMENTS.every(rule => rule.test(value))
                  ? Promise.resolve() : Promise.reject(new Error(PASSWORD_RULE_MESSAGE))
              } },
              ({ getFieldValue }) => ({ validator(_, value) {
                return !value || value !== getFieldValue('oldPassword')
                  ? Promise.resolve() : Promise.reject(new Error('新密码不能与原密码相同'))
              } }),
            ]}
            extra={
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 12px', marginTop: 4, fontSize: 12 }}>
                {PASSWORD_REQUIREMENTS.map(rule => {
                  const passed = rule.test(newPassword)
                  const Icon = passed ? CheckCircleFilled : CloseCircleFilled
                  return <span key={rule.label} style={{ color: passed ? '#52c41a' : '#bfbfbf' }}><Icon style={{ marginRight: 4 }} />{rule.label}</span>
                })}
              </div>
            }
            style={{ marginBottom: 32 }}
          >
            <Input.Password size="large" autoComplete="new-password" placeholder="请输入新密码" />
          </Form.Item>
          <Form.Item
            label="确认新密码" name="confirmPassword" dependencies={['newPassword']}
            rules={[
              { required: true, message: '请再次输入新密码' },
              ({ getFieldValue }) => ({ validator(_, value) {
                return !value || value === getFieldValue('newPassword')
                  ? Promise.resolve() : Promise.reject(new Error('两次输入的新密码不一致'))
              } }),
            ]}
            style={{ marginBottom: 36 }}
          >
            <Input.Password size="large" autoComplete="new-password" placeholder="请再次输入新密码" />
          </Form.Item>
          <Button type="primary" size="large" htmlType="submit" block>确认修改</Button>
        </Form>
      </Card>
    </div>
  )
}
