import { useState, useEffect } from 'react'
import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import {
  Layout,
  Menu,
  Button,
  Avatar,
  Dropdown,
  Space,
  Typography,
  Badge,
  Drawer
} from 'antd'
import {
  DashboardOutlined,
  MessageOutlined,
  CalendarOutlined,
  CheckSquareOutlined,
  BarChartOutlined,
  SettingOutlined,
  UserOutlined,
  LogoutOutlined,
  MenuOutlined,
  BellOutlined,
  ProjectOutlined,
  ClockCircleOutlined
} from '@ant-design/icons'
import { getAppConfig } from '../lib/env-validation'
import { getCurrentUser, logout } from '../lib/test-data'

const { Header, Sider, Content } = Layout
const { Text } = Typography

// 菜单项配置
const menuItems = [
  {
    key: '/dashboard',
    icon: <DashboardOutlined />,
    label: '控制台',
    title: '总览和快速操作'
  },
  {
    key: '/ai-chat',
    icon: <MessageOutlined />,
    label: 'AI对话',
    title: '智能任务分析和建议'
  },
  {
    key: '/events',
    icon: <ProjectOutlined />,
    label: '事件管理',
    title: '创建和管理事件'
  },
  {
    key: '/tasks',
    icon: <CheckSquareOutlined />,
    label: '任务分解',
    title: '任务拆分和优先级设置'
  },
  {
    key: '/schedule',
    icon: <CalendarOutlined />,
    label: '智能排程',
    title: '日程安排和时间管理'
  },
  {
    key: '/progress',
    icon: <ClockCircleOutlined />,
    label: '进度跟踪',
    title: '任务完成情况监控'
  },
  {
    key: '/analytics',
    icon: <BarChartOutlined />,
    label: '数据分析',
    title: '效率分析和报告'
  },
  {
    key: '/settings',
    icon: <SettingOutlined />,
    label: '系统设置',
    title: '个人偏好和系统配置'
  }
]

const MainLayout = () => {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false)
  const [isMobile, setIsMobile] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const appConfig = getAppConfig()
  const currentUser = getCurrentUser()

  // 响应式处理
  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 768
      setIsMobile(mobile)
      if (mobile) {
        setCollapsed(true)
      }
    }

    handleResize()
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  // 用户菜单
  const userMenuItems = [
    {
      key: 'profile',
      icon: <UserOutlined />,
      label: '个人资料'
    },
    {
      key: 'settings',
      icon: <SettingOutlined />,
      label: '账户设置'
    },
    {
      type: 'divider' as const
    },
    {
      key: 'logout',
      icon: <LogoutOutlined />,
      label: '退出登录',
      danger: true
    }
  ]

  const handleMenuClick = ({ key }: { key: string }) => {
    navigate(key)
    if (isMobile) {
      setMobileDrawerOpen(false)
    }
  }

  const handleUserMenuClick = ({ key }: { key: string }) => {
    switch (key) {
      case 'profile':
        navigate('/settings')
        break
      case 'settings':
        navigate('/settings')
        break
      case 'logout':
        logout()
        navigate('/auth/login')
        break
    }
  }

  // 侧边栏内容
  const sidebarContent = (
    <>
      <div className="flex items-center justify-center h-16 border-b border-gray-200">
        <Text strong className="text-lg text-blue-600">
          {collapsed && !isMobile ? '任务' : appConfig.name}
        </Text>
      </div>
      <Menu
        mode="inline"
        selectedKeys={[location.pathname]}
        items={menuItems}
        onClick={handleMenuClick}
        className="border-r-0"
      />
    </>
  )

  return (
    <Layout className="min-h-screen">
      {/* 桌面端侧边栏 */}
      {!isMobile && (
        <Sider
          trigger={null}
          collapsible
          collapsed={collapsed}
          width={240}
          className="bg-white shadow-sm"
        >
          {sidebarContent}
        </Sider>
      )}

      {/* 移动端抽屉 */}
      {isMobile && (
        <Drawer
          title={appConfig.name}
          placement="left"
          onClose={() => setMobileDrawerOpen(false)}
          open={mobileDrawerOpen}
          styles={{ body: { padding: 0 } }}
          width={240}
        >
          {sidebarContent}
        </Drawer>
      )}

      <Layout>
        {/* 顶部导航栏 */}
        <Header className="bg-white shadow-sm px-4 flex items-center justify-between">
          <div className="flex items-center">
            {isMobile ? (
              <Button
                type="text"
                icon={<MenuOutlined />}
                onClick={() => setMobileDrawerOpen(true)}
                className="mr-4"
              />
            ) : (
              <Button
                type="text"
                icon={collapsed ? <MenuOutlined /> : <MenuOutlined />}
                onClick={() => setCollapsed(!collapsed)}
                className="mr-4"
              />
            )}
            
            <div className="hidden md:block">
              <Text className="text-gray-600">
                {menuItems.find(item => item.key === location.pathname)?.title || '超级任务管理系统'}
              </Text>
            </div>
          </div>

          <Space size="middle">
            {/* 通知铃铛 */}
            <Badge count={3} size="small">
              <Button
                type="text"
                icon={<BellOutlined />}
                className="flex items-center justify-center"
              />
            </Badge>

            {/* 用户头像和菜单 */}
            <Dropdown
              menu={{
                items: userMenuItems,
                onClick: handleUserMenuClick
              }}
              placement="bottomRight"
              arrow
            >
              <Space className="cursor-pointer hover:bg-gray-50 px-2 py-1 rounded">
                <Avatar size="small" icon={<UserOutlined />} />
                <Text className="hidden sm:inline">{currentUser?.fullName || '用户'}</Text>
              </Space>
            </Dropdown>
          </Space>
        </Header>

        {/* 主内容区域 */}
        <Content className="p-6 bg-gray-50 overflow-auto">
          <div className="max-w-7xl mx-auto">
            <Outlet />
          </div>
        </Content>
      </Layout>
    </Layout>
  )
}

export default MainLayout