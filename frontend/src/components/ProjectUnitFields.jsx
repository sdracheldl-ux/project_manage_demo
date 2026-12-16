import { Col, Form, Select } from 'antd'
import { LEAD_UNIT_SELECT_GROUPS, RESPONSIBLE_UNIT_SELECT_GROUPS } from '../constants/projectEnums'

export default function ProjectUnitFields({ assigned = false, readOnly = false }) {
  const common = { showSearch: true, allowClear: true }
  return (
    <>
      <Col span={12}>
        <Form.Item name="leadUnit" label="牵头单位" rules={readOnly ? [] : [{ required: true, message: '请选择牵头单位' }]}>
          <Select {...common} options={LEAD_UNIT_SELECT_GROUPS} disabled={readOnly} placeholder="请选择牵头单位" />
        </Form.Item>
      </Col>
      <Col span={12}>
        <Form.Item name="coUnits" label={assigned || readOnly ? '协同单位' : '协同单位（可多选）'}
          tooltip={assigned ? '根据分派接收单位自动更新' : undefined}>
          <Select {...common} options={RESPONSIBLE_UNIT_SELECT_GROUPS} mode="multiple" disabled={assigned || readOnly}
            placeholder={readOnly ? '暂无协同单位' : '请选择协同单位'} maxTagCount={assigned || readOnly ? undefined : "responsive"} />
        </Form.Item>
      </Col>
    </>
  )
}
