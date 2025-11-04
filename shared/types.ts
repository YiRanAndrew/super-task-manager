/**
 * 共享数据类型定义
 * 用于前端和后端之间的数据交换
 */

// ==================== 用户相关类型 ====================

export interface User {
  id: string
  email: string
  username: string
  avatar?: string
  createdAt: Date
  updatedAt: Date
}

export interface UserProfile extends User {
  preferences: UserPreferences
  statistics: UserStatistics
}

export interface UserPreferences {
  theme: 'light' | 'dark' | 'auto'
  language: 'zh-CN' | 'en-US'
  notifications: {
    email: boolean
    push: boolean
    taskReminders: boolean
    deadlineAlerts: boolean
  }
  aiSettings: {
    autoAnalysis: boolean
    voiceInput: boolean
    smartSuggestions: boolean
  }
}

export interface UserStatistics {
  totalTasks: number
  completedTasks: number
  totalProjects: number
  activeProjects: number
  productivityScore: number
  streakDays: number
}

// ==================== 消息和对话类型 ====================

export interface ChatMessage {
  id: string
  conversationId: string
  type: 'user' | 'ai' | 'system'
  content: string
  timestamp: Date
  status: 'sending' | 'sent' | 'delivered' | 'failed'
  attachments?: MessageAttachment[]
  metadata?: {
    tokens?: number
    model?: string
    processingTime?: number
    confidence?: number
  }
}

export interface MessageAttachment {
  id: string
  type: 'image' | 'file' | 'voice'
  name: string
  url: string
  size: number
  mimeType: string
  thumbnail?: string
}

export interface Conversation {
  id: string
  userId: string
  title: string
  description?: string
  createdAt: Date
  updatedAt: Date
  lastMessageAt: Date
  messageCount: number
  tags: string[]
  isArchived: boolean
  isPinned: boolean
}

export interface ConversationSummary {
  id: string
  title: string
  lastMessage: string
  lastMessageAt: Date
  messageCount: number
  unreadCount: number
}

// ==================== 任务相关类型 ====================

export interface Task {
  id: string
  userId: string
  title: string
  description?: string
  status: TaskStatus
  priority: TaskPriority
  category: string
  tags: string[]
  dueDate?: Date
  estimatedTime?: number // 分钟
  actualTime?: number // 分钟
  progress: number // 0-100
  createdAt: Date
  updatedAt: Date
  completedAt?: Date
  parentTaskId?: string
  subtasks?: Task[]
  attachments?: TaskAttachment[]
  aiAnalysis?: TaskAIAnalysis
}

export type TaskStatus = 
  | 'pending'     // 待处理
  | 'in_progress' // 进行中
  | 'blocked'     // 被阻塞
  | 'completed'   // 已完成
  | 'cancelled'   // 已取消
  | 'archived'    // 已归档

export type TaskPriority = 
  | 'low'         // 低优先级
  | 'medium'      // 中优先级
  | 'high'        // 高优先级
  | 'urgent'      // 紧急

export interface TaskAttachment {
  id: string
  taskId: string
  type: 'image' | 'file' | 'link' | 'note'
  name: string
  url?: string
  content?: string
  createdAt: Date
}

export interface TaskAIAnalysis {
  importance: number // 1-10
  urgency: number // 1-10
  complexity: number // 1-10
  estimatedTime: number // 分钟
  suggestedBreakdown: string[]
  relatedTasks: string[]
  recommendations: string[]
  confidence: number // 0-1
  analyzedAt: Date
}

// ==================== 事件相关类型 ====================

export interface Event {
  id: string
  userId: string
  title: string
  description?: string
  type: EventType
  startTime: Date
  endTime: Date
  location?: string
  isAllDay: boolean
  recurrence?: EventRecurrence
  reminders: EventReminder[]
  attendees?: string[]
  status: EventStatus
  createdAt: Date
  updatedAt: Date
  relatedTaskId?: string
}

export type EventType = 
  | 'meeting'     // 会议
  | 'deadline'    // 截止日期
  | 'reminder'    // 提醒
  | 'break'       // 休息
  | 'focus'       // 专注时间
  | 'review'      // 回顾

export type EventStatus = 
  | 'scheduled'   // 已安排
  | 'in_progress' // 进行中
  | 'completed'   // 已完成
  | 'cancelled'   // 已取消
  | 'postponed'   // 已推迟

export interface EventRecurrence {
  type: 'daily' | 'weekly' | 'monthly' | 'yearly'
  interval: number
  endDate?: Date
  count?: number
  daysOfWeek?: number[] // 0-6, 0为周日
}

export interface EventReminder {
  id: string
  type: 'notification' | 'email' | 'sms'
  minutesBefore: number
  isEnabled: boolean
}

// ==================== 项目相关类型 ====================

export interface Project {
  id: string
  userId: string
  name: string
  description?: string
  status: ProjectStatus
  priority: TaskPriority
  startDate: Date
  endDate?: Date
  progress: number // 0-100
  budget?: number
  tags: string[]
  color: string
  createdAt: Date
  updatedAt: Date
  tasks: Task[]
  members?: ProjectMember[]
}

export type ProjectStatus = 
  | 'planning'    // 规划中
  | 'active'      // 进行中
  | 'on_hold'     // 暂停
  | 'completed'   // 已完成
  | 'cancelled'   // 已取消

export interface ProjectMember {
  userId: string
  role: 'owner' | 'admin' | 'member' | 'viewer'
  joinedAt: Date
}

// ==================== 分析和统计类型 ====================

export interface ProductivityMetrics {
  date: Date
  tasksCompleted: number
  timeSpent: number // 分钟
  focusTime: number // 分钟
  distractionCount: number
  productivityScore: number // 0-100
  mood?: number // 1-5
  notes?: string
}

export interface TimeEntry {
  id: string
  userId: string
  taskId?: string
  projectId?: string
  description: string
  startTime: Date
  endTime?: Date
  duration: number // 分钟
  category: string
  tags: string[]
  createdAt: Date
}

export interface AnalyticsData {
  period: 'day' | 'week' | 'month' | 'quarter' | 'year'
  startDate: Date
  endDate: Date
  metrics: {
    totalTasks: number
    completedTasks: number
    completionRate: number
    averageTaskTime: number
    productivityTrend: number[]
    categoryDistribution: Record<string, number>
    priorityDistribution: Record<TaskPriority, number>
    timeDistribution: Record<string, number>
  }
}

// ==================== API响应类型 ====================

export interface APIResponse<T = any> {
  success: boolean
  data?: T
  error?: {
    code: string
    message: string
    details?: any
  }
  meta?: {
    total?: number
    page?: number
    limit?: number
    hasMore?: boolean
  }
}

export interface PaginationParams {
  page: number
  limit: number
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
  search?: string
  filters?: Record<string, any>
}

// ==================== 通知类型 ====================

export interface Notification {
  id: string
  userId: string
  type: NotificationType
  title: string
  message: string
  data?: any
  isRead: boolean
  createdAt: Date
  expiresAt?: Date
}

export type NotificationType = 
  | 'task_reminder'     // 任务提醒
  | 'deadline_alert'    // 截止日期警告
  | 'task_completed'    // 任务完成
  | 'project_update'    // 项目更新
  | 'system_message'    // 系统消息
  | 'ai_suggestion'     // AI建议

// ==================== 设置和配置类型 ====================

export interface AppSettings {
  version: string
  features: {
    aiChat: boolean
    voiceInput: boolean
    offlineMode: boolean
    analytics: boolean
    collaboration: boolean
  }
  limits: {
    maxTasksPerProject: number
    maxProjectsPerUser: number
    maxFileSize: number
    maxConversationHistory: number
  }
  ai: {
    models: {
      textGeneration: string
      imageGeneration: string
      speechRecognition: string
    }
    endpoints: Record<string, string>
  }
}

// ==================== 导出和导入类型 ====================

export interface ExportData {
  version: string
  exportedAt: Date
  userId: string
  data: {
    tasks: Task[]
    projects: Project[]
    conversations: Conversation[]
    events: Event[]
    settings: UserPreferences
  }
}

export interface ImportResult {
  success: boolean
  imported: {
    tasks: number
    projects: number
    conversations: number
    events: number
  }
  errors: string[]
  warnings: string[]
}

// ==================== 实用工具类型 ====================

export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P]
}

export type RequiredFields<T, K extends keyof T> = T & Required<Pick<T, K>>

export type OptionalFields<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>

export type Timestamp = Date | string | number