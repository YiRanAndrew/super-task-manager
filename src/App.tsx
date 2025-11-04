import { useEffect } from 'react'
import { RouterProvider } from 'react-router-dom'
import { ConfigProvider, App as AntdApp } from 'antd'
import zhCN from 'antd/locale/zh_CN'
import { router } from './router'
import { validateEnvConfig } from './lib/env-validation'
import { initPWA, setupNetworkListeners, checkNetworkStatus } from './lib/pwa'
import 'dayjs/locale/zh-cn'

// 验证环境配置
try {
  validateEnvConfig()
} catch (error) {
  console.error('环境配置错误:', error)
}

// 内部应用组件，使用App.useApp()钩子
function AppContent() {
  const { message } = AntdApp.useApp()

  useEffect(() => {
    // 初始化PWA功能
    initPWA().catch(error => {
      console.error('PWA初始化失败:', error)
    })

    // 设置网络状态监听
    setupNetworkListeners(
      () => {
        message.success('网络连接已恢复')
        console.log('网络已连接')
      },
      () => {
        message.warning('网络连接已断开，应用将在离线模式下运行')
        console.log('网络已断开')
      }
    )

    // 检查初始网络状态
    if (!checkNetworkStatus()) {
      message.warning('当前处于离线状态')
    }
  }, [message])

  return <RouterProvider router={router} />
}

export default function App() {
  return (
    <ConfigProvider
      locale={zhCN}
      theme={{
        token: {
          colorPrimary: '#1890ff',
          borderRadius: 6,
        },
      }}
    >
      <AntdApp>
        <AppContent />
      </AntdApp>
    </ConfigProvider>
  )
}
