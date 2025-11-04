/**
 * PWA功能管理
 * 包括Service Worker注册、离线检测、安装提示等
 */

// Service Worker注册
export const registerServiceWorker = async (): Promise<void> => {
  // 仅在生产环境注册 Service Worker，避免开发环境与 Vite HMR 冲突
  if (!import.meta.env.PROD) {
    console.log('开发环境跳过 Service Worker 注册')
    return
  }

  if ('serviceWorker' in navigator) {
    try {
      const registration = await navigator.serviceWorker.register('/sw.js', {
        scope: '/'
      })

      console.log('Service Worker注册成功:', registration.scope)

      // 监听更新
      registration.addEventListener('updatefound', () => {
        const newWorker = registration.installing
        if (newWorker) {
          newWorker.addEventListener('statechange', () => {
            if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
              // 有新版本可用
              console.log('新版本可用，请刷新页面')
              // TODO [USER]: 可在此处弹窗提示用户刷新以应用最新版本
            }
          })
        }
      })

    } catch (error) {
      console.error('Service Worker注册失败:', error)
    }
  } else {
    console.warn('当前浏览器不支持Service Worker')
  }
}

// 在开发环境中注销已注册的 Service Worker，并清理缓存，避免加载旧的打包产物导致 React/HMR 异常
export const unregisterServiceWorkersInDev = async (): Promise<void> => {
  if (!('serviceWorker' in navigator)) return

  try {
    const regs = await navigator.serviceWorker.getRegistrations()
    for (const reg of regs) {
      await reg.unregister()
    }
    // 清理 Cache Storage 中可能由 SW 写入的缓存
    if ('caches' in window) {
      const keys = await caches.keys()
      await Promise.all(keys.map((k) => caches.delete(k)))
    }
    console.log('开发环境已注销 Service Worker 并清理缓存')
  } catch (error) {
    console.error('注销 Service Worker 失败:', error)
  }
}

// 检查网络状态
export const checkNetworkStatus = (): boolean => {
  return navigator.onLine
}

// 监听网络状态变化
export const setupNetworkListeners = (
  onOnline: () => void,
  onOffline: () => void
): void => {
  window.addEventListener('online', onOnline)
  window.addEventListener('offline', onOffline)
}

// PWA安装提示
let deferredPrompt: any = null

export const setupInstallPrompt = (): void => {
  window.addEventListener('beforeinstallprompt', (e) => {
    // 阻止默认的安装提示
    e.preventDefault()
    deferredPrompt = e
    console.log('PWA安装提示已准备')
  })

  window.addEventListener('appinstalled', () => {
    console.log('PWA已安装')
    deferredPrompt = null
  })
}

export const showInstallPrompt = async (): Promise<boolean> => {
  if (!deferredPrompt) {
    console.log('安装提示不可用')
    return false
  }

  try {
    // 显示安装提示
    deferredPrompt.prompt()
    
    // 等待用户响应
    const { outcome } = await deferredPrompt.userChoice
    
    console.log(`用户选择: ${outcome}`)
    deferredPrompt = null
    
    return outcome === 'accepted'
  } catch (error) {
    console.error('显示安装提示失败:', error)
    return false
  }
}

// 检查是否已安装为PWA
export const isPWAInstalled = (): boolean => {
  return window.matchMedia('(display-mode: standalone)').matches ||
         (window.navigator as any).standalone === true
}

// 离线数据存储
export class OfflineStorage {
  private dbName = 'TaskManagerOffline'
  private version = 1
  private db: IDBDatabase | null = null

  async init(): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.dbName, this.version)

      request.onerror = () => reject(request.error)
      request.onsuccess = () => {
        this.db = request.result
        resolve()
      }

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result

        // 创建对象存储
        if (!db.objectStoreNames.contains('tasks')) {
          const taskStore = db.createObjectStore('tasks', { keyPath: 'id' })
          taskStore.createIndex('status', 'status', { unique: false })
          taskStore.createIndex('createdAt', 'createdAt', { unique: false })
        }

        if (!db.objectStoreNames.contains('events')) {
          const eventStore = db.createObjectStore('events', { keyPath: 'id' })
          eventStore.createIndex('status', 'status', { unique: false })
          eventStore.createIndex('createdAt', 'createdAt', { unique: false })
        }

        if (!db.objectStoreNames.contains('syncQueue')) {
          db.createObjectStore('syncQueue', { keyPath: 'id', autoIncrement: true })
        }
      }
    })
  }

  async saveData(storeName: string, data: any): Promise<void> {
    if (!this.db) throw new Error('数据库未初始化')

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([storeName], 'readwrite')
      const store = transaction.objectStore(storeName)
      const request = store.put(data)

      request.onerror = () => reject(request.error)
      request.onsuccess = () => resolve()
    })
  }

  async getData(storeName: string, key: string): Promise<any> {
    if (!this.db) throw new Error('数据库未初始化')

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([storeName], 'readonly')
      const store = transaction.objectStore(storeName)
      const request = store.get(key)

      request.onerror = () => reject(request.error)
      request.onsuccess = () => resolve(request.result)
    })
  }

  async getAllData(storeName: string): Promise<any[]> {
    if (!this.db) throw new Error('数据库未初始化')

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([storeName], 'readonly')
      const store = transaction.objectStore(storeName)
      const request = store.getAll()

      request.onerror = () => reject(request.error)
      request.onsuccess = () => resolve(request.result)
    })
  }

  async deleteData(storeName: string, key: string): Promise<void> {
    if (!this.db) throw new Error('数据库未初始化')

    return new Promise((resolve, reject) => {
      const transaction = this.db!.transaction([storeName], 'readwrite')
      const store = transaction.objectStore(storeName)
      const request = store.delete(key)

      request.onerror = () => reject(request.error)
      request.onsuccess = () => resolve()
    })
  }
}

// 导出离线存储实例
export const offlineStorage = new OfflineStorage()

// 初始化PWA功能
export const initPWA = async (): Promise<void> => {
  try {
    // 在开发环境中不注册 SW，并尝试注销历史 SW，避免与 Vite HMR/模块缓存冲突
    if (import.meta.env.DEV) {
      await unregisterServiceWorkersInDev()
    } else {
      // 仅生产环境注册 Service Worker
      await registerServiceWorker()
    }

    // 设置安装提示（仅在支持的环境下触发，不影响开发）
    setupInstallPrompt()

    // 初始化离线存储（不依赖 SW）
    await offlineStorage.init()

    console.log('PWA功能初始化完成')
  } catch (error) {
    console.error('PWA初始化失败:', error)
  }
}