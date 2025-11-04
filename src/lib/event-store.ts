/**
 * 事件本地存储模块（localStorage 版本）
 * 目标：提供增删改查、类型水合与输入校验，供事件管理与“AI对话转事件”功能复用。
 * 注意：本模块仅用于前端演示环境，不涉及后端持久化。
 */

export type EventStatus = 'pending' | 'in_progress' | 'completed' | 'cancelled'

export interface LocalEvent {
  id: string
  title: string
  description?: string
  importance: number // 1-10
  urgency: number // 1-10
  category: string // '工作' | '学习' | '生活' | '健康' | '社交' | '其他'
  status: EventStatus
  createdAt: string // YYYY-MM-DD
  dueDate?: string // YYYY-MM-DD
}

const STORAGE_KEY = 'events'
export const EVENT_CATEGORIES = ['工作', '学习', '生活', '健康', '社交', '其他'] as const

function clamp(val: number, min: number, max: number): number {
  if (Number.isNaN(val)) return min
  return Math.max(min, Math.min(max, val))
}

function isValidDateString(date?: string): boolean {
  if (!date) return true
  return /^\d{4}-\d{2}-\d{2}$/.test(date)
}

function toDateString(date?: string | Date): string {
  try {
    if (!date) return new Date().toISOString().split('T')[0]
    if (typeof date === 'string') {
      if (isValidDateString(date)) return date
      const d = new Date(date)
      if (!isNaN(d.getTime())) return d.toISOString().split('T')[0]
      return new Date().toISOString().split('T')[0]
    }
    return date.toISOString().split('T')[0]
  } catch {
    return new Date().toISOString().split('T')[0]
  }
}

function hydrateEvent(raw: any): LocalEvent {
  const importance = clamp(Number(raw?.importance ?? 5), 1, 10)
  const urgency = clamp(Number(raw?.urgency ?? 5), 1, 10)
  const category = EVENT_CATEGORIES.includes(raw?.category)
    ? raw.category
    : '其他'
  const status: EventStatus = ['pending', 'in_progress', 'completed', 'cancelled'].includes(raw?.status)
    ? raw.status
    : 'pending'

  const createdAt = toDateString(raw?.createdAt)
  const dueDate = raw?.dueDate ? toDateString(raw?.dueDate) : undefined

  return {
    id: String(raw?.id ?? Date.now().toString()),
    title: String(raw?.title ?? '未命名事件'),
    description: raw?.description ? String(raw.description) : undefined,
    importance,
    urgency,
    category,
    status,
    createdAt,
    dueDate,
  }
}

function readAll(): LocalEvent[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const list = JSON.parse(raw)
    if (!Array.isArray(list)) return []
    return list.map(hydrateEvent)
  } catch (e) {
    console.warn('读取事件列表失败:', e)
    return []
  }
}

function writeAll(events: LocalEvent[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(events))
  } catch (e) {
    console.error('写入事件列表失败:', e)
    throw e
  }
}

export const EventStore = {
  getAll(): LocalEvent[] {
    return readAll()
  },

  getById(id: string): LocalEvent | null {
    return readAll().find(e => e.id === id) ?? null
  },

  add(input: Partial<LocalEvent> & { title: string }): LocalEvent {
    // 输入校验
    if (!input.title || !input.title.trim()) {
      throw new Error('事件标题不能为空')
    }

    if (input.importance !== undefined && (input.importance < 1 || input.importance > 10)) {
      throw new Error('重要性必须在1-10范围内')
    }
    if (input.urgency !== undefined && (input.urgency < 1 || input.urgency > 10)) {
      throw new Error('紧急程度必须在1-10范围内')
    }
    if (input.category && !EVENT_CATEGORIES.includes(input.category as any)) {
      throw new Error(`分类必须为: ${EVENT_CATEGORIES.join(' / ')}`)
    }
    if (input.dueDate && !isValidDateString(input.dueDate)) {
      throw new Error('截止日期格式需为 YYYY-MM-DD')
    }

    const newEvent = hydrateEvent({
      id: Date.now().toString(),
      title: input.title,
      description: input.description ?? '',
      importance: input.importance ?? 5,
      urgency: input.urgency ?? 5,
      category: input.category ?? '其他',
      status: input.status ?? 'pending',
      createdAt: input.createdAt ?? new Date().toISOString().split('T')[0],
      dueDate: input.dueDate,
    })

    const list = readAll()
    list.push(newEvent)
    writeAll(list)
    return newEvent
  },

  update(id: string, patch: Partial<LocalEvent>): LocalEvent {
    const list = readAll()
    const idx = list.findIndex(e => e.id === id)
    if (idx < 0) throw new Error('事件不存在')

    const updated = hydrateEvent({ ...list[idx], ...patch, id })
    list[idx] = updated
    writeAll(list)
    return updated
  },

  remove(id: string): void {
    const list = readAll().filter(e => e.id !== id)
    writeAll(list)
  },

  clear(): void {
    writeAll([])
  },

  import(items: any[]): number {
    if (!Array.isArray(items)) return 0
    const hydrated = items.map(hydrateEvent)
    writeAll(hydrated)
    return hydrated.length
  },

  export(): LocalEvent[] {
    return readAll()
  },
}

// 简单的 JSON 提取与校验辅助（用于 AI 解析输出）
export function extractEventFromText(text: string): Partial<LocalEvent> | null {
  try {
    // 处理可能的 ```json 包裹
    const fencedMatch = text.match(/```json[\s\S]*?```/i)
    const rawText = fencedMatch ? fencedMatch[0].replace(/```json|```/gi, '').trim() : text

    // 截取第一个大括号块，避免前后多余说明
    const start = rawText.indexOf('{')
    const end = rawText.lastIndexOf('}')
    if (start === -1 || end === -1 || end <= start) return null
    const jsonStr = rawText.slice(start, end + 1)

    const obj = JSON.parse(jsonStr)
    const partial: Partial<LocalEvent> = {
      title: obj.title ?? '未命名事件',
      description: obj.description ?? '',
      importance: clamp(Number(obj.importance ?? 5), 1, 10),
      urgency: clamp(Number(obj.urgency ?? 5), 1, 10),
      category: EVENT_CATEGORIES.includes(obj.category) ? obj.category : '其他',
      status: 'pending',
      dueDate: obj.dueDate && isValidDateString(obj.dueDate) ? obj.dueDate : undefined,
    }
    return partial
  } catch (e) {
    console.warn('解析 AI 输出为事件失败:', e)
    return null
  }
}