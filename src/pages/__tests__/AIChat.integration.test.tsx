import React from 'react'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { App as AntApp } from 'antd'
import dayjs from 'dayjs'
import AIChat from '../AIChat'
import Dashboard from '../Dashboard'
import { EventStore } from '../../lib/event-store'

// Mock SmartInput：渲染后立即触发 onSend，模拟用户输入一条消息
vi.mock('../../components/SmartInput', () => ({
  default: ({ onSend }: { onSend: (text: string) => void }) => {
    // 组件渲染时自动发送一条用户消息
    setTimeout(() => onSend('今天需要完成周报，分类工作，截止日期就是今天'), 0)
    return <div data-testid="mock-smart-input" />
  }
}))

// Mock VoiceInput：不做任何事
vi.mock('../../components/VoiceInput', () => ({
  default: () => <div data-testid="mock-voice-input" />
}))

// Mock TextGenerationService：返回一个包含JSON的choices结构
vi.mock('../../lib/ai-services', async () => {
  const today = dayjs().format('YYYY-MM-DD')
  return {
    TextGenerationService: class {
      async generateText(_messages: any) {
        return {
          choices: [{ message: { content: JSON.stringify({
            title: '完成周报',
            description: '今日提交周报，包含本周主要工作进展',
            importance: 7,
            urgency: 6,
            category: '工作',
            dueDate: today,
          }) } }]
        }
      }
    }
  }
})

describe('AIChat 集成：从对话生成事件并在 Dashboard 展示', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  test('在AIChat生成事件并保存后，Dashboard的“今日截止事件”能显示该事件', async () => {
    const today = dayjs().format('YYYY-MM-DD')

    // 渲染 AIChat
    render(
      <AntApp>
        <MemoryRouter initialEntries={["/ai-chat"]}>
          <Routes>
            <Route path="/ai-chat" element={<AIChat />} />
          </Routes>
        </MemoryRouter>
      </AntApp>
    )

    // 等待自动发送的用户消息生效，按钮应可点击
    const genBtn = await screen.findByRole('button', { name: '从对话生成事件' })
    // 点击“从对话生成事件”
    fireEvent.click(genBtn)

    // 等待弹出Modal并点击“保存到事件”
    const saveBtn = await screen.findByRole('button', { name: '保存到事件' })
    fireEvent.click(saveBtn)

    // 验证事件已经写入 EventStore
    await waitFor(() => {
      const list = EventStore.getAll()
      expect(list.some(e => e.title === '完成周报' && e.dueDate === today)).toBe(true)
    })

    // 渲染 Dashboard 并验证“今日截止事件”包含该标题
    render(
      <AntApp>
        <MemoryRouter>
          <Dashboard />
        </MemoryRouter>
      </AntApp>
    )

    await waitFor(() => {
      expect(screen.getByText('今日截止事件')).toBeInTheDocument()
    })
    await waitFor(() => {
      expect(screen.getByText('完成周报')).toBeInTheDocument()
    })
  })
})