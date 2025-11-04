import { useState, useEffect } from 'react'
import dayjs from 'dayjs'
import {
  Card,
  Row,
  Col,
  Statistic,
  Progress,
  List,
  Button,
  Space,
  Typography,
  Badge,
  Tag,
  Avatar,
  Divider,
  Empty,
  Select
} from 'antd'
import {
  PlusOutlined,
  CheckCircleOutlined,
  ClockCircleOutlined,
  FireOutlined,
  TrophyOutlined,
  CalendarOutlined,
  MessageOutlined
} from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import { 
  getCurrentUser, 
  getUserTasks, 
  initTestData 
} from '../lib/test-data'
import { EventStore, LocalEvent, EVENT_CATEGORIES } from '../lib/event-store'

const { Title, Text } = Typography

const Dashboard = () => {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(true)
  const [currentUser, setCurrentUser] = useState<any>(null)
  const [tasks, setTasks] = useState<any[]>([])
  const [events, setEvents] = useState<LocalEvent[]>([])
  // 分类筛选（持久化到 localStorage）
  const CATEGORY_FILTER_KEY = 'dashboardCategoryFilter'
  const [categoryFilter, setCategoryFilter] = useState<string>(() => {
    try {
      const v = localStorage.getItem(CATEGORY_FILTER_KEY)
      const allowed = ['全部', ...EVENT_CATEGORIES]
      return v && allowed.includes(v) ? v : '全部'
    } catch {
      return '全部'
    }
  })
  const [stats, setStats] = useState({
    totalTasks: 0,
    completedTasks: 0,
    todayTasks: 0,
    urgentTasks: 0
  })

  useEffect(() => {
    // 初始化测试数据
    initTestData()
    
    // 无论是否登录，都加载本地事件，确保“今日截止事件”始终可见
    try {
      const localEvents = EventStore.getAll()
      setEvents(localEvents)
    } catch (e) {
      console.warn('读取本地事件失败:', e)
      setEvents([])
    }

    // 获取当前用户（仅影响任务统计，不影响事件展示）
    const user = getCurrentUser()
    if (user) {
      setCurrentUser(user)
      
      // 获取用户数据
      const userTasks = getUserTasks(user.id)
      setTasks(userTasks)
      
      // 计算统计数据（使用本地时区日历，避免UTC偏移）
      const totalTasks = userTasks.length
      const completedTasks = userTasks.filter(task => task.status === 'completed').length
      const todayStr = dayjs().format('YYYY-MM-DD')
      const todayTasks = userTasks.filter(task => {
        try {
          const taskDate = dayjs(task.dueDate).format('YYYY-MM-DD')
          return taskDate === todayStr
        } catch {
          return false
        }
      }).length
      const urgentTasks = userTasks.filter(task => task.priority === 'high' && task.status !== 'completed').length
      
      setStats({
        totalTasks,
        completedTasks,
        todayTasks,
        urgentTasks
      })
    }
    
    // 模拟加载延迟
    const timer = setTimeout(() => {
      setLoading(false)
    }, 800)

    return () => clearTimeout(timer)
  }, [])

  // 持久化筛选偏好
  useEffect(() => {
    try {
      localStorage.setItem(CATEGORY_FILTER_KEY, categoryFilter)
    } catch {}
  }, [categoryFilter])

  const completionRate = stats.totalTasks > 0 ? Math.round((stats.completedTasks / stats.totalTasks) * 100) : 0

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high': return 'red'
      case 'medium': return 'orange'
      case 'low': return 'green'
      default: return 'default'
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed': return <CheckCircleOutlined className="text-green-500" />
      case 'in_progress': return <ClockCircleOutlined className="text-blue-500" />
      default: return <ClockCircleOutlined className="text-gray-400" />
    }
  }

  // 今日截止事件（以 dueDate 为准）
  // 使用本地时区计算今日日期，避免 UTC 偏移导致的日期不匹配
  const todayDate = dayjs().format('YYYY-MM-DD')
  const baseTodayDueEvents = events
    .filter(e => e.dueDate === todayDate)
    .sort((a, b) => {
      // 重要性、紧急程度综合排序（示例）：优先显示更重要/更紧急的
      const scoreA = (a.importance ?? 5) + (a.urgency ?? 5)
      const scoreB = (b.importance ?? 5) + (b.urgency ?? 5)
      return scoreB - scoreA
    })
    .slice(0, 3)

  // 设置偏好：未登录时是否展示“今日截止事件”
  let showEventsPref = true
  try {
    const v = localStorage.getItem('showEventsWhenLoggedOut')
    showEventsPref = v === null ? true : v === 'true'
  } catch {}
  const shouldShowEvents = !!currentUser || showEventsPref
  const visibleTodayDueEvents = shouldShowEvents ? baseTodayDueEvents : []
  const effectiveTodayDueEvents = categoryFilter === '全部'
    ? visibleTodayDueEvents
    : visibleTodayDueEvents.filter(e => e.category === categoryFilter)

  const handleMarkStatus = (id: string, status: 'in_progress' | 'completed') => {
    try {
      EventStore.update(id, { status })
      setEvents(EventStore.getAll())
    } catch (e) {
      console.error('更新事件状态失败:', e)
    }
  }

  const getEventStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircleOutlined className="text-green-500" />
      case 'in_progress':
        return <ClockCircleOutlined className="text-blue-500" />
      default:
        return <ClockCircleOutlined className="text-gray-400" />
    }
  }

  return (
    <div className="space-y-6">
      {/* 页面标题和快速操作 */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <Title level={2} className="mb-2">控制台</Title>
          <Text type="secondary">
            欢迎回来，{currentUser?.fullName || '用户'}！今天让我们高效完成任务吧 🚀
          </Text>
        </div>
        <Space>
          <Button 
            type="primary" 
            icon={<MessageOutlined />}
            onClick={() => navigate('/ai-chat')}
          >
            AI助手
          </Button>
          <Button 
            type="primary" 
            icon={<PlusOutlined />}
            onClick={() => navigate('/events')}
          >
            新建事件
          </Button>
        </Space>
      </div>

      {/* 统计卡片 */}
      <Row gutter={[16, 16]}>
        <Col xs={12} sm={6}>
          <Card loading={loading}>
            <Statistic
              title="总任务数"
              value={stats.totalTasks}
              prefix={<CheckCircleOutlined />}
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card loading={loading}>
            <Statistic
              title="已完成"
              value={stats.completedTasks}
              prefix={<TrophyOutlined />}
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card loading={loading}>
            <Statistic
              title="今日任务"
              value={stats.todayTasks}
              prefix={<CalendarOutlined />}
              valueStyle={{ color: '#722ed1' }}
            />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card loading={loading}>
            <Statistic
              title="紧急任务"
              value={stats.urgentTasks}
              prefix={<FireOutlined />}
              valueStyle={{ color: '#f5222d' }}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]}>
        {/* 完成进度 */}
        <Col xs={24} lg={8}>
          <Card title="今日完成进度" loading={loading}>
            <div className="text-center">
              <Progress
                type="circle"
                percent={completionRate}
                size={120}
                strokeColor={{
                  '0%': '#108ee9',
                  '100%': '#87d068',
                }}
              />
              <div className="mt-4">
                <Text strong className="text-lg">{completionRate}%</Text>
                <br />
                <Text type="secondary">
                  {stats.completedTasks}/{stats.totalTasks} 个任务
                </Text>
              </div>
            </div>
          </Card>
        </Col>

        {/* 最近任务 */}
        <Col xs={24} lg={8}>
          <Card 
            title="最近任务" 
            loading={loading}
            extra={
              <Button type="link" onClick={() => navigate('/tasks')}>
                查看全部
              </Button>
            }
          >
            {tasks.length > 0 ? (
              <List
                dataSource={tasks.slice(0, 3)}
                renderItem={(task) => (
                  <List.Item className="px-0">
                    <List.Item.Meta
                      avatar={getStatusIcon(task.status)}
                      title={
                        <Space>
                          <Text className={task.status === 'completed' ? 'line-through text-gray-400' : ''}>
                            {task.title}
                          </Text>
                          <Badge color={getPriorityColor(task.priority)} />
                        </Space>
                      }
                      description={
                        <Text type="secondary" className="text-xs">
                          截止: {new Date(task.dueDate).toLocaleDateString()}
                        </Text>
                      }
                    />
                  </List.Item>
                )}
              />
            ) : (
              <Empty 
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description="暂无任务"
                className="py-4"
              />
            )}
          </Card>
        </Col>

        {/* 今日截止事件（来自 EventStore） */}
        <Col xs={24} lg={8}>
          <Card 
            title="今日截止事件" 
            loading={loading}
            extra={
              <Space size={8} wrap>
                <Select
                  aria-label="分类筛选"
                  size="small"
                  style={{ minWidth: 120 }}
                  value={categoryFilter}
                  onChange={(v) => setCategoryFilter(v)}
                  options={['全部', ...EVENT_CATEGORIES].map(c => ({ label: c, value: c }))}
                  data-testid="dashboard-category-filter"
                />
                <Button type="link" onClick={() => navigate('/schedule')}>
                  查看日历
                </Button>
              </Space>
            }
          >
            {effectiveTodayDueEvents.length > 0 ? (
              <List
                dataSource={effectiveTodayDueEvents}
                renderItem={(event) => (
                  <List.Item className="px-0">
                    <List.Item.Meta
                      avatar={getEventStatusIcon(event.status)}
                      title={
                        <div className="flex items-center gap-2 min-w-0">
                          <Text
                            className="flex-1 truncate"
                            ellipsis={{ tooltip: event.title }}
                          >
                            {event.title}
                          </Text>
                          <Tag color="blue">{event.category}</Tag>
                        </div>
                      }
                      description={
                        <Text type="secondary" className="text-xs">
                          截止日期：{event.dueDate ?? '-'}（重要 {event.importance}/10 · 紧急 {event.urgency}/10）
                        </Text>
                      }
                    />
                    <Space>
                      <Button size="small" type="link" onClick={() => handleMarkStatus(event.id, 'in_progress')}>
                        进行中
                      </Button>
                      <Button size="small" type="link" onClick={() => handleMarkStatus(event.id, 'completed')}>
                        完成
                      </Button>
                      <Button size="small" type="link" onClick={() => navigate('/events')}>
                        查看
                      </Button>
                    </Space>
                  </List.Item>
                )}
              />
            ) : (
              <Empty 
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description={shouldShowEvents ? '今日暂无截止事件' : '未登录时显示事件已在设置中关闭'}
                className="py-4"
              />
            )}
          </Card>
        </Col>
      </Row>

      {/* 快速操作区域 */}
      <Card title="快速操作">
        <Row gutter={[16, 16]}>
          <Col xs={12} sm={6}>
            <Button 
              block 
              size="large" 
              className="h-20 flex flex-col items-center justify-center"
              onClick={() => navigate('/ai-chat')}
            >
              <MessageOutlined className="text-2xl mb-1" />
              <Text>AI对话</Text>
            </Button>
          </Col>
          <Col xs={12} sm={6}>
            <Button 
              block 
              size="large" 
              className="h-20 flex flex-col items-center justify-center"
              onClick={() => navigate('/events')}
            >
              <PlusOutlined className="text-2xl mb-1" />
              <Text>新建事件</Text>
            </Button>
          </Col>
          <Col xs={12} sm={6}>
            <Button 
              block 
              size="large" 
              className="h-20 flex flex-col items-center justify-center"
              onClick={() => navigate('/schedule')}
            >
              <CalendarOutlined className="text-2xl mb-1" />
              <Text>查看日程</Text>
            </Button>
          </Col>
          <Col xs={12} sm={6}>
            <Button 
              block 
              size="large" 
              className="h-20 flex flex-col items-center justify-center"
              onClick={() => navigate('/analytics')}
            >
              <TrophyOutlined className="text-2xl mb-1" />
              <Text>效率分析</Text>
            </Button>
          </Col>
        </Row>
      </Card>
    </div>
  )
}

export default Dashboard