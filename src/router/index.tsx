import { createBrowserRouter, Navigate } from 'react-router-dom'
import { Suspense } from 'react'
import { Spin } from 'antd'

// 布局组件
import MainLayout from '../layouts/MainLayout'
import AuthLayout from '../layouts/AuthLayout'

// 页面组件
import Dashboard from '../pages/Dashboard'
import Login from '../pages/auth/Login'
import Register from '../pages/auth/Register'
import AIChat from '../pages/AIChat'
import EventManagement from '../pages/EventManagement'
import TaskBreakdown from '../pages/TaskBreakdown'
import Schedule from '../pages/Schedule'
import Progress from '../pages/Progress'
import Analytics from '../pages/Analytics'
import Settings from '../pages/Settings'
import NotFound from '../pages/NotFound'

// 加载组件
const PageLoading = () => (
  <div className="flex items-center justify-center min-h-screen">
    <Spin size="large" tip="页面加载中..." />
  </div>
)

// 路由配置
export const router = createBrowserRouter([
  {
    path: '/',
    element: <Navigate to="/dashboard" replace />
  },
  {
    path: '/auth',
    element: <AuthLayout />,
    children: [
      {
        index: true,
        element: <Navigate to="/auth/login" replace />
      },
      {
        path: 'login',
        element: (
          <Suspense fallback={<PageLoading />}>
            <Login />
          </Suspense>
        )
      },
      {
        path: 'register',
        element: (
          <Suspense fallback={<PageLoading />}>
            <Register />
          </Suspense>
        )
      }
    ]
  },
  {
    path: '/',
    element: <MainLayout />,
    children: [
      {
        path: 'dashboard',
        element: (
          <Suspense fallback={<PageLoading />}>
            <Dashboard />
          </Suspense>
        )
      },
      {
        path: 'ai-chat',
        element: (
          <Suspense fallback={<PageLoading />}>
            <AIChat />
          </Suspense>
        )
      },
      {
        path: 'events',
        element: (
          <Suspense fallback={<PageLoading />}>
            <EventManagement />
          </Suspense>
        )
      },
      {
        path: 'tasks',
        element: (
          <Suspense fallback={<PageLoading />}>
            <TaskBreakdown />
          </Suspense>
        )
      },
      {
        path: 'schedule',
        element: (
          <Suspense fallback={<PageLoading />}>
            <Schedule />
          </Suspense>
        )
      },
      {
        path: 'progress',
        element: (
          <Suspense fallback={<PageLoading />}>
            <Progress />
          </Suspense>
        )
      },
      {
        path: 'analytics',
        element: (
          <Suspense fallback={<PageLoading />}>
            <Analytics />
          </Suspense>
        )
      },
      {
        path: 'settings',
        element: (
          <Suspense fallback={<PageLoading />}>
            <Settings />
          </Suspense>
        )
      }
    ]
  },
  {
    path: '*',
    element: (
      <Suspense fallback={<PageLoading />}>
        <NotFound />
      </Suspense>
    )
  }
])

export default router