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
  Progress,
  App
} from 'antd'
import {
  UserOutlined,
  LockOutlined,
  MailOutlined,
  GoogleOutlined,
  GithubOutlined
} from '@ant-design/icons'
import { mockRegister } from '../../lib/test-data'

const { Title, Text } = Typography

interface RegisterForm {
  fullName: string
  email: string
  password: string
  confirmPassword: string
  agreement: boolean
}

const Register = () => {
  const [form] = Form.useForm()
  const [loading, setLoading] = useState(false)
  const [passwordStrength, setPasswordStrength] = useState(0)
  const navigate = useNavigate()
  const { message } = App.useApp()

  // 密码强度检测
  const checkPasswordStrength = (password: string) => {
    let strength = 0
    if (password.length >= 8) strength += 25
    if (/[a-z]/.test(password)) strength += 25
    if (/[A-Z]/.test(password)) strength += 25
    if (/[0-9]/.test(password)) strength += 25
    
    setPasswordStrength(strength)
    return strength
  }

  const getPasswordStrengthColor = () => {
    if (passwordStrength < 50) return '#ff4d4f'
    if (passwordStrength < 75) return '#faad14'
    return '#52c41a'
  }

  const getPasswordStrengthText = () => {
    if (passwordStrength < 25) return '弱'
    if (passwordStrength < 50) return '较弱'
    if (passwordStrength < 75) return '中等'
    return '强'
  }

  const onFinish = async (values: RegisterForm) => {
    setLoading(true)
    
    try {
      console.log('注册信息:', values)
      
      // 使用测试账号系统注册
      const result = await mockRegister({
        fullName: values.fullName,
        email: values.email,
        password: values.password
      })
      
      message.success(`注册成功！欢迎加入，${result.user.fullName}`)
      navigate('/dashboard')
      
    } catch (error: any) {
      console.error('注册失败:', error)
      message.error(error.message || '注册失败，请稍后重试')
    } finally {
      setLoading(false)
    }
  }

  const handleSocialRegister = (provider: string) => {
    message.info(`${provider} 注册功能开发中...`)
    // TODO: 实现第三方注册
  }

  return (
    <div className="w-full">
      <div className="text-center mb-6">
        <Title level={3} className="mb-2">创建账户</Title>
        <Text type="secondary">
          填写以下信息创建您的账户
        </Text>
      </div>

      <Form
        form={form}
        name="register"
        onFinish={onFinish}
        layout="vertical"
        size="large"
        scrollToFirstError
      >
        <Form.Item
          name="fullName"
          label="姓名"
          rules={[
            { required: true, message: '请输入您的姓名' },
            { min: 2, message: '姓名至少2个字符' },
            { max: 20, message: '姓名不能超过20个字符' }
          ]}
        >
          <Input
            prefix={<UserOutlined />}
            placeholder="请输入您的姓名"
            autoComplete="name"
          />
        </Form.Item>

        <Form.Item
          name="email"
          label="邮箱地址"
          rules={[
            { required: true, message: '请输入邮箱地址' },
            { type: 'email', message: '请输入有效的邮箱地址' }
          ]}
        >
          <Input
            prefix={<MailOutlined />}
            placeholder="请输入邮箱地址"
            autoComplete="email"
          />
        </Form.Item>

        <Form.Item
          name="password"
          label="密码"
          rules={[
            { required: true, message: '请输入密码' },
            { min: 6, message: '密码至少6位字符' },
            {
              validator: (_, value) => {
                if (value && checkPasswordStrength(value) < 50) {
                  return Promise.reject(new Error('密码强度太弱，请包含大小写字母和数字'))
                }
                return Promise.resolve()
              }
            }
          ]}
        >
          <div>
            <Input.Password
              prefix={<LockOutlined />}
              placeholder="请输入密码"
              autoComplete="new-password"
              onChange={(e) => checkPasswordStrength(e.target.value)}
            />
            {passwordStrength > 0 && (
              <div className="mt-2">
                <Progress
                  percent={passwordStrength}
                  size="small"
                  strokeColor={getPasswordStrengthColor()}
                  showInfo={false}
                />
                <Text type="secondary" className="text-xs">
                  密码强度: {getPasswordStrengthText()}
                </Text>
              </div>
            )}
          </div>
        </Form.Item>

        <Form.Item
          name="confirmPassword"
          label="确认密码"
          dependencies={['password']}
          rules={[
            { required: true, message: '请确认密码' },
            ({ getFieldValue }) => ({
              validator(_, value) {
                if (!value || getFieldValue('password') === value) {
                  return Promise.resolve()
                }
                return Promise.reject(new Error('两次输入的密码不一致'))
              }
            })
          ]}
        >
          <Input.Password
            prefix={<LockOutlined />}
            placeholder="请再次输入密码"
            autoComplete="new-password"
          />
        </Form.Item>

        <Form.Item
          name="agreement"
          valuePropName="checked"
          rules={[
            {
              validator: (_, value) =>
                value ? Promise.resolve() : Promise.reject(new Error('请同意用户协议'))
            }
          ]}
        >
          <Checkbox>
            我已阅读并同意{' '}
            <Link to="/terms" className="text-blue-600 hover:text-blue-500">
              用户协议
            </Link>
            {' '}和{' '}
            <Link to="/privacy" className="text-blue-600 hover:text-blue-500">
              隐私政策
            </Link>
          </Checkbox>
        </Form.Item>

        <Form.Item>
          <Button
            type="primary"
            htmlType="submit"
            loading={loading}
            block
            className="h-12"
          >
            {loading ? '注册中...' : '创建账户'}
          </Button>
        </Form.Item>
      </Form>

      <Divider>
        <Text type="secondary" className="text-sm">或者使用以下方式注册</Text>
      </Divider>

      {/* 第三方注册 */}
      <Space direction="vertical" className="w-full" size="middle">
        <Button
          block
          size="large"
          icon={<GoogleOutlined />}
          onClick={() => handleSocialRegister('Google')}
          className="h-12"
        >
          使用 Google 注册
        </Button>
        <Button
          block
          size="large"
          icon={<GithubOutlined />}
          onClick={() => handleSocialRegister('GitHub')}
          className="h-12"
        >
          使用 GitHub 注册
        </Button>
      </Space>

      <div className="text-center mt-6">
        <Text type="secondary">
          已有账户？{' '}
          <Link to="/auth/login" className="text-blue-600 hover:text-blue-500 font-medium">
            立即登录
          </Link>
        </Text>
      </div>
    </div>
  )
}

export default Register