import React from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import dayjs from 'dayjs'
import Dashboard from '../Dashboard'
import { EventStore } from '../../lib/event-store'

describe('Dashboard - 今日截止事件与登录状态', () => {
  beforeEach(() => {
    // 清理本地存储，确保测试隔离
    localStorage.clear()
  })

  test('未登录状态下也能显示“今日截止事件”列表', async () => {
    // 预置今日到期事件到 EventStore
    const today = dayjs().format('YYYY-MM-DD')
    EventStore.import([
      {
        id: 'e1',
        title: '测试事件A',
        description: '用于验证Dashboard渲染',
        importance: 7,
        urgency: 6,
        category: '工作',
        status: 'pending',
        createdAt: today,
        dueDate: today,
      } as any,
    ])

    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>
    )

    // Dashboard 有800ms的加载延迟，这里等待渲染完成
    await waitFor(() => {
      expect(screen.getByText('今日截止事件')).toBeInTheDocument()
    })

    // 验证列表中出现了我们预置的事件标题
    await waitFor(() => {
      expect(screen.getByText('测试事件A')).toBeInTheDocument()
    })
  })

  test('关闭“未登录显示事件”设置后不显示今日截止事件', async () => {
    const today = dayjs().format('YYYY-MM-DD')
    EventStore.import([
      {
        id: 'e2',
        title: '测试事件B',
        description: '验证设置生效',
        importance: 7,
        urgency: 6,
        category: '工作',
        status: 'pending',
        createdAt: today,
        dueDate: today,
      } as any,
    ])

    // 关闭偏好
    localStorage.setItem('showEventsWhenLoggedOut', 'false')

    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>
    )

    await waitFor(() => {
      // 卡片存在，但列表中不会出现测试事件标题
      expect(screen.getByText('今日截止事件')).toBeInTheDocument()
    })

    // 等待加载后，页面应该显示“未登录时显示事件已在设置中关闭”提示
    await waitFor(() => {
      expect(screen.getByText('未登录时显示事件已在设置中关闭')).toBeInTheDocument()
    })
  })
})