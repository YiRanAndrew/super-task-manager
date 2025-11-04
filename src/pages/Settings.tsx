import React, { useEffect, useState } from 'react'
import { Card, Switch, Typography, Space, Divider, App } from 'antd'

const { Title, Text } = Typography

const Settings = () => {
  const { message } = App.useApp()
  const [autoNavigateAfterEventSave, setAutoNavigateAfterEventSave] = useState<boolean>(true)
  const [showEventsWhenLoggedOut, setShowEventsWhenLoggedOut] = useState<boolean>(true)

  useEffect(() => {
    try {
      const nav = localStorage.getItem('autoNavigateAfterEventSave')
      setAutoNavigateAfterEventSave(nav === null ? true : nav === 'true')

      const showEvents = localStorage.getItem('showEventsWhenLoggedOut')
      setShowEventsWhenLoggedOut(showEvents === null ? true : showEvents === 'true')
    } catch {}
  }, [])

  const updateLocal = (key: string, value: boolean, label: string) => {
    try {
      localStorage.setItem(key, value ? 'true' : 'false')
      message.success(`${label}已${value ? '开启' : '关闭'}`)
    } catch (e) {
      console.error('更新设置失败:', e)
      message.error('更新设置失败')
    }
  }

  return (
    <div className="space-y-4">
      <Title level={2}>系统设置</Title>

      <Card title="偏好设置">
        <Space direction="vertical" className="w-full">
          <div className="flex items-center justify-between">
            <div>
              <Text strong>事件保存后自动跳转到“事件管理”</Text>
              <div className="text-gray-500 text-sm">用于 AI对话生成事件或事件表单保存后，自动前往事件列表进行查看与管理</div>
            </div>
            <Switch
              checked={autoNavigateAfterEventSave}
              onChange={(v) => {
                setAutoNavigateAfterEventSave(v)
                updateLocal('autoNavigateAfterEventSave', v, '自动跳转')
              }}
            />
          </div>

          <Divider className="my-2" />

          <div className="flex items-center justify-between">
            <div>
              <Text strong>未登录时显示 Dashboard 的“今日截止事件”卡片</Text>
              <div className="text-gray-500 text-sm">关闭后，未登录用户不会在控制台看到今日到期的事件列表</div>
            </div>
            <Switch
              checked={showEventsWhenLoggedOut}
              onChange={(v) => {
                setShowEventsWhenLoggedOut(v)
                updateLocal('showEventsWhenLoggedOut', v, '未登录显示事件')
              }}
            />
          </div>
        </Space>
      </Card>
    </div>
  )
}

export default Settings