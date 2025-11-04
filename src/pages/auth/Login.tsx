import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Form,
  Input,
  Button,
  Checkbox,
  Typography,
  Space,
  Divider,
  Alert,
  App
} from 'antd'
import {
  UserOutlined,
  LockOutlined,
  GoogleOutlined,
  GithubOutlined
} from '@ant-design/icons'
import { mockLogin } from '../../lib/test-data'

const { Title, Text } = Typography

interface LoginForm {
  email: string
  password: string
  remember: boolean
}

const Login = () => {
  const [form] = Form.useForm()
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const { message } = App.useApp()

  const onFinish = async (values: LoginForm) => {
    setLoading(true)
    
    try {
      console.log('登录信息:', values)
      
      // 使用测试账号系统登录
      const result = await mockLogin(values.email, values.password)
      
      message.success(`欢迎回来，${result.user.fullName}！`)
      navigate('/dashboard')
      
    } catch (error: any) {
      console.error('登录失败:', error)
      message.error(error.message || '登录失败，请检查用户名和密码')
    } finally {
      setLoading(false)
    }
  }

  const handleSocialLogin = (provider: string) => {
    message.info(`${provider} 登录功能开发中...`)
    // TODO: 实现第三方登录
  }

  return (
    <div className="w-full">
      <div className="text-center mb-6">
        <Title level={3} className="mb-2">登录账户</Title>
        <Text type="secondary">
          使用您的邮箱和密码登录系统
        </Text>
      </div>

      {/* 测试账号提示 */}
      <Alert
        message="测试账号"
        description="管理员: admin@test.com | 普通用户: user@test.com | 密码: 123456"
        type="info"
        showIcon
        className="mb-4"
      />

      <Form
        form={form}
        name="login"
        onFinish={onFinish}
        layout="vertical"
        size="large"
        initialValues={{
          email: 'admin@test.com',
          password: '123456',
          remember: true
        }}
      >
        <Form.Item
          name="email"
          label="邮箱地址"
          rules={[
            { required: true, message: '请输入邮箱地址' },
            { type: 'email', message: '请输入有效的邮箱地址' }
          ]}
        >
          <Input
            prefix={<UserOutlined />}
            placeholder="请输入邮箱地址"
            autoComplete="email"
          />
        </Form.Item>

        <Form.Item
          name="password"
          label="密码"
          rules={[
            { required: true, message: '请输入密码' },
            { min: 6, message: '密码至少6位字符' }
          ]}
        >
          <Input.Password
            prefix={<LockOutlined />}
            placeholder="请输入密码"
            autoComplete="current-password"
          />
        </Form.Item>

        <Form.Item>
          <div className="flex items-center justify-between">
            <Form.Item name="remember" valuePropName="checked" noStyle>
              <Checkbox>记住我</Checkbox>
            </Form.Item>
            <Link to="/auth/forgot-password" className="text-blue-600 hover:text-blue-500">
              忘记密码？
            </Link>
          </div>
        </Form.Item>

        <Form.Item>
          <Button
            type="primary"
            htmlType="submit"
            loading={loading}
            block
            className="h-12"
          >
            {loading ? '登录中...' : '登录'}
          </Button>
        </Form.Item>
      </Form>

      <Divider>
        <Text type="secondary" className="text-sm">或者使用以下方式登录</Text>
      </Divider>

      {/* 第三方登录 */}
      <Space direction="vertical" className="w-full" size="middle">
        <Button
          block
          size="large"
          icon={<GoogleOutlined />}
          onClick={() => handleSocialLogin('Google')}
          className="h-12"
        >
          使用 Google 登录
        </Button>
        <Button
          block
          size="large"
          icon={<GithubOutlined />}
          onClick={() => handleSocialLogin('GitHub')}
          className="h-12"
        >
          使用 GitHub 登录
        </Button>
      </Space>

      <div className="text-center mt-6">
        <Text type="secondary">
          还没有账户？{' '}
          <Link to="/auth/register" className="text-blue-600 hover:text-blue-500 font-medium">
            立即注册
          </Link>
        </Text>
      </div>
    </div>
  )
}

export default Login