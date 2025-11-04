import React from 'react'
import { render, screen, waitFor, fireEvent } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import dayjs from 'dayjs'
import Dashboard from '../Dashboard'
import { EventStore } from '../../lib/event-store'

describe('Dashboard - 今日截止事件分类筛选', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  test('读取持久化的分类筛选并正确过滤列表', async () => {
    const today = dayjs().format('YYYY-MM-DD')
    // 预置两条不同分类的今日到期事件
    EventStore.import([
      {
        id: 'w1', title: '工作事件', importance: 6, urgency: 6, category: '工作', status: 'pending', createdAt: today, dueDate: today,
      } as any,
      {
        id: 's1', title: '学习事件', importance: 6, urgency: 6, category: '学习', status: 'pending', createdAt: today, dueDate: today,
      } as any,
    ])

    // 持久化选择“学习”
    localStorage.setItem('dashboardCategoryFilter', '学习')

    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>
    )

    await waitFor(() => {
      expect(screen.getByText('今日截止事件')).toBeInTheDocument()
    })

    // 只显示学习事件，工作事件不显示
    await waitFor(() => {
      expect(screen.getByText('学习事件')).toBeInTheDocument()
      expect(screen.queryByText('工作事件')).toBeNull()
    })
  })

  test('切换选择为“工作”（模拟刷新后读取持久化值）仅显示工作事件', async () => {
    const today = dayjs().format('YYYY-MM-DD')
    EventStore.import([
      { id: 'w2', title: '工作事件2', importance: 6, urgency: 6, category: '工作', status: 'pending', createdAt: today, dueDate: today } as any,
      { id: 's2', title: '学习事件2', importance: 6, urgency: 6, category: '学习', status: 'pending', createdAt: today, dueDate: today } as any,
    ])

    // 默认“全部”
    const { unmount } = render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>
    )

    await waitFor(() => {
      expect(screen.getByText('今日截止事件')).toBeInTheDocument()
    })

    // 模拟用户切换为“工作”并刷新页面后仍生效：直接写入 localStorage 再重新渲染
    localStorage.setItem('dashboardCategoryFilter', '工作')
    // 重新挂载以读取新的持久化值
    unmount()
    render(
      <MemoryRouter>
        <Dashboard />
      </MemoryRouter>
    )

    await waitFor(() => {
      expect(screen.getByText('工作事件2')).toBeInTheDocument()
      expect(screen.queryByText('学习事件2')).toBeNull()
    })
  })
})