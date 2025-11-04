/**
 * 环境变量验证工具
 * 确保所有必需的环境变量都已正确配置
 */

interface EnvConfig {
  // Supabase配置
  VITE_SUPABASE_URL: string
  VITE_SUPABASE_ANON_KEY: string
  
  // AI服务配置
  VITE_ZHIPU_API_KEY?: string
  VITE_OPENROUTER_API_KEY?: string
  
  // 应用配置
  VITE_APP_NAME: string
  VITE_APP_VERSION: string
}

/**
 * 验证必需的环境变量
 */
export function validateEnvConfig(): EnvConfig {
  const config: Partial<EnvConfig> = {
    VITE_SUPABASE_URL: import.meta.env.VITE_SUPABASE_URL,
    VITE_SUPABASE_ANON_KEY: import.meta.env.VITE_SUPABASE_ANON_KEY,
    VITE_ZHIPU_API_KEY: import.meta.env.VITE_ZHIPU_API_KEY,
    VITE_OPENROUTER_API_KEY: import.meta.env.VITE_OPENROUTER_API_KEY,
    VITE_APP_NAME: import.meta.env.VITE_APP_NAME || '超级任务管理系统',
    VITE_APP_VERSION: import.meta.env.VITE_APP_VERSION || '1.0.0'
  }

  // 检查必需的Supabase配置
  const requiredSupabaseVars = ['VITE_SUPABASE_URL', 'VITE_SUPABASE_ANON_KEY']
  const missingSupabaseVars = requiredSupabaseVars.filter(key => !config[key as keyof EnvConfig])
  
  if (missingSupabaseVars.length > 0) {
    throw new Error(`缺少必需的Supabase环境变量: ${missingSupabaseVars.join(', ')}`)
  }

  // 检查AI服务配置（警告但不阻止启动）
  if (!config.VITE_ZHIPU_API_KEY || config.VITE_ZHIPU_API_KEY.includes('your_zhipu_api_key_here')) {
    console.warn('⚠️ 缺少VITE_ZHIPU_API_KEY，AI对话功能将不可用')
  }
  
  if (!config.VITE_OPENROUTER_API_KEY || config.VITE_OPENROUTER_API_KEY.includes('your_openrouter_api_key_here')) {
    console.warn('⚠️ 缺少OPENROUTER_API_KEY，图像识别功能将不可用')
  }

  return config as EnvConfig
}

/**
 * 检查环境变量是否为占位符
 */
export function checkForPlaceholders(): string[] {
  const placeholders = [
    'your_supabase_project_url',
    'your_supabase_anon_key',
    'your_supabase_service_role_key',
    'your_zhipu_api_key_here',
    'your_openrouter_api_key_here'
  ]

  const foundPlaceholders: string[] = []
  
  Object.entries(import.meta.env).forEach(([key, value]) => {
    if (typeof value === 'string' && placeholders.some(placeholder => value.includes(placeholder))) {
      foundPlaceholders.push(key)
    }
  })

  return foundPlaceholders
}

/**
 * 获取应用配置信息
 */
export function getAppConfig() {
  const config = validateEnvConfig()
  
  return {
    name: config.VITE_APP_NAME,
    version: config.VITE_APP_VERSION,
    isDevelopment: import.meta.env.DEV,
    isProduction: import.meta.env.PROD,
    supabaseConfigured: !!(config.VITE_SUPABASE_URL && config.VITE_SUPABASE_ANON_KEY),
    aiServicesConfigured: {
      zhipu: !!config.VITE_ZHIPU_API_KEY,
      openrouter: !!config.VITE_OPENROUTER_API_KEY
    }
  }
}