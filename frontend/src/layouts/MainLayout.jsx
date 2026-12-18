import { showBusinessConfig, usePolicyAccess } from '../store/policies'
import { PlanReviewCenter } from '../pages/Mouhua'
import { useState, useMemo, useRef } from 'react'
import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import { Layout, Menu, Avatar, Dropdown, Breadcrumb, Badge, message, Button, Segmented, Select } from 'antd'
import {
  ProjectOutlined,
  BarChartOutlined,
  DashboardOutlined,
  SettingOutlined,
  ControlOutlined,
  UserOutlined,
  BellOutlined,
  SearchOutlined,
  AppstoreOutlined,
  TeamOutlined,
  FileTextOutlined,
  WarningOutlined,
  StopOutlined,
  PullRequestOutlined,
  AuditOutlined,
  PieChartOutlined,
  LineChartOutlined,
  UsergroupAddOutlined,
  SafetyCertificateOutlined,
  FileProtectOutlined,
  FieldTimeOutlined,
  NotificationOutlined,
  IdcardOutlined,
  BuildOutlined,
  ApartmentOutlined,
  CompassOutlined,
  ScanOutlined,
  StarOutlined,
  TrophyOutlined,
  GlobalOutlined,
  GiftOutlined,
  AimOutlined,
  FileSearchOutlined,
  LockOutlined,
  PoweroffOutlined,
} from '@ant-design/icons'
import { useViewRole, useMessages } from '../store/viewStore'
import { VIEW_ROLES } from '../constants/assignConfig'

const { Header, Sider, Content } = Layout

const menuItems = [
  {
    key: 'dashboard',
    icon: <DashboardOutlined />,
    label: '统计看板',
    children: [
      { key: '/dashboard/clue', icon: <AimOutlined />, label: '线索统计' },
      { key: '/dashboard/project', icon: <PieChartOutlined />, label: '招商统计' },
      { key: '/dashboard/perf', icon: <TrophyOutlined />, label: '绩效统计' },
    ],
  },
  {
    key: 'clue',
    icon: <AimOutlined />,
    label: '线索管理',
    children: [
      { key: '/project/zhaoshang', icon: <GiftOutlined />, label: '招商活动线索' },
      { key: '/project/daily', icon: <FileSearchOutlined />, label: '日常线索' },
      { key: '/project/zhuwai', icon: <GlobalOutlined />, label: '驻外线索' },
      { key: '/overseas/weekly', icon: <FileTextOutlined />, label: '驻外周报' },
    ],
  },
  {
    key: 'project',
    icon: <ProjectOutlined />,
    label: '项目全生命周期管理',
    children: [
      { key: '/project/mouhua', icon: <AppstoreOutlined />, label: '项目谋划' },
      { key: '/project/zaitan', icon: <TeamOutlined />, label: '跟踪洽谈' },
      { key: '/project/qianyue', icon: <FileTextOutlined />, label: '签约注册' },
      { key: '/project/luodi', icon: <AuditOutlined />, label: '项目落地' },
      { key: '/project/yanpan', icon: <WarningOutlined />, label: '项目重复研判' },
      { key: '/project/tuiku', icon: <StopOutlined />, label: '项目退库' },
    ],
  },
  {
    key: 'intelligence',
    icon: <CompassOutlined />,
    label: '产业情报',
    children: [
      { key: '/intelligence/enterprise', icon: <ScanOutlined />, label: '企业线索洞察' },
      { key: '/intelligence/enterprise/favorites', icon: <StarOutlined />, label: '关注企业' },
      { key: '/intelligence/reports', icon: <FileTextOutlined />, label: '产业研报' },
      { key: '/intelligence/enterprise/rankings', icon: <TrophyOutlined />, label: '热点榜单' },
    ],
  },
  {
    key: 'performance',
    icon: <BarChartOutlined />,
    label: '绩效考核',
    children: [
      { key: '/performance/park', icon: <BuildOutlined />, label: '园区考核' },
      { key: '/performance/soe', icon: <ApartmentOutlined />, label: '国企考核' },
      { key: '/performance/dept', icon: <TeamOutlined />, label: '部门考核' },
    ],
  },
  {
    key: 'system',
    icon: <SettingOutlined />,
    label: '系统管理',
    children: [
      { key: '/system/account', icon: <UsergroupAddOutlined />, label: '账号管理' },
      { key: '/system/role', icon: <SafetyCertificateOutlined />, label: '角色管理' },
      { key: 'business-config', icon: <ControlOutlined />, label: '业务配置', children: [
        { key: '/system/policy', label: '政策配置' },
      ] },
      { key: '/system/log', icon: <FileProtectOutlined />, label: '日志管理' },
      { key: '/system/field', icon: <AppstoreOutlined />, label: '字段管理' },
      { key: '/system/overdue', icon: <FieldTimeOutlined />, label: '超期设置' },
      { key: '/system/notice', icon: <NotificationOutlined />, label: '消息通知' },
      { key: '/system/profile', icon: <IdcardOutlined />, label: '个人中心' },
    ],
  },
]

const breadcrumbMap = {
  '/project/zhuwai': ['线索管理', '驻外线索'],
  '/project/zhuwai/detail': ['线索管理', '驻外线索', '项目详情'],
  '/project/zhaoshang': ['线索管理', '招商活动线索'],
  '/project/zhaoshang/detail': ['线索管理', '招商活动线索', '活动详情'],
  '/project/daily': ['线索管理', '日常线索'],
  '/project/daily/clue': ['线索管理', '日常线索', '线索详情'],
  '/project/mouhua': ['项目全生命周期管理', '项目谋划'],
  '/project/mouhua/detail': ['项目全生命周期管理', '项目谋划', '项目详情'],
  '/project/zaitan': ['项目全生命周期管理', '跟踪洽谈'],
  '/project/zaitan/detail': ['项目全生命周期管理', '跟踪洽谈', '项目详情'],
  '/project/qianyue': ['项目全生命周期管理', '签约注册'],
  '/project/luodi': ['项目全生命周期管理', '项目落地'],
  '/project/yanpan': ['项目全生命周期管理', '项目重复研判'],
  '/project/tuiku': ['项目全生命周期管理', '项目退库'],
  '/overseas/weekly': ['线索管理', '驻外周报'],
  '/overseas/weekly/edit': ['线索管理', '驻外周报', '周报编写'],
  '/performance/park': ['绩效考核', '园区考核'],
  '/performance/soe': ['绩效考核', '国企考核'],
  '/performance/dept': ['绩效考核', '部门考核'],
  '/dashboard/project': ['统计看板', '招商统计'],
  '/dashboard/clue': ['统计看板', '线索统计'],
  '/dashboard/perf': ['统计看板', '绩效统计'],
  '/intelligence/enterprise': ['产业情报', '企业线索洞察'],
  '/intelligence/enterprise/favorites': ['产业情报', '关注企业'],
  '/intelligence/enterprise/rankings': ['产业情报', '热点榜单'],
  '/intelligence/reports': ['产业情报', '产业研报'],
  '/intelligence/reports/edit': ['产业情报', '产业研报', '研报编辑'],
  '/intelligence/enterprise/detail': ['产业情报', '企业线索洞察', '企业详情'],
  '/intelligence/enterprise/org': ['产业情报', '热点榜单', '机构投资画像'],
  '/system/account': ['系统管理', '账号管理'],
  '/system/role': ['系统管理', '角色管理'],
  '/system/policy': ['系统管理', '业务配置', '政策配置'],
  '/system/log': ['系统管理', '日志管理'],
  '/system/field': ['系统管理', '字段管理'],
  '/system/overdue': ['系统管理', '超期设置'],
  '/system/notice': ['系统管理', '消息通知'],
  '/system/profile': ['系统管理', '个人中心'],
  '/system/password': ['个人中心', '修改密码'],
}

// 园区账号判断（与 DashboardProject 的 ROLE_PARK_MAP 一致）：deptName 命中即视为园区账号
const ROLE_PARK_MAP = {
  光谷生物城: '生物城',
  生物城: '生物城',
  未来科技城: '未来城',
  未来城: '未来城',
  光谷中心城: '中心城',
  中心城: '中心城',
  东湖综合保税区: '综保区',
  综保区: '综保区',
  光电园: '光电园',
  服务业园: '服务业园',
  智造园: '智造园',
  中华园: '中华园',
}

export default function MainLayout() {
  const [collapsed, setCollapsed] = useState(false)
  const [openKeys, setOpenKeys] = useState(['project'])
  const navigate = useNavigate()
  const location = useLocation()
  const { role, setRole } = useViewRole()
  const planReview = useRef(null)
  const { unread } = useMessages()

  // 园区账号不展示「线索统计」菜单（线索统计无园区维度，仅投促局/驻外办/全区口径）
  const isPark = !!ROLE_PARK_MAP[role?.deptName]
  const showPolicy = usePolicyAccess(role)('view') && showBusinessConfig
  const visibleMenuItems = useMemo(() => menuItems.map(m => {
    if (isPark && m.key === 'dashboard') return { ...m, children: m.children.filter(c => c.key !== '/dashboard/clue') }
    if (!showPolicy && m.key === 'system') return { ...m, children: m.children.filter(c => c.key !== 'business-config') }
    return m
  }), [isPark, showPolicy])

  const realPath = useMemo(() => {
    const h = location.hash || ''
    if (h.startsWith('#')) return h.slice(1) || '/'
    return location.pathname
  }, [location.pathname, location.hash])

  // 递归查找路径命中的菜单项（取最长匹配，保证更具体的路由优先）及其父级菜单 key
  const findMenuMatch = (items, ancestors = []) => {
    let best = null
    for (const item of items) {
      const nextAncestors = [...ancestors, item.key]
      if (item.key?.startsWith('/') && realPath.startsWith(item.key)) {
        if (!best || item.key.length > best.key.length) {
          best = { key: item.key, parents: ancestors.filter((k) => !k.startsWith('/')) }
        }
      }
      if (item.children) {
        const nested = findMenuMatch(item.children, nextAncestors)
        if (nested && (!best || nested.key.length > best.key.length)) best = nested
      }
    }
    return best
  }

  const currentOpenKeys = useMemo(() => {
    const match = findMenuMatch(visibleMenuItems)
    if (match) return Array.from(new Set([...openKeys, ...match.parents]))
    return openKeys
  }, [realPath, openKeys, visibleMenuItems])

  const getBreadcrumbKey = (path) => {
    if (path.startsWith('/project/zhuwai/detail')) return '/project/zhuwai/detail'
    if (path.startsWith('/project/zhaoshang/detail')) return '/project/zhaoshang/detail'
    if (path.startsWith('/project/daily/clue')) return '/project/daily/clue'
    if (path.startsWith('/project/mouhua/detail')) return '/project/mouhua/detail'
    if (path.startsWith('/project/zaitan/detail')) return '/project/zaitan/detail'
    if (path.startsWith('/overseas/weekly/edit')) return '/overseas/weekly/edit'
    if (path.startsWith('/intelligence/enterprise/detail')) return '/intelligence/enterprise/detail'
    if (path.startsWith('/intelligence/enterprise/org')) return '/intelligence/enterprise/org'
    if (path.startsWith('/intelligence/reports/edit')) return '/intelligence/reports/edit'
    return path
  }

  const breadcrumbItems = (breadcrumbMap[getBreadcrumbKey(realPath)] || []).map((title, i, arr) => ({
    title: i === arr.length - 1 ? <span style={{ color: '#333' }}>{title}</span> : title,
  }))

  const userMenuItems = [
    { key: 'profile', icon: <UserOutlined />, label: '个人信息' },
    { key: 'password', icon: <LockOutlined />, label: '修改密码' },
    { key: 'logout', icon: <PoweroffOutlined />, label: '退出登录' },
  ]

  const handleUserMenuClick = ({ key }) => {
    if (key === 'profile') navigate('/system/profile')
    if (key === 'password') navigate('/system/password')
    if (key === 'logout') navigate('/signed-out')
  }

  const getMenuKey = (path) => {
    if (path.startsWith('/project/zhuwai')) return '/project/zhuwai'
    if (path.startsWith('/project/zhaoshang')) return '/project/zhaoshang'
    if (path.startsWith('/project/daily')) return '/project/daily'
    if (path.startsWith('/project/mouhua')) return '/project/mouhua'
    if (path.startsWith('/project/zaitan')) return '/project/zaitan'
    if (path.startsWith('/project/qianyue')) return '/project/qianyue'
    if (path.startsWith('/project/luodi')) return '/project/luodi'
    if (path.startsWith('/project/yanpan')) return '/project/yanpan'
    if (path.startsWith('/project/tuiku')) return '/project/tuiku'
    if (path.startsWith('/overseas/')) {
      const matched = menuItems.find(m => m.key === 'clue').children.find(c => path.startsWith(c.key))
      return matched ? matched.key : path
    }
    if (path.startsWith('/dashboard/project')) return '/dashboard/project'
    if (path.startsWith('/dashboard/clue')) return '/dashboard/clue'
    if (path.startsWith('/dashboard/perf')) return '/dashboard/perf'
    if (path.startsWith('/intelligence/enterprise/favorites')) return '/intelligence/enterprise/favorites'
    if (path.startsWith('/intelligence/enterprise/rankings')) return '/intelligence/enterprise/rankings'
    if (path.startsWith('/intelligence/reports')) return '/intelligence/reports'
    if (path.startsWith('/intelligence/enterprise')) return '/intelligence/enterprise'
    if (path.startsWith('/performance/park')) return '/performance/park'
    if (path.startsWith('/performance/soe')) return '/performance/soe'
    if (path.startsWith('/performance/dept')) return '/performance/dept'
    if (path.startsWith('/performance')) return '/performance/park'
    if (path.startsWith('/system/')) {
      const matched = menuItems.find(m => m.key === 'system').children.find(c => path.startsWith(c.key))
      return matched ? matched.key : path
    }
    return path
  }

  const onViewRoleChange = (roleKey) => {
    setRole(roleKey)
    const r = VIEW_ROLES.find(x => x.key === roleKey)
    message.success(`已切换至${r.isSponsor ? '发起人' : '接收方'}视角：${r.label}`)
    if (realPath.startsWith('/project/zaitan/detail') || realPath.startsWith('/project/mouhua/detail')) {
      navigate('/project/zaitan')
    }
  }

  const receiverRoles = VIEW_ROLES.filter(r => !r.isSponsor)

  return (
    <Layout style={{ height: '100vh' }}>
      <Sider
        collapsible
        collapsed={collapsed}
        onCollapse={setCollapsed}
        width={220}
        theme="dark"
        style={{
          overflow: 'auto',
          height: '100vh',
          position: 'fixed',
          left: 0,
          top: 0,
          bottom: 0,
          background: '#001529',
        }}
      >
        <div
          style={{
            height: 56,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fff',
            fontSize: collapsed ? 14 : 15,
            fontWeight: 700,
            letterSpacing: collapsed ? 0 : 1,
            borderBottom: '1px solid rgba(255,255,255,0.08)',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
          }}
        >
          {collapsed ? '光谷' : '光谷产业洞察智能体'}
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[getMenuKey(realPath)]}
          openKeys={currentOpenKeys}
          onOpenChange={(keys) => setOpenKeys(keys)}
          items={visibleMenuItems}
          onClick={({ key }) => { if (key.startsWith('/')) navigate(key) }}
          style={{ borderRight: 0, paddingTop: 8 }}
        />
      </Sider>
      <Layout style={{ marginLeft: collapsed ? 80 : 220, transition: 'margin-left 0.2s' }}>
        <Header
          style={{
            padding: '0 24px',
            background: '#fff',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            boxShadow: '0 1px 4px rgba(0,21,41,.08)',
            position: 'sticky',
            top: 0,
            zIndex: 10,
            height: 56,
          }}
        >
          <Breadcrumb items={breadcrumbItems} style={{ fontSize: 13 }} />
          <PlanReviewCenter key={role.key} role={role} ref={planReview} />
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {/* 视角切换按钮组（绩效考核页面不显示） */}
            {!realPath.startsWith('/performance') && (
              <Segmented
                value={role.isSponsor ? 'sponsor' : 'receiver'}
                size="small"
                options={[
                  { label: '发起人视角', value: 'sponsor' },
                  { label: '接收方视角', value: 'receiver' },
                ]}
                onChange={(val) => {
                  if (val === 'sponsor') {
                    onViewRoleChange('sponsor')
                  } else {
                    onViewRoleChange(receiverRoles[0].key)
                  }
                }}
                style={{ fontSize: 12 }}
              />
            )}
            {!role.isSponsor && receiverRoles.length > 1 && !realPath.startsWith('/performance') && (
              <Select
                size="small"
                value={role.key}
                onChange={onViewRoleChange}
                options={receiverRoles.map(r => ({ label: r.deptName, value: r.key }))}
                style={{ width: 110, fontSize: 12 }}
                popupMatchSelectWidth={false}
              />
            )}

            <SearchOutlined
              style={{ fontSize: 16, color: '#8c8c8c', cursor: 'pointer' }}
              onClick={() => message.info('搜索功能开发中')}
            />
            <span style={{ display: 'inline-flex', marginRight: 12 }}>
              <Badge count={unread} size="small">
                <BellOutlined
                  style={{ fontSize: 16, color: '#8c8c8c', cursor: 'pointer' }}
                  onClick={() => navigate('/system/notice')}
                />
              </Badge>
            </span>
            <Dropdown menu={{ items: userMenuItems, onClick: handleUserMenuClick }} trigger={['click']} placement="bottomRight">
              <button type="button" aria-label="个人菜单" style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', border: 0, background: 'transparent', padding: '4px 0', font: 'inherit' }}>
                <Avatar size="small" icon={<UserOutlined />} style={{ background: role.isSponsor ? '#1677ff' : '#fa8c16' }} />
                <span style={{ fontSize: 13, color: '#333' }}>{role.userName}</span>
              </button>
            </Dropdown>
          </div>
        </Header>
        <Content
          style={{
            margin: 0,
            background: '#f0f2f5',
            overflow: 'auto',
            height: 'calc(100vh - 56px)',
          }}
        >
          <Outlet context={{ role, planReview }} />
        </Content>
      </Layout>
    </Layout>
  )
}
