/**
 * 测试数据和模拟账号系统
 * 用于开发和演示阶段
 */

// 测试账号
export const TEST_ACCOUNTS = [
  {
    id: 'test-user-1',
    email: 'admin@test.com',
    password: '123456',
    fullName: '系统管理员',
    role: 'admin',
    avatar: 'https://trae-api-us.mchost.guru/api/ide/v1/text_to_image?prompt=professional%20business%20avatar%20portrait%20of%20admin%20user&image_size=square',
    createdAt: '2024-01-01T00:00:00Z'
  },
  {
    id: 'test-user-2',
    email: 'user@test.com',
    password: '123456',
    fullName: '普通用户',
    role: 'user',
    avatar: 'https://trae-api-us.mchost.guru/api/ide/v1/text_to_image?prompt=friendly%20professional%20user%20avatar%20portrait&image_size=square',
    createdAt: '2024-01-02T00:00:00Z'
  }
]

// 测试任务数据
export const TEST_TASKS = [
  {
    id: 'task-1',
    title: '完成项目需求分析',
    description: '分析客户需求，制定详细的项目计划和时间表',
    status: 'in_progress',
    priority: 'high',
    category: '工作',
    dueDate: '2024-12-30T18:00:00Z',
    progress: 75,
    userId: 'test-user-1',
    createdAt: '2024-12-20T09:00:00Z',
    updatedAt: '2024-12-25T14:30:00Z'
  },
  {
    id: 'task-2',
    title: '学习React新特性',
    description: '深入学习React 18的新特性，包括Concurrent Features和Suspense',
    status: 'pending',
    priority: 'medium',
    category: '学习',
    dueDate: '2024-12-28T20:00:00Z',
    progress: 30,
    userId: 'test-user-1',
    createdAt: '2024-12-22T10:15:00Z',
    updatedAt: '2024-12-25T16:45:00Z'
  },
  {
    id: 'task-3',
    title: '健身计划执行',
    description: '每周至少3次健身，包括有氧运动和力量训练',
    status: 'completed',
    priority: 'low',
    category: '健康',
    dueDate: '2024-12-25T19:00:00Z',
    progress: 100,
    userId: 'test-user-1',
    createdAt: '2024-12-15T08:00:00Z',
    updatedAt: '2024-12-25T19:00:00Z'
  }
]

// 测试事件数据
export const TEST_EVENTS = [
  {
    id: 'event-1',
    title: '项目启动会议',
    description: '与团队讨论项目目标、时间安排和资源分配',
    startTime: '2024-12-26T09:00:00Z',
    endTime: '2024-12-26T11:00:00Z',
    location: '会议室A',
    type: 'meeting',
    status: 'scheduled',
    attendees: ['admin@test.com', 'user@test.com'],
    userId: 'test-user-1',
    createdAt: '2024-12-20T15:30:00Z'
  },
  {
    id: 'event-2',
    title: '技术分享会',
    description: '分享最新的前端开发技术和最佳实践',
    startTime: '2024-12-27T14:00:00Z',
    endTime: '2024-12-27T16:00:00Z',
    location: '在线会议',
    type: 'workshop',
    status: 'scheduled',
    attendees: ['admin@test.com'],
    userId: 'test-user-1',
    createdAt: '2024-12-21T11:20:00Z'
  },
  {
    id: 'event-3',
    title: '年终总结',
    description: '回顾今年的工作成果和个人成长',
    startTime: '2024-12-31T16:00:00Z',
    endTime: '2024-12-31T18:00:00Z',
    location: '办公室',
    type: 'personal',
    status: 'scheduled',
    attendees: ['admin@test.com'],
    userId: 'test-user-1',
    createdAt: '2024-12-23T13:45:00Z'
  }
]

// 测试进度数据
export const TEST_PROGRESS = [
  {
    id: 'progress-1',
    taskId: 'task-1',
    date: '2024-12-25',
    progress: 75,
    timeSpent: 240, // 分钟
    notes: '完成了需求收集和初步分析，明天开始制定详细计划',
    userId: 'test-user-1',
    createdAt: '2024-12-25T18:00:00Z'
  },
  {
    id: 'progress-2',
    taskId: 'task-2',
    date: '2024-12-24',
    progress: 30,
    timeSpent: 120,
    notes: '学习了Concurrent Features的基本概念',
    userId: 'test-user-1',
    createdAt: '2024-12-24T20:30:00Z'
  }
]

// 测试分类数据
export const TEST_CATEGORIES = [
  {
    id: 'cat-1',
    name: '工作',
    color: '#1890ff',
    icon: 'briefcase',
    userId: 'test-user-1'
  },
  {
    id: 'cat-2',
    name: '学习',
    color: '#52c41a',
    icon: 'book',
    userId: 'test-user-1'
  },
  {
    id: 'cat-3',
    name: '健康',
    color: '#fa541c',
    icon: 'heart',
    userId: 'test-user-1'
  },
  {
    id: 'cat-4',
    name: '个人',
    color: '#722ed1',
    icon: 'user',
    userId: 'test-user-1'
  }
]

// 模拟登录函数
export const mockLogin = async (email: string, password: string): Promise<any> => {
  // 模拟网络延迟
  await new Promise(resolve => setTimeout(resolve, 1000))

  const user = TEST_ACCOUNTS.find(account => 
    account.email === email && account.password === password
  )

  if (!user) {
    throw new Error('邮箱或密码错误')
  }

  // 模拟JWT token
  const token = `mock-jwt-token-${user.id}-${Date.now()}`
  
  // 存储到localStorage
  localStorage.setItem('auth_token', token)
  localStorage.setItem('current_user', JSON.stringify({
    id: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
    avatar: user.avatar
  }))

  return {
    user: {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      avatar: user.avatar
    },
    token
  }
}

// 模拟注册函数
export const mockRegister = async (userData: {
  fullName: string
  email: string
  password: string
}): Promise<any> => {
  // 模拟网络延迟
  await new Promise(resolve => setTimeout(resolve, 1200))

  // 检查邮箱是否已存在
  const existingUser = TEST_ACCOUNTS.find(account => account.email === userData.email)
  if (existingUser) {
    throw new Error('该邮箱已被注册')
  }

  // 创建新用户
  const newUser = {
    id: `user-${Date.now()}`,
    email: userData.email,
    fullName: userData.fullName,
    role: 'user',
    avatar: 'https://trae-api-us.mchost.guru/api/ide/v1/text_to_image?prompt=friendly%20professional%20new%20user%20avatar%20portrait&image_size=square',
    createdAt: new Date().toISOString()
  }

  // 模拟JWT token
  const token = `mock-jwt-token-${newUser.id}-${Date.now()}`
  
  // 存储到localStorage
  localStorage.setItem('auth_token', token)
  localStorage.setItem('current_user', JSON.stringify(newUser))

  return {
    user: newUser,
    token
  }
}

// 获取当前用户
export const getCurrentUser = (): any | null => {
  const userStr = localStorage.getItem('current_user')
  return userStr ? JSON.parse(userStr) : null
}

// 检查是否已登录
export const isAuthenticated = (): boolean => {
  const token = localStorage.getItem('auth_token')
  const user = getCurrentUser()
  return !!(token && user)
}

// 登出
export const logout = (): void => {
  localStorage.removeItem('auth_token')
  localStorage.removeItem('current_user')
}

// 获取用户的任务数据
export const getUserTasks = (userId: string) => {
  return TEST_TASKS.filter(task => task.userId === userId)
}

// 获取用户的事件数据
export const getUserEvents = (userId: string) => {
  return TEST_EVENTS.filter(event => event.userId === userId)
}

// 获取用户的进度数据
export const getUserProgress = (userId: string) => {
  return TEST_PROGRESS.filter(progress => progress.userId === userId)
}

// 获取用户的分类数据
export const getUserCategories = (userId: string) => {
  return TEST_CATEGORIES.filter(category => category.userId === userId)
}

// 初始化测试数据到localStorage
export const initTestData = (): void => {
  // 只在没有数据时初始化
  if (!localStorage.getItem('test_data_initialized')) {
    localStorage.setItem('test_tasks', JSON.stringify(TEST_TASKS))
    localStorage.setItem('test_events', JSON.stringify(TEST_EVENTS))
    localStorage.setItem('test_progress', JSON.stringify(TEST_PROGRESS))
    localStorage.setItem('test_categories', JSON.stringify(TEST_CATEGORIES))
    localStorage.setItem('test_data_initialized', 'true')
    
    console.log('测试数据已初始化')
  }
}