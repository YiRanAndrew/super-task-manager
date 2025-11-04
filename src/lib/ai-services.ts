// AI服务配置 - 严格遵循项目规则中的服务集成规范

/**
 * 智谱AI配置 - 用于文生文和文生图服务
 * 模型：GLM-4.5-Flash (文生文) 和 CogView-3-Flash (文生图)
 */
export const ZHIPU_CONFIG = {
  BASE_URL: 'https://open.bigmodel.cn/api/paas/v4',
  TEXT_MODEL: 'glm-4.5-flash',
  IMAGE_MODEL: 'cogview-3-flash',
  API_KEY: import.meta.env.VITE_ZHIPU_API_KEY || '',
  ENDPOINTS: {
    CHAT: '/chat/completions',
    IMAGE: '/images/generations'
  }
} as const

/**
 * OpenRouter配置 - 用于图生文服务
 * 模型：Google Gemma 3 27B IT Free
 */
export const OPENROUTER_CONFIG = {
  BASE_URL: 'https://openrouter.ai/api/v1',
  MODEL: 'google/gemma-3-27b-it:free',
  API_KEY: import.meta.env.VITE_OPENROUTER_API_KEY || '',
  ENDPOINTS: {
    CHAT: '/chat/completions'
  }
} as const

/**
 * 消息类型定义
 */
export interface ChatMessage {
  role: 'user' | 'assistant' | 'system'
  content: string
}

/**
 * 流式响应回调函数类型
 */
export type StreamCallback = (chunk: string, isComplete: boolean) => void

/**
 * API响应错误类型
 */
export interface APIError {
  code: string
  message: string
  type: 'network' | 'auth' | 'rate_limit' | 'server' | 'unknown'
}

/**
 * 文生文服务 - 使用智谱AI GLM-4.5-Flash
 */
export class TextGenerationService {
  private retryCount: number = 3
  private retryDelay: number = 1000
  
  constructor() {
    // 构造函数中不检查API密钥，在实际调用时检查
  }

  /**
   * 发送聊天请求到智谱AI（非流式）
   */
  async generateText(messages: ChatMessage[], options?: {
    temperature?: number
    maxTokens?: number
    topP?: number
  }) {
    if (!ZHIPU_CONFIG.API_KEY || ZHIPU_CONFIG.API_KEY === 'your_zhipu_api_key_here') {
      throw new Error('缺少智谱AI API密钥，请在环境变量中配置VITE_ZHIPU_API_KEY')
    }

    const { temperature = 0.7, maxTokens = 2000, topP = 0.9 } = options || {}
    
    return this.makeRequest({
      model: ZHIPU_CONFIG.TEXT_MODEL,
      messages,
      temperature,
      max_tokens: maxTokens,
      top_p: topP,
      stream: false
    })
  }

  /**
   * 发送流式聊天请求到智谱AI
   */
  async generateTextStream(
    messages: ChatMessage[],
    onChunk: StreamCallback,
    options?: {
      temperature?: number
      maxTokens?: number
      topP?: number
    }
  ): Promise<void> {
    if (!ZHIPU_CONFIG.API_KEY || ZHIPU_CONFIG.API_KEY === 'your_zhipu_api_key_here') {
      throw new Error('缺少智谱AI API密钥，请在环境变量中配置VITE_ZHIPU_API_KEY')
    }

    const { temperature = 0.7, maxTokens = 2000, topP = 0.9 } = options || {}
    
    try {
      const response = await fetch(`${ZHIPU_CONFIG.BASE_URL}${ZHIPU_CONFIG.ENDPOINTS.CHAT}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${ZHIPU_CONFIG.API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: ZHIPU_CONFIG.TEXT_MODEL,
          messages,
          temperature,
          max_tokens: maxTokens,
          top_p: topP,
          stream: true
        })
      })

      if (!response.ok) {
        throw this.createAPIError(response.status, await response.text())
      }

      const reader = response.body?.getReader()
      if (!reader) {
        throw new Error('无法获取响应流')
      }

      const decoder = new TextDecoder()
      let buffer = ''

      try {
        while (true) {
          const { done, value } = await reader.read()
          
          if (done) {
            onChunk('', true) // 标记完成
            break
          }

          buffer += decoder.decode(value, { stream: true })
          const lines = buffer.split('\n')
          buffer = lines.pop() || '' // 保留不完整的行

          for (const line of lines) {
            if (line.trim() === '') continue
            if (line.startsWith('data: ')) {
              const data = line.slice(6).trim()
              if (data === '[DONE]') {
                onChunk('', true)
                return
              }

              try {
                const parsed = JSON.parse(data)
                const content = parsed.choices?.[0]?.delta?.content
                if (content) {
                  onChunk(content, false)
                }
              } catch (parseError) {
                console.warn('解析流式数据失败:', parseError)
              }
            }
          }
        }
      } finally {
        reader.releaseLock()
      }
    } catch (error) {
      console.error('流式文生文服务错误:', error)
      throw error
    }
  }

  /**
   * 通用请求方法（带重试机制）
   */
  private async makeRequest(body: any, attempt: number = 1): Promise<any> {
    try {
      const response = await fetch(`${ZHIPU_CONFIG.BASE_URL}${ZHIPU_CONFIG.ENDPOINTS.CHAT}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${ZHIPU_CONFIG.API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(body)
      })

      if (!response.ok) {
        const errorText = await response.text()
        const apiError = this.createAPIError(response.status, errorText)
        
        // 对于某些错误类型进行重试
        if (this.shouldRetry(apiError) && attempt < this.retryCount) {
          console.warn(`请求失败，${this.retryDelay}ms后进行第${attempt + 1}次重试...`)
          await this.delay(this.retryDelay * attempt)
          return this.makeRequest(body, attempt + 1)
        }
        
        throw apiError
      }

      return await response.json()
    } catch (error) {
      if (error instanceof Error && error.name === 'TypeError') {
        // 网络错误
        const networkError: APIError = {
          code: 'NETWORK_ERROR',
          message: '网络连接失败，请检查网络设置',
          type: 'network'
        }
        
        if (attempt < this.retryCount) {
          console.warn(`网络错误，${this.retryDelay}ms后进行第${attempt + 1}次重试...`)
          await this.delay(this.retryDelay * attempt)
          return this.makeRequest(body, attempt + 1)
        }
        
        throw networkError
      }
      
      throw error
    }
  }

  /**
   * 创建API错误对象
   */
  private createAPIError(status: number, responseText: string): APIError {
    let errorData: any = {}
    try {
      errorData = JSON.parse(responseText)
    } catch {
      // 解析失败，使用原始文本
    }

    switch (status) {
      case 401:
        return {
          code: 'UNAUTHORIZED',
          message: 'API密钥无效或已过期',
          type: 'auth'
        }
      case 429:
        return {
          code: 'RATE_LIMIT',
          message: '请求频率过高，请稍后重试',
          type: 'rate_limit'
        }
      case 500:
      case 502:
      case 503:
        return {
          code: 'SERVER_ERROR',
          message: '服务器暂时不可用，请稍后重试',
          type: 'server'
        }
      default:
        return {
          code: errorData.error?.code || 'UNKNOWN_ERROR',
          message: errorData.error?.message || `请求失败: ${status}`,
          type: 'unknown'
        }
    }
  }

  /**
   * 判断是否应该重试
   */
  private shouldRetry(error: APIError): boolean {
    return error.type === 'network' || error.type === 'server' || error.type === 'rate_limit'
  }

  /**
   * 延迟函数
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms))
  }

  /**
   * 检查API密钥有效性
   */
  async validateAPIKey(): Promise<boolean> {
    try {
      await this.generateText([{ role: 'user', content: 'test' }])
      return true
    } catch (error) {
      if (error instanceof Object && 'type' in error && error.type === 'auth') {
        return false
      }
      // 其他错误不代表密钥无效
      return true
    }
  }
}

/**
 * 文生图服务 - 使用智谱AI CogView-3-Flash
 */
export class ImageGenerationService {
  constructor() {
    // 构造函数中不检查API密钥，在实际调用时检查
  }

  /**
   * 生成图片
   */
  async generateImage(prompt: string) {
    if (!ZHIPU_CONFIG.API_KEY || ZHIPU_CONFIG.API_KEY === 'your_zhipu_api_key_here') {
      throw new Error('缺少智谱AI API密钥，请在环境变量中配置VITE_ZHIPU_API_KEY')
    }

    try {
      const response = await fetch(`${ZHIPU_CONFIG.BASE_URL}${ZHIPU_CONFIG.ENDPOINTS.IMAGE}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${ZHIPU_CONFIG.API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: ZHIPU_CONFIG.IMAGE_MODEL,
          prompt,
          size: '1024x1024',
          quality: 'standard',
          n: 1
        })
      })

      if (!response.ok) {
        throw new Error(`智谱AI图片生成失败: ${response.status} ${response.statusText}`)
      }

      const result = await response.json()
      
      // 提示用户及时转存图片URL（按照协议5.2要求）
      console.warn('⚠️ 请及时转存获取的图片URL，链接可能会过期')
      
      return result
    } catch (error) {
      console.error('文生图服务错误:', error)
      throw error
    }
  }
}

/**
 * 图生文服务 - 使用OpenRouter Google Gemma 3 27B
 */
export class ImageToTextService {
  constructor() {
    // 构造函数中不检查API密钥，在实际调用时检查
  }

  /**
   * 图片识别转文字
   */
  async analyzeImage(imageUrl: string, prompt: string = '请描述这张图片的内容') {
    if (!OPENROUTER_CONFIG.API_KEY || OPENROUTER_CONFIG.API_KEY === 'your_openrouter_api_key_here') {
      throw new Error('缺少OpenRouter API密钥，请在环境变量中配置OPENROUTER_API_KEY')
    }

    try {
      const response = await fetch(`${OPENROUTER_CONFIG.BASE_URL}${OPENROUTER_CONFIG.ENDPOINTS.CHAT}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${OPENROUTER_CONFIG.API_KEY}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: OPENROUTER_CONFIG.MODEL,
          messages: [
            {
              role: 'user',
              content: [
                { type: 'text', text: prompt },
                { type: 'image_url', image_url: { url: imageUrl } }
              ]
            }
          ],
          max_tokens: 1000
        })
      })

      if (!response.ok) {
        throw new Error(`OpenRouter请求失败: ${response.status} ${response.statusText}`)
      }

      return await response.json()
    } catch (error) {
      console.error('图生文服务错误:', error)
      throw error
    }
  }
}

// 导出服务实例
export const textGenService = new TextGenerationService()
export const imageGenService = new ImageGenerationService()
export const imageToTextService = new ImageToTextService()