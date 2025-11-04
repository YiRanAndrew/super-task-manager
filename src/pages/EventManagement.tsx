import React, { useEffect, useState } from 'react'
import dayjs from 'dayjs'
import {
  Card,
  Button,
  Table,
  Space,
  Typography,
  Tag,
  Modal,
  Form,
  Input,
  Select,
  DatePicker,
  Slider,
  App,
  Popconfirm
} from 'antd'
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  EyeOutlined
} from '@ant-design/icons'
import { EventStore, LocalEvent, EVENT_CATEGORIES } from '../lib/event-store'

const { Title, Text } = Typography
const { TextArea } = Input
const { Option } = Select

// 统一采用本地事件类型 LocalEvent（来源于 EventStore）
type Event = LocalEvent

const EventManagement = () => {
  const { message } = App.useApp()
  const [events, setEvents] = useState<Event[]>([])
  
  const [modalVisible, setModalVisible] = useState(false)
  const [editingEvent, setEditingEvent] = useState<Event | null>(null)
  const [form] = Form.useForm()

  const categories = [...EVENT_CATEGORIES]

  // 首次加载时从 EventStore 读取数据
  useEffect(() => {
    try {
      const list = EventStore.getAll()
      setEvents(list)
    } catch (e) {
      console.warn('加载本地事件失败:', e)
    }
  }, [])
  
  const statusMap = {
    pending: { text: '待开始', color: 'default' },
    in_progress: { text: '进行中', color: 'processing' },
    completed: { text: '已完成', color: 'success' },
    cancelled: { text: '已取消', color: 'error' }
  }

  const columns = [
    {
      title: '事件标题',
      dataIndex: 'title',
      key: 'title',
      render: (text: string, record: Event) => (
        <div>
          <Text strong>{text}</Text>
          <br />
          <Text type="secondary" className="text-xs">
            {record.description}
          </Text>
        </div>
      )
    },
    {
      title: '重要性',
      dataIndex: 'importance',
      key: 'importance',
      width: 100,
      render: (value: number) => (
        <Tag color={value >= 8 ? 'red' : value >= 6 ? 'orange' : 'green'}>
          {value}/10
        </Tag>
      )
    },
    {
      title: '紧急程度',
      dataIndex: 'urgency',
      key: 'urgency',
      width: 100,
      render: (value: number) => (
        <Tag color={value >= 8 ? 'red' : value >= 6 ? 'orange' : 'green'}>
          {value}/10
        </Tag>
      )
    },
    {
      title: '分类',
      dataIndex: 'category',
      key: 'category',
      width: 80,
      render: (category: string) => <Tag>{category}</Tag>
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status: keyof typeof statusMap) => (
        <Tag color={statusMap[status].color}>
          {statusMap[status].text}
        </Tag>
      )
    },
    {
      title: '截止日期',
      dataIndex: 'dueDate',
      key: 'dueDate',
      width: 120,
      render: (date: string) => date || '-'
    },
    {
      title: '操作',
      key: 'actions',
      width: 150,
      render: (_, record: Event) => (
        <Space size="small">
          <Button
            type="text"
            icon={<EyeOutlined />}
            size="small"
            onClick={() => handleViewEvent(record)}
          />
          <Button
            type="text"
            icon={<EditOutlined />}
            size="small"
            onClick={() => handleEditEvent(record)}
          />
          <Popconfirm
            title="确定删除这个事件吗？"
            onConfirm={() => handleDeleteEvent(record.id)}
            okText="确定"
            cancelText="取消"
          >
            <Button
              type="text"
              icon={<DeleteOutlined />}
              size="small"
              danger
            />
          </Popconfirm>
        </Space>
      )
    }
  ]

  const handleCreateEvent = () => {
    setEditingEvent(null)
    form.resetFields()
    setModalVisible(true)
  }

  const handleEditEvent = (event: Event) => {
    setEditingEvent(event)
    form.setFieldsValue({
      ...event,
      // AntD v5 的 DatePicker 基于 dayjs，需要传入 dayjs 实例而不是原生 Date
      dueDate: event.dueDate ? dayjs(event.dueDate) : null
    })
    setModalVisible(true)
  }

  const handleViewEvent = (event: Event) => {
    // TODO: 实现事件详情查看
    message.info('事件详情功能开发中...')
  }

  const handleDeleteEvent = (id: string) => {
    try {
      EventStore.remove(id)
      setEvents(EventStore.getAll())
      message.success('事件已删除')
    } catch (e) {
      console.error('删除事件失败:', e)
      message.error('删除事件失败')
    }
  }

  const handleModalOk = async () => {
    try {
      const values = await form.validateFields()
      const dueDate = values.dueDate ? values.dueDate.format('YYYY-MM-DD') : undefined
      
      if (editingEvent) {
        // 编辑事件
        try {
          EventStore.update(editingEvent.id, { ...values, dueDate })
          setEvents(EventStore.getAll())
          message.success('事件已更新')
        } catch (e) {
          console.error('更新事件失败:', e)
          message.error('更新事件失败')
          return
        }
      } else {
        // 创建新事件
        try {
          EventStore.add({ ...values, dueDate })
          setEvents(EventStore.getAll())
          message.success('事件已创建')
        } catch (e) {
          console.error('创建事件失败:', e)
          message.error((e as Error)?.message || '创建事件失败')
          return
        }
      }
      
      setModalVisible(false)
    } catch (error) {
      console.error('表单验证失败:', error)
    }
  }

  return (
    <div className="space-y-6">
      {/* 页面标题和操作 */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <Title level={2} className="mb-2">事件管理</Title>
          <Text type="secondary">创建和管理您的重要事件，AI将帮助分析价值和优先级</Text>
        </div>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={handleCreateEvent}
        >
          新建事件
        </Button>
      </div>

      {/* 事件列表 */}
      <Card>
        <Table
          columns={columns}
          dataSource={events}
          rowKey="id"
          pagination={{
            pageSize: 10,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total) => `共 ${total} 个事件`
          }}
        />
      </Card>

      {/* 创建/编辑事件模态框 */}
      <Modal
        title={editingEvent ? '编辑事件' : '创建新事件'}
        open={modalVisible}
        onOk={handleModalOk}
        onCancel={() => setModalVisible(false)}
        width={600}
        okText="保存"
        cancelText="取消"
      >
        <Form
          form={form}
          layout="vertical"
          initialValues={{
            importance: 5,
            urgency: 5,
            category: '工作'
          }}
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
            rules={[{ required: true, message: '请输入事件描述' }]}
          >
            <TextArea
              rows={3}
              placeholder="详细描述这个事件的内容、目标和要求"
            />
          </Form.Item>

          <Form.Item
            name="category"
            label="事件分类"
            rules={[{ required: true, message: '请选择事件分类' }]}
          >
            <Select placeholder="请选择分类">
              {categories.map(category => (
                <Option key={category} value={category}>
                  {category}
                </Option>
              ))}
            </Select>
          </Form.Item>

          <Form.Item
            name="importance"
            label="重要性评分 (1-10)"
          >
            <Slider
              min={1}
              max={10}
              marks={{
                1: '1',
                5: '5',
                10: '10'
              }}
            />
          </Form.Item>

          <Form.Item
            name="urgency"
            label="紧急程度评分 (1-10)"
          >
            <Slider
              min={1}
              max={10}
              marks={{
                1: '1',
                5: '5',
                10: '10'
              }}
            />
          </Form.Item>

          <Form.Item
            name="dueDate"
            label="截止日期"
          >
            <DatePicker
              className="w-full"
              placeholder="选择截止日期"
            />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}

export default EventManagement