import { Outlet } from 'react-router-dom'
import { Layout, Typography, Space } from 'antd'
import { getAppConfig } from '../lib/env-validation'

const { Content } = Layout
const { Title, Text } = Typography

const AuthLayout = () => {
  const appConfig = getAppConfig()

  return (
    <Layout className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <Content className="flex items-center justify-center p-4">
        <div className="w-full max-w-md">
          {/* 应用标题和描述 */}
          <div className="text-center mb-8">
            <Space direction="vertical" size="small" className="w-full">
              <Title level={2} className="text-blue-600 mb-2">
                {appConfig.name}
              </Title>
              <Text type="secondary" className="text-base">
                智能任务管理，让效率翻倍
              </Text>
              <Text type="secondary" className="text-sm">
                AI驱动的个人任务规划助手
              </Text>
            </Space>
          </div>

          {/* 认证表单容器 */}
          <div className="bg-white rounded-lg shadow-lg p-8">
            <Outlet />
          </div>

          {/* 底部信息 */}
          <div className="text-center mt-6">
            <Text type="secondary" className="text-xs">
              版本 {appConfig.version} | 
              {appConfig.isDevelopment ? ' 开发环境' : ' 生产环境'}
            </Text>
          </div>

          {/* 功能特色展示 */}
          <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
            <div className="bg-white/50 rounded-lg p-4">
              <div className="text-blue-500 text-2xl mb-2">🤖</div>
              <Text className="text-sm font-medium">AI智能分析</Text>
              <br />
              <Text type="secondary" className="text-xs">
                自动评估任务价值
              </Text>
            </div>
            <div className="bg-white/50 rounded-lg p-4">
              <div className="text-green-500 text-2xl mb-2">📋</div>
              <Text className="text-sm font-medium">智能排程</Text>
              <br />
              <Text type="secondary" className="text-xs">
                优化时间安排
              </Text>
            </div>
            <div className="bg-white/50 rounded-lg p-4">
              <div className="text-purple-500 text-2xl mb-2">📊</div>
              <Text className="text-sm font-medium">进度跟踪</Text>
              <br />
              <Text type="secondary" className="text-xs">
                实时效率分析
              </Text>
            </div>
          </div>
        </div>
      </Content>
    </Layout>
  )
}

export default AuthLayout