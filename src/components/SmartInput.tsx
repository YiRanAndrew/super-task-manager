import React, { useState, useRef, useEffect, useCallback } from 'react'
import { Input, Button, Upload, Tooltip, App } from 'antd'
import {
  SendOutlined,
  PictureOutlined,
  FileOutlined,
  PaperClipOutlined,
  ClearOutlined,
  CloseOutlined,
  UploadOutlined
} from '@ant-design/icons'

const { TextArea } = Input

interface SmartInputProps {
  value: string
  onChange: (value: string) => void
  onSend: (content: string, attachments?: File[]) => void
  onVoiceInput?: () => void
  loading?: boolean
  disabled?: boolean
  placeholder?: string
  maxLength?: number
  minRows?: number
  maxRows?: number
  showVoiceInput?: boolean
  showFileUpload?: boolean
  showHistory?: boolean
  isRecording?: boolean
  className?: string
}

interface HistoryItem {
  content: string
  timestamp: number
}

const SmartInput: React.FC<SmartInputProps> = ({
  value,
  onChange,
  onSend,
  onVoiceInput,
  loading = false,
  disabled = false,
  placeholder = '输入您的消息... (Ctrl+Enter发送，Shift+Enter换行，Esc清空)',
  maxLength = 5000,
  minRows = 2,
  maxRows = 8,
  showVoiceInput = true,
  showFileUpload = true,
  showHistory = true,
  isRecording = false,
  className = ''
}) => {
  const { message } = App.useApp()
  // 确保 value 始终是字符串，防止 undefined 或 null
  const safeValue = value || ''
  

  
  const [attachments, setAttachments] = useState<File[]>([])
  const [historyIndex, setHistoryIndex] = useState(-1)
  const [inputHistory, setInputHistory] = useState<HistoryItem[]>([])
  const [isDragOver, setIsDragOver] = useState(false)
  const textAreaRef = useRef<any>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  // 检测是否为移动设备
  const isMobile = window.innerWidth < 768

  // 从localStorage加载历史记录
  useEffect(() => {
    const savedHistory = localStorage.getItem('smart-input-history')
    if (savedHistory) {
      try {
        const history = JSON.parse(savedHistory)
        setInputHistory(history.slice(-20)) // 只保留最近20条
      } catch (error) {
        console.error('加载输入历史失败:', error)
      }
    }
  }, [])

  // 保存历史记录到localStorage
  const saveToHistory = useCallback((content: string) => {
    if (!content.trim()) return
    
    const newItem: HistoryItem = {
      content: content.trim(),
      timestamp: Date.now()
    }
    
    const updatedHistory = [newItem, ...inputHistory.filter(item => item.content !== content.trim())].slice(0, 20)
    setInputHistory(updatedHistory)
    localStorage.setItem('smart-input-history', JSON.stringify(updatedHistory))
  }, [inputHistory])

  // 处理输入变化
  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    onChange(e.target.value)
    setHistoryIndex(-1)
  }

  // 处理键盘快捷键
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter') {
      if (e.ctrlKey) {
        // Ctrl+Enter 发送消息
        e.preventDefault()
        handleSend()
      } else if (e.shiftKey) {
        // Shift+Enter 换行（默认行为）
        return
      }
    } else if (e.key === 'Escape') {
      // Esc 清空输入
      e.preventDefault()
      handleClear()
    } else if (e.key === 'ArrowUp' && value === '' && inputHistory.length > 0) {
      // 上箭头获取历史消息（当输入框为空时）
      e.preventDefault()
      const newIndex = Math.min(historyIndex + 1, inputHistory.length - 1)
      setHistoryIndex(newIndex)
      onChange(inputHistory[newIndex]?.content || '')
    } else if (e.key === 'ArrowDown' && historyIndex >= 0) {
      // 下箭头获取更新的历史消息
      e.preventDefault()
      const newIndex = historyIndex - 1
      setHistoryIndex(newIndex)
      if (newIndex < 0) {
        onChange('')
      } else {
        onChange(inputHistory[newIndex]?.content || '')
      }
    }
  }

  // 发送消息
  const handleSend = () => {
    if (!safeValue.trim() && attachments.length === 0) {
      message.warning('请输入消息内容或选择文件')
      return
    }

    if (disabled || loading) {
      return
    }

    // 保存到历史记录
    if (safeValue.trim()) {
      saveToHistory(safeValue)
    }

    // 发送消息
    onSend(value, attachments.length > 0 ? attachments : undefined)
    
    // 清空输入和附件
    onChange('')
    setAttachments([])
    setHistoryIndex(-1)
    
    // 聚焦输入框
    setTimeout(() => {
      textAreaRef.current?.focus()
    }, 100)
  }

  // 清空输入
  const handleClear = () => {
    onChange('')
    setAttachments([])
    setHistoryIndex(-1)
    textAreaRef.current?.focus()
  }

  // 处理文件上传
  const handleFileUpload = (file: File) => {
    // 检查文件大小（限制10MB）
    if (file.size > 10 * 1024 * 1024) {
      message.error('文件大小不能超过10MB')
      return false
    }

    // 检查文件类型
    const allowedTypes = [
      'image/jpeg', 'image/png', 'image/gif', 'image/webp',
      'application/pdf', 'text/plain',
      'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    ]
    
    if (!allowedTypes.includes(file.type)) {
      message.error('不支持的文件类型')
      return false
    }

    // 添加到附件列表
    setAttachments(prev => [...prev, file])
    message.success(`已添加文件: ${file.name}`)
    
    return false // 阻止默认上传行为
  }

  // 移除附件
  const removeAttachment = (index: number) => {
    setAttachments(prev => prev.filter((_, i) => i !== index))
  }

  // 处理拖拽上传
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)
    const files = Array.from(e.dataTransfer.files)
    files.forEach(handleFileUpload)
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(true)
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)
  }

  // 处理粘贴
  const handlePaste = (e: React.ClipboardEvent) => {
    const items = e.clipboardData.items
    for (let i = 0; i < items.length; i++) {
      const item = items[i]
      if (item.type.indexOf('image') !== -1) {
        const file = item.getAsFile()
        if (file) {
          handleFileUpload(file)
        }
      }
    }
  }

  // 处理文件输入变化
  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || [])
    files.forEach(handleFileUpload)
    e.target.value = '' // 清空input值，允许重复选择同一文件
  }

  return (
    <div className="relative">
      {/* 文件拖拽覆盖层 */}
      {isDragOver && (
        <div className="absolute inset-0 bg-blue-50 border-2 border-blue-300 border-dashed rounded-lg flex items-center justify-center z-10">
          <div className="text-center">
            <UploadOutlined className="text-2xl sm:text-3xl text-blue-500 mb-2" />
            <p className="text-blue-600 text-sm sm:text-base font-medium">释放文件以上传</p>
          </div>
        </div>
      )}

      {/* 主输入区域 */}
      <div className="border border-gray-300 rounded-lg focus-within:border-blue-500 focus-within:ring-1 focus-within:ring-blue-500 transition-colors">
        {/* 附件预览区域 */}
        {attachments.length > 0 && (
          <div className="p-2 sm:p-3 border-b border-gray-200 bg-gray-50">
            <div className="flex flex-wrap gap-2">
              {attachments.map((attachment, index) => (
                <div
                  key={index}
                  className="flex items-center space-x-2 bg-white px-2 py-1 sm:px-3 sm:py-1 rounded border text-xs sm:text-sm"
                >
                  {attachment.type === 'image' ? (
                    <PictureOutlined className="text-blue-500" />
                  ) : (
                    <FileOutlined className="text-gray-500" />
                  )}
                  <span className="truncate max-w-20 sm:max-w-32">{attachment.name}</span>
                  <Button
                    type="text"
                    size="small"
                    icon={<CloseOutlined />}
                    onClick={() => removeAttachment(index)}
                    className="text-gray-400 hover:text-red-500 p-0 min-w-0 h-auto"
                  />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 输入框和按钮区域 */}
        <div className="flex items-end">
          {/* 文本输入框 */}
          <div className="flex-1 min-w-0">
             <TextArea
               ref={textAreaRef}
               value={value}
               onChange={handleInputChange}
               onKeyDown={handleKeyDown}
               onDrop={handleDrop}
               onDragOver={handleDragOver}
               onDragLeave={handleDragLeave}
               onPaste={handlePaste}
               placeholder={placeholder}
               autoSize={{ minRows: 1, maxRows: isMobile ? 4 : 6 }}
               maxLength={maxLength}
               disabled={disabled}
               className="border-0 resize-none focus:shadow-none text-sm sm:text-base"
               style={{ 
                 boxShadow: 'none',
                 padding: isMobile ? '8px 12px' : '12px 16px'
               }}
             />
           </div>

          {/* 操作按钮区域 */}
          <div className="flex items-center space-x-1 p-2 sm:p-3 border-l border-gray-200">
            {/* 文件上传按钮 */}
            <Upload
              beforeUpload={handleFileUpload}
              showUploadList={false}
              accept="image/*,.pdf,.doc,.docx,.txt,.md"
              multiple
              disabled={disabled}
            >
              <Tooltip title="上传文件">
                <Button
                  type="text"
                  size={isMobile ? 'small' : 'middle'}
                  icon={<PaperClipOutlined />}
                  disabled={disabled}
                  className="text-gray-500 hover:text-blue-500"
                />
              </Tooltip>
            </Upload>

            {/* 清空按钮 */}
              {(safeValue.trim() || attachments.length > 0) && (
                <Tooltip title="清空内容 (Esc)">
                  <Button
                    type="text"
                    size={isMobile ? 'small' : 'middle'}
                    icon={<ClearOutlined />}
                    onClick={handleClear}
                    disabled={disabled}
                    className="text-gray-500 hover:text-red-500"
                  />
                </Tooltip>
              )}

              {/* 发送按钮 */}
              <Tooltip title={isMobile ? "发送" : "发送消息 (Ctrl+Enter)"}>
                <Button
                  type="primary"
                  size={isMobile ? 'small' : 'middle'}
                  icon={<SendOutlined />}
                  onClick={handleSend}
                  disabled={disabled || (!safeValue.trim() && attachments.length === 0)}
                  loading={loading}
                  className="ml-1"
                />
              </Tooltip>
          </div>
        </div>

        {/* 底部信息栏 */}
         <div className="flex justify-between items-center px-2 py-1 sm:px-3 sm:py-2 bg-gray-50 text-xs text-gray-500 border-t border-gray-200">
           <div className="flex items-center space-x-2 sm:space-x-4">
              {/* 字符计数 */}
              <span className={safeValue.length > maxLength * 0.8 ? 'text-orange-500' : ''}>
                {safeValue.length}/{maxLength}
              </span>
             
             {/* 历史记录提示 */}
             {inputHistory.length > 0 && (
               <span className="hidden sm:inline">↑/↓ 历史记录</span>
             )}
           </div>

           {/* 快捷键提示 */}
           <div className="hidden sm:flex items-center space-x-2 text-xs">
             <span>Ctrl+Enter 发送</span>
             <span>•</span>
             <span>Shift+Enter 换行</span>
           </div>
         </div>
      </div>

      {/* 隐藏的文件输入 */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/*,.pdf,.doc,.docx,.txt,.md"
        onChange={handleFileInputChange}
        className="hidden"
      />
    </div>
  )
}

export default SmartInput