import { Col, Form, Select } from 'antd'
import { LEAD_UNIT_SELECT_GROUPS } from '../constants/projectEnums'

export default function ProjectUnitFields({ assigned = false, halfWidth = false }) {
  return (
    <Col span={halfWidth ? 12 : 24}>
      <Form.Item name="coUnits" label={assigned ? '协同单位' : '协同单位（可多选）'}
        {...(!halfWidth && { labelCol: { span: 4 }, wrapperCol: { span: 20 } })}
        tooltip={assigned ? '按项目分派的接收单位自动更新' : undefined}>
        <Select mode="multiple" maxTagCount={halfWidth ? "responsive" : undefined} showSearch allowClear disabled={assigned}
          options={LEAD_UNIT_SELECT_GROUPS} placeholder="请选择协同单位，可多选" />
      </Form.Item>
    </Col>
  )
}
