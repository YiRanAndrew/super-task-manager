import React, { useState, useEffect, useRef, useCallback } from 'react'
import { Card, Button, Empty, Spin, Modal, Tooltip, Dropdown, MenuProps, App, Form, Input, Select, DatePicker, Slider } from 'antd'
import { 
  HistoryOutlined, 
  ClearOutlined, 
  ExportOutlined,
  DownloadOutlined,
  DeleteOutlined,
  MoreOutlined,
  RobotOutlined,
  UserOutlined
} from '@ant-design/icons'
import SmartInput from '../components/SmartInput'
import VoiceInput from '../components/VoiceInput'
import { TextGenerationService } from "../lib/ai-services";
import { ChatMessage, Conversation, MessageAttachment } from '../../shared/types'
import { v4 as uuidv4 } from 'uuid'
import dayjs from 'dayjs'
import { EventStore, EVENT_CATEGORIES, extractEventFromText } from '../lib/event-store'
import { useNavigate } from 'react-router-dom'

const { TextArea } = Input
const { Option } = Select

// 自动跳转设置：缺省时开启
function ensureAutoNavigateDefault() {
  try {
    const key = 'autoNavigateAfterEventSave'
    const val = localStorage.getItem(key)
    if (val === null) {
      localStorage.setItem(key, 'true')
    }
  } catch {}
}

// 对话历史管理类
class ConversationManager {
  private static readonly STORAGE_KEY = 'ai_conversations'
  private static readonly MAX_CONVERSATIONS = 50
  private static readonly MAX_MESSAGES_PER_CONVERSATION = 1000

  // 获取所有对话
  static getConversations(): Conversation[] {
    try {
      const data = localStorage.getItem(this.STORAGE_KEY)
      if (!data) return []

      const raw = JSON.parse(data)
      if (!Array.isArray(raw)) return []

      return raw.map(this.hydrateConversation)
    } catch (error) {
      console.error('获取对话失败:', error)
      return []
    }
  }

  // 将存储中的对话对象恢复为强类型对象（修复日期/数值类型）
  private static hydrateConversation(c: any): Conversation {
    return {
      id: c.id,
      userId: c.userId,
      title: c.title,
      description: c.description,
      createdAt: c?.createdAt instanceof Date ? c.createdAt : new Date(c?.createdAt),
      updatedAt: c?.updatedAt instanceof Date ? c.updatedAt : new Date(c?.updatedAt),
      lastMessageAt: c?.lastMessageAt instanceof Date ? c.lastMessageAt : new Date(c?.lastMessageAt),
      messageCount: typeof c?.messageCount === 'number' ? c.messageCount : Number(c?.messageCount || 0),
      tags: Array.isArray(c?.tags) ? c.tags : [],
      isArchived: !!c?.isArchived,
      isPinned: !!c?.isPinned,
    }
  }

  // 保存对话
  static saveConversation(conversation: Conversation): void {
    try {
      const conversations = this.getConversations()
      const existingIndex = conversations.findIndex(c => c.id === conversation.id)
      
      if (existingIndex >= 0) {
        conversations[existingIndex] = conversation
      } else {
        conversations.unshift(conversation)
        // 限制对话数量
        if (conversations.length > this.MAX_CONVERSATIONS) {
          conversations.splice(this.MAX_CONVERSATIONS)
        }
      }
      
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(conversations))
    } catch (error) {
      console.error('保存对话失败:', error)
    }
  }

  // 删除对话
  static deleteConversation(conversationId: string): void {
    try {
      const conversations = this.getConversations()
      const filtered = conversations.filter(c => c.id !== conversationId)
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(filtered))
    } catch (error) {
      console.error('删除对话失败:', error)
    }
  }

  // 清空所有对话
  static clearAllConversations(): void {
    try {
      localStorage.removeItem(this.STORAGE_KEY)
    } catch (error) {
      console.error('清空对话失败:', error)
    }
  }
}

// 消息管理类
class MessageManager {
  private static readonly STORAGE_KEY = 'ai_messages'

  // 将存储消息水合为强类型对象（修复日期类型）
  private static hydrateMessage(m: any): ChatMessage {
    const ts = m?.timestamp instanceof Date ? m.timestamp : new Date(m?.timestamp)
    return {
      id: m.id,
      conversationId: m.conversationId,
      content: m.content,
      role: m.role,
      timestamp: ts,
      attachments: Array.isArray(m.attachments) ? m.attachments : undefined,
      isLoading: !!m.isLoading,
      error: !!m.error,
      processingTime: typeof m.processingTime === 'number' ? m.processingTime : undefined,
    } as ChatMessage
  }

  // 获取对话的所有消息
  static getMessages(conversationId: string): ChatMessage[] {
    try {
      const allMessages = this.getAllMessages()
      return allMessages.filter(m => m.conversationId === conversationId)
    } catch (error) {
      console.error('获取消息失败:', error)
      return []
    }
  }

  // 获取所有消息
  static getAllMessages(): ChatMessage[] {
    try {
      const data = localStorage.getItem(this.STORAGE_KEY)
      const arr = data ? JSON.parse(data) : []
      if (!Array.isArray(arr)) return []
      return arr.map(this.hydrateMessage)
    } catch (error) {
      console.error('获取所有消息失败:', error)
      return []
    }
  }

  // 保存消息
  static saveMessage(message: ChatMessage): void {
    try {
      const allMessages = this.getAllMessages()
      const existingIndex = allMessages.findIndex(m => m.id === message.id)
      
      if (existingIndex >= 0) {
        allMessages[existingIndex] = message
      } else {
        allMessages.push(message)
      }
      
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(allMessages))
    } catch (error) {
      console.error('保存消息失败:', error)
    }
  }

  // 删除对话的所有消息
  static deleteConversationMessages(conversationId: string): void {
    try {
      const allMessages = this.getAllMessages()
      const filtered = allMessages.filter(m => m.conversationId !== conversationId)
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(filtered))
    } catch (error) {
      console.error('删除对话消息失败:', error)
    }
  }
}

const AIChat: React.FC = () => {
  const navigate = useNavigate()
  useEffect(() => {
    ensureAutoNavigateDefault()
  }, [])
  // 获取message API
  const { modal, message } = App.useApp()
  
  // 状态管理
  const [currentConversation, setCurrentConversation] = useState<Conversation | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [showHistory, setShowHistory] = useState(false)
  const [inputValue, setInputValue] = useState('')
  
  // 引用
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const textGenerationService = useRef(new TextGenerationService())
  const [eventModalVisible, setEventModalVisible] = useState(false)
  const [eventParsing, setEventParsing] = useState(false)
  const [eventForm] = Form.useForm()
  const [eventDraft, setEventDraft] = useState<{ 
    title: string
    description: string
    category: string
    importance: number
    urgency: number
    dueDate: dayjs.Dayjs | null
  }>({
    title: '',
    description: '',
    category: '其他',
    importance: 5,
    urgency: 5,
    dueDate: null,
  })

  // 滚动到底部
  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [])

  // 加载对话列表
  const loadConversations = useCallback(() => {
    const loadedConversations = ConversationManager.getConversations()
    setConversations(loadedConversations)
  }, [])

  // 加载对话消息
  const loadMessages = useCallback((conversationId: string) => {
    const loadedMessages = MessageManager.getMessages(conversationId)
    setMessages(loadedMessages)
  }, [])

  // 初始化
  useEffect(() => {
    loadConversations()
  }, [loadConversations])

  // 滚动到底部
  useEffect(() => {
    scrollToBottom()
  }, [messages, scrollToBottom])

  // 创建新对话
  const createNewConversation = useCallback(() => {
    const newConversation: Conversation = {
      id: uuidv4(),
      title: '新对话',
      createdAt: new Date(),
      updatedAt: new Date(),
      messageCount: 0
    }
    
    setCurrentConversation(newConversation)
    setMessages([])
    ConversationManager.saveConversation(newConversation)
    loadConversations()
  }, [loadConversations])

  // 选择对话
  const selectConversation = useCallback((conversation: Conversation) => {
    setCurrentConversation(conversation)
    loadMessages(conversation.id)
    setShowHistory(false)
  }, [loadMessages])

  // 发送消息
  const sendMessage = async (content: string, attachments?: MessageAttachment[]) => {
    if (!content.trim()) return

    // 如果没有当前对话，创建新对话
    let conversation = currentConversation
    if (!conversation) {
      conversation = {
        id: uuidv4(),
        title: content.slice(0, 30) + (content.length > 30 ? '...' : ''),
        createdAt: new Date(),
        updatedAt: new Date(),
        messageCount: 0
      }
      setCurrentConversation(conversation)
      ConversationManager.saveConversation(conversation)
    }

    // 创建用户消息
    const userMessage: ChatMessage = {
      id: uuidv4(),
      conversationId: conversation.id,
      content,
      role: 'user',
      timestamp: new Date(),
      attachments
    }

    // 添加用户消息到界面
    setMessages(prev => [...prev, userMessage])
    MessageManager.saveMessage(userMessage)

    // 创建AI消息占位符
    const aiMessage: ChatMessage = {
      id: uuidv4(),
      conversationId: conversation.id,
      content: '',
      role: 'assistant',
      timestamp: new Date(),
      isLoading: true
    }

    setMessages(prev => [...prev, aiMessage])
    setIsLoading(true)
    setInputValue('')

    try {
      // 准备消息历史
      const conversationHistory = messages.map(msg => ({
        role: msg.role,
        content: msg.content
      }))
      
      // 添加当前用户消息
      conversationHistory.push({
        role: 'user' as const,
        content: content
      })

      // 调用AI服务
      const response = await textGenerationService.current.generateText(conversationHistory)
      
      // 更新AI消息
      const completedAiMessage: ChatMessage = {
        ...aiMessage,
        content: response.choices[0].message.content,
        isLoading: false,
        processingTime: Date.now() - aiMessage.timestamp.getTime()
      }

      setMessages(prev => 
        prev.map(msg => 
          msg.id === aiMessage.id ? completedAiMessage : msg
        )
      )
      
      MessageManager.saveMessage(completedAiMessage)

      // 更新对话信息
      const updatedConversation = {
        ...conversation,
        updatedAt: new Date(),
        messageCount: (conversation.messageCount || 0) + 2
      }
      
      setCurrentConversation(updatedConversation)
      ConversationManager.saveConversation(updatedConversation)
      loadConversations()

    } catch (error) {
      console.error('发送消息失败:', error)
      
      // 更新AI消息为错误状态
      const failedAiMessage: ChatMessage = {
        ...aiMessage,
        content: '抱歉，消息发送失败。请检查网络连接或稍后重试。',
        isLoading: false,
        error: true
      }

      setMessages(prev => 
        prev.map(msg => 
          msg.id === aiMessage.id ? failedAiMessage : msg
        )
      )
      
      MessageManager.saveMessage(failedAiMessage)
      message.error('消息发送失败，请检查网络连接或稍后重试')
    } finally {
      setIsLoading(false)
    }
  }

  // 处理语音输入
  const handleVoiceInput = (transcript: string) => {
    if (transcript.trim()) {
      setInputValue(transcript)
    }
  }

  // 清空当前对话
  const clearCurrentConversation = () => {
    if (!currentConversation) return

    modal.confirm({
      title: '确认清空对话',
      content: '此操作将清空当前对话的所有消息，是否继续？',
      okText: '确认',
      cancelText: '取消',
      onOk: () => {
        if (currentConversation) {
          const resetConversation = {
            ...currentConversation,
            messageCount: 0,
            updatedAt: new Date()
          }
          
          setMessages([])
          MessageManager.deleteConversationMessages(currentConversation.id)
          
          setCurrentConversation(resetConversation)
          ConversationManager.saveConversation(resetConversation)
          loadConversations()
          
          message.success('对话已清空')
        }
      }
    })
  }

  // 删除对话
  const deleteConversation = (conversationId: string) => {
    modal.confirm({
      title: '确认删除对话',
      content: '此操作将永久删除该对话及其所有消息，是否继续？',
      okText: '确认删除',
      cancelText: '取消',
      okType: 'danger',
      onOk: () => {
        ConversationManager.deleteConversation(conversationId)
        MessageManager.deleteConversationMessages(conversationId)
        
        if (currentConversation?.id === conversationId) {
          setCurrentConversation(null)
          setMessages([])
        }
        
        loadConversations()
        message.success('对话已删除')
      }
    })
  }

  // 导出对话
  const exportConversation = () => {
    if (!currentConversation || messages.length === 0) return

    try {
      const exportData = {
        conversation: currentConversation,
        messages: messages.map(msg => ({
          role: msg.role,
          content: msg.content,
          timestamp: msg.timestamp
        }))
      }

      const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `对话_${currentConversation.title}_${new Date().toISOString().split('T')[0]}.json`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)

      message.success('对话数据已导出')
    } catch (error) {
      console.error('导出失败:', error)
      message.error('导出失败，请稍后重试')
    }
  }

  // 从当前对话生成事件（调用智谱AI结构化JSON并提供编辑预览）
  const generateEventFromConversation = async () => {
    if (!currentConversation) {
      message.info('请先开始或选择一个对话')
      return
    }

    if (messages.length === 0) {
      message.info('当前对话暂无消息，无法生成事件')
      return
    }

    setEventParsing(true)
    try {
      // 取最近10条消息作为上下文
      const recent = messages.slice(-10).map(m => ({ role: m.role, content: m.content }))

      // 系统提示：只输出JSON
      const systemPrompt: ChatMessage = {
        role: 'system',
        content: `你是一个事件提取器。请阅读用户与助手的对话，输出一个 JSON 对象，仅包含以下字段：\n
{
  "title": "事件标题（不超过50字）",
  "description": "事件描述",
  "importance": 1-10,
  "urgency": 1-10,
  "category": "工作/学习/生活/健康/社交/其他",
  "dueDate": "YYYY-MM-DD（可选）"
}

要求：
- 只输出JSON，不要包含任何解释或额外文本。
- 如果无法判断某个字段，使用合理默认值：importance=5, urgency=5, category=其他。
- 从对话中提取最关键的任务作为title，尽量简洁明确。
`
      }

      const aiMessages: ChatMessage[] = [systemPrompt, ...recent]
      const response = await textGenerationService.current.generateText(aiMessages)
      const content: string = response?.choices?.[0]?.message?.content || ''

      const parsed = extractEventFromText(content)

      // 回退策略：解析失败时使用最近一条用户消息作为标题
      const lastUserMsg = [...messages].reverse().find(m => m.role === 'user')
      const initialTitle = parsed?.title || (lastUserMsg ? lastUserMsg.content.slice(0, 30) : '新事件')

      // 预填草稿，待 Modal 打开后再同步到表单，避免未连接警告
      setEventDraft({
        title: initialTitle,
        description: parsed?.description || '',
        category: parsed?.category || '其他',
        importance: parsed?.importance ?? 5,
        urgency: parsed?.urgency ?? 5,
        dueDate: parsed?.dueDate ? dayjs(parsed.dueDate) : null,
      })
      setEventModalVisible(true)
    } catch (e) {
      console.error('生成事件失败:', e)
      // API密钥缺失或网络错误时，提供手动表单
      const lastUserMsg = [...messages].reverse().find(m => m.role === 'user')
      setEventDraft({
        title: lastUserMsg ? lastUserMsg.content.slice(0, 30) : '新事件',
        description: '',
        category: '其他',
        importance: 5,
        urgency: 5,
        dueDate: null,
      })
      setEventModalVisible(true)
      message.warning('AI解析不可用，已提供手动编辑表单')
    } finally {
      setEventParsing(false)
    }
  }

  const handleEventModalOk = async () => {
    try {
      const values = await eventForm.validateFields()
      const dueDate = values.dueDate ? values.dueDate.format('YYYY-MM-DD') : undefined
      EventStore.add({
        title: values.title,
        description: values.description,
        category: values.category,
        importance: values.importance,
        urgency: values.urgency,
        dueDate,
      })
      setEventModalVisible(false)
      message.success('事件已生成并保存到本地')
      try {
        const shouldNavigate = localStorage.getItem('autoNavigateAfterEventSave') === 'true'
        if (shouldNavigate) {
          navigate('/events')
        }
      } catch {}
    } catch (e) {
      if (e && (e as any).errorFields) {
        // 表单校验错误
        return
      }
      console.error('保存事件失败:', e)
      message.error((e as Error)?.message || '保存事件失败')
    }
  }

  // 在 Modal 打开后，把草稿同步到 Form，确保实例已连接，避免 AntD useForm 警告
  useEffect(() => {
    if (eventModalVisible) {
      eventForm.setFieldsValue(eventDraft)
    }
  }, [eventModalVisible, eventDraft, eventForm])

  // 清空所有对话
  const clearAllConversations = () => {
    modal.confirm({
      title: '确认清空所有对话',
      content: '此操作将永久删除所有对话记录，是否继续？',
      okText: '确认清空',
      cancelText: '取消',
      okType: 'danger',
      onOk: () => {
        ConversationManager.clearAllConversations()
        MessageManager.deleteConversationMessages('')
        setCurrentConversation(null)
        setMessages([])
        setConversations([])
        message.success('所有对话已清空')
      }
    })
  }

  // 对话操作菜单
  const getConversationMenuItems = (conversation: Conversation): MenuProps['items'] => [
    {
      key: 'delete',
      label: '删除对话',
      icon: <DeleteOutlined />,
      danger: true,
      onClick: () => deleteConversation(conversation.id)
    }
  ]

  // 渲染消息
  const renderMessage = (msg: ChatMessage) => (
    <div key={msg.id} className={`flex gap-3 mb-4 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
      {msg.role === 'assistant' && (
        <div className="flex-shrink-0">
          <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
            <RobotOutlined className="text-white text-sm" />
          </div>
        </div>
      )}
      
      <div className={`max-w-[70%] ${msg.role === 'user' ? 'order-first' : ''}`}>
        <div className={`p-3 rounded-lg ${
          msg.role === 'user' 
            ? 'bg-blue-500 text-white ml-auto' 
            : 'bg-gray-100 text-gray-800'
        }`}>
          {msg.isLoading ? (
            <div className="flex items-center gap-2">
              <Spin size="small" />
              <span>AI正在思考...</span>
            </div>
          ) : (
            <div className="whitespace-pre-wrap">{msg.content}</div>
          )}
          
          {msg.error && (
            <div className="text-red-500 text-sm mt-1">
              ⚠️ 发送失败
            </div>
          )}
        </div>
        
        <div className={`text-xs text-gray-500 mt-1 ${msg.role === 'user' ? 'text-right' : 'text-left'}`}>
          {(() => {
            const d = msg.timestamp instanceof Date ? msg.timestamp : new Date(msg.timestamp as any)
            return isNaN(d.getTime()) ? '未知时间' : d.toLocaleTimeString()
          })()}
          {msg.processingTime && (
            <span className="ml-2">({(msg.processingTime / 1000).toFixed(1)}s)</span>
          )}
        </div>
      </div>

      {msg.role === 'user' && (
        <div className="flex-shrink-0">
          <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center">
            <UserOutlined className="text-white text-sm" />
          </div>
        </div>
      )}
    </div>
  )

  return (
    <div className="h-full flex flex-col">
      {/* 头部工具栏 */}
      <div className="flex items-center justify-between p-4 border-b bg-white">
        <div className="flex items-center gap-3">
          <Button
            icon={<HistoryOutlined />}
            onClick={() => setShowHistory(!showHistory)}
            type={showHistory ? 'primary' : 'default'}
          >
            对话历史
          </Button>
          
          {currentConversation && (
            <span className="text-gray-600 font-medium">
              {currentConversation.title}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {currentConversation && (
            <>
              <Tooltip title="导出对话">
                <Button
                  icon={<ExportOutlined />}
                  onClick={exportConversation}
                  disabled={messages.length === 0}
                />
              </Tooltip>
              
              <Tooltip title="清空对话">
                <Button
                  icon={<ClearOutlined />}
                  onClick={clearCurrentConversation}
                  disabled={messages.length === 0}
                />
              </Tooltip>
            </>
          )}
          
          <Button
            type="primary"
            onClick={createNewConversation}
          >
            新对话
          </Button>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* 对话历史侧边栏 */}
        {showHistory && (
          <div className="w-80 border-r bg-gray-50 flex flex-col">
            <div className="p-4 border-b bg-white">
              <div className="flex items-center justify-between">
                <h3 className="font-medium">对话历史</h3>
                <Button
                  size="small"
                  danger
                  onClick={clearAllConversations}
                  disabled={conversations.length === 0}
                >
                  清空全部
                </Button>
              </div>
            </div>
            
            <div className="flex-1 overflow-y-auto p-2">
              {conversations.length === 0 ? (
                <Empty
                  description="暂无对话记录"
                  image={Empty.PRESENTED_IMAGE_SIMPLE}
                />
              ) : (
                <div className="space-y-2">
                  {conversations.map(conv => (
                    <div
                      key={conv.id}
                      className={`p-3 rounded-lg cursor-pointer transition-colors ${
                        currentConversation?.id === conv.id
                          ? 'bg-blue-100 border border-blue-300'
                          : 'bg-white hover:bg-gray-100'
                      }`}
                      onClick={() => selectConversation(conv)}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-sm truncate">
                            {conv.title}
                          </div>
                          <div className="text-xs text-gray-500 mt-1">
                            {(() => {
                              const d = conv.updatedAt instanceof Date ? conv.updatedAt : new Date(conv.updatedAt as any)
                              return isNaN(d.getTime()) ? '未知日期' : d.toLocaleDateString()
                            })()} • {conv.messageCount || 0}条消息
                          </div>
                        </div>
                        
                        <Dropdown
                          menu={{ items: getConversationMenuItems(conv) }}
                          trigger={['click']}
                          onClick={e => e.stopPropagation()}
                        >
                          <Button
                            type="text"
                            size="small"
                            icon={<MoreOutlined />}
                            onClick={e => e.stopPropagation()}
                          />
                        </Dropdown>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* 主聊天区域 */}
        <div className="flex-1 flex flex-col">
          {/* 消息列表 */}
          <div className="flex-1 overflow-y-auto p-4">
            {messages.length === 0 ? (
              <div className="h-full flex items-center justify-center">
                <Empty
                  description="开始新的对话吧！"
                  image={Empty.PRESENTED_IMAGE_SIMPLE}
                />
              </div>
            ) : (
              <div className="space-y-4">
                {messages.map(renderMessage)}
                <div ref={messagesEndRef} />
              </div>
            )}
          </div>

          {/* 输入区域 */}
          <div className="border-t bg-white p-4">
            <div className="flex gap-3">
              <div className="flex-1">
                <SmartInput
                  value={inputValue}
                  onChange={setInputValue}
                  onSend={sendMessage}
                  disabled={isLoading}
                  placeholder="输入消息..."
                />
              </div>
              
              <VoiceInput
                onTranscript={handleVoiceInput}
                disabled={isLoading}
              />

              <Button
                onClick={generateEventFromConversation}
                disabled={isLoading || messages.length === 0 || eventParsing}
              >
                {eventParsing ? '解析中...' : '从对话生成事件'}
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* 从对话生成事件 - 预览/编辑表单 */}
      <Modal
        title="从对话生成事件"
        open={eventModalVisible}
        okText="保存到事件"
        cancelText="取消"
        onOk={handleEventModalOk}
        onCancel={() => setEventModalVisible(false)}
      >
        <Form
          form={eventForm}
          layout="vertical"
          initialValues={eventDraft}
        >
          <Form.Item
            name="title"
            label="事件标题"
            rules={[{ required: true, message: '请输入事件标题' }]}
          >
            <Input placeholder="请输入事件标题" />
          </Form.Item>

          <Form.Item
            name="description"
            label="事件描述"
          >
            <TextArea rows={3} placeholder="描述事件的细节" />
          </Form.Item>

          <Form.Item
            name="category"
            label="事件分类"
            rules={[{ required: true, message: '请选择事件分类' }]}
          >
            <Select placeholder="请选择分类">
              {EVENT_CATEGORIES.map(c => (
                <Option key={c} value={c}>{c}</Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item name="importance" label="重要性 (1-10)">
            <Slider min={1} max={10} marks={{ 1: '1', 5: '5', 10: '10' }} />
          </Form.Item>

          <Form.Item name="urgency" label="紧急程度 (1-10)">
            <Slider min={1} max={10} marks={{ 1: '1', 5: '5', 10: '10' }} />
          </Form.Item>

          <Form.Item name="dueDate" label="截止日期">
            <DatePicker className="w-full" placeholder="选择截止日期" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default AIChat