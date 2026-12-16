import { useState } from 'react'
import { Button, Card, Form, Input, InputNumber, Modal, Popconfirm, Result, Space, Table, Tag, message } from 'antd'
import { PlusOutlined } from '@ant-design/icons'
import { useViewRole } from '../../store/viewStore'
import { saveSpecial, usePolicies, usePolicyAccess } from '../../store/policies'

export default function Policy() {
  const { role } = useViewRole()
  const can = usePolicyAccess(role)
  const { items } = usePolicies()
  const [form] = Form.useForm()
  const [editing, setEditing] = useState(null)
  if (!can('view')) return <Result status="403" title="暂无政策配置权限" />

  function open(row) {
    const initial = row || { sort: Math.max(0, ...items.map(p => p.sort)) + 1 }
    setEditing(initial)
    form.resetFields()
    form.setFieldsValue(initial)
  }
  function save(values) {
    if (!can(editing.id ? 'edit' : 'create')) return
    const name = values.name.trim()
    if (items.some(p => p.id !== editing.id && p.name === name)) {
      form.setFields([{ name: 'name', errors: ['该专项名称已存在，请勿重复添加'] }])
      return
    }
    saveSpecial({ ...values, name, enabled: editing.enabled ?? true }, role, editing.id ? editing : null)
    setEditing(null)
    message.success('重大专项已保存')
  }
  const columns = [
    { title: '排序', dataIndex: 'sort', width: 72, align: 'center' },
    { title: '政策名称', dataIndex: 'name', width: 240 },
    { title: '政策类别', render: () => '重大专项', width: 110 },
    { title: '状态', dataIndex: 'enabled', width: 100, render: enabled =>
      <Tag color={enabled ? 'success' : 'default'}>{enabled ? '已启用' : '已停用'}</Tag> },
    { title: '更新人', dataIndex: 'operator', width: 110 },
    { title: '更新时间', dataIndex: 'time', width: 175 },
    ...(can('edit') || can('toggle') ? [{
      title: '操作', width: 136, fixed: 'right', render: (_, row) => {
        const action = row.enabled ? '停用' : '启用'
        return <Space>
          {can('edit') && <Button type="link" size="small" onClick={() => open(row)}>编辑</Button>}
          {can('toggle') && <Popconfirm title={`确定${action}「${row.name}」？`}
            description={row.enabled ? '停用后不可新选，历史项目仍保留该专项。' : '启用后填报人可选择该专项。'}
            okText={action} cancelText="取消" onConfirm={() => {
              saveSpecial({ enabled: !row.enabled }, role, row, true)
              message.success('已' + action)
            }}>
            <Button type="link" size="small" danger={row.enabled}>{action}</Button>
          </Popconfirm>}
        </Space>
      },
    }] : []),
  ]
  return (
    <Card title="政策配置" extra={can('create') && <Button type="primary" icon={<PlusOutlined />} onClick={() => open()}>新增政策</Button>}>
      <Table columns={columns} dataSource={items} rowKey="id" scroll={{ x: 945 }} pagination={{ hideOnSinglePage: true }} />
      <Modal title={editing?.id ? '编辑政策' : '新增政策'} open={!!editing} forceRender
        onCancel={() => setEditing(null)} onOk={() => form.submit()} okText="保存" cancelText="取消">
        <Form form={form} layout="vertical" onFinish={save}>
          <Form.Item label="政策类别"><Input disabled value="重大专项" /></Form.Item>
          <Form.Item name="name" label="政策名称" rules={[{ required: true, whitespace: true, message: '请输入专项名称' }]}>
            <Input placeholder="请输入专项名称" />
          </Form.Item>
          <Form.Item name="sort" label="排序" rules={[{ required: true, message: '请输入排序值' }]} extra="数值越小越靠前。新增专项保存后默认启用。">
            <InputNumber min={0} precision={0} />
          </Form.Item>
        </Form>
      </Modal>
    </Card>
  )
}
