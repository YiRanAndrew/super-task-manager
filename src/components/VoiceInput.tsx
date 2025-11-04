import React, { useState, useRef, useEffect, useCallback } from 'react'
import { Button, Modal, Tooltip, App } from 'antd'
import {
  AudioOutlined,
  LoadingOutlined,
  PlayCircleOutlined,
  PauseCircleOutlined,
  CheckCircleOutlined,
  ExclamationCircleOutlined,
  RedoOutlined,
  CheckOutlined
} from '@ant-design/icons'

interface VoiceInputProps {
  onTranscript: (text: string) => void
  onError?: (error: string) => void
  disabled?: boolean
  className?: string
  maxDuration?: number // 最大录音时长（秒）
  language?: string // 识别语言
}

interface VoiceRecording {
  blob: Blob
  url: string
  duration: number
}

const VoiceInput: React.FC<VoiceInputProps> = ({
  onTranscript,
  onError,
  disabled = false,
  className = '',
  maxDuration = 60,
  language = 'zh-CN'
}) => {
  const { message } = App.useApp()
  const [isRecording, setIsRecording] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [recordingTime, setRecordingTime] = useState(0)
  const [showModal, setShowModal] = useState(false)
  const [currentRecording, setCurrentRecording] = useState<VoiceRecording | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [transcript, setTranscript] = useState('')
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null)
  const [error, setError] = useState<string>('')
  const [isSupported, setIsSupported] = useState(true)

  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const audioChunksRef = useRef<Blob[]>([])
  const timerRef = useRef<NodeJS.Timeout | null>(null)
  const recognitionRef = useRef<SpeechRecognition | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)

  // 检查浏览器支持
  const checkBrowserSupport = useCallback(() => {
    const hasMediaRecorder = typeof MediaRecorder !== 'undefined'
    const hasSpeechRecognition = 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window
    
    if (!hasMediaRecorder) {
      message.error('您的浏览器不支持录音功能')
      return false
    }
    
    if (!hasSpeechRecognition) {
      message.warning('您的浏览器不支持语音识别，将只能录音')
    }
    
    return true
  }, [])

  // 初始化语音识别
  const initSpeechRecognition = useCallback(() => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      return null
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    const recognition = new SpeechRecognition()
    
    recognition.continuous = true
    recognition.interimResults = true
    recognition.lang = language
    recognition.maxAlternatives = 1

    recognition.onstart = () => {
      console.log('语音识别已启动')
    }

    recognition.onresult = (event) => {
      let finalTranscript = ''
      let interimTranscript = ''

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript
        if (event.results[i].isFinal) {
          finalTranscript += transcript
        } else {
          interimTranscript += transcript
        }
      }

      setTranscript(finalTranscript + interimTranscript)
    }

    recognition.onerror = (event) => {
      console.error('语音识别错误:', event.error)
      const errorMessage = getRecognitionErrorMessage(event.error)
      onError?.(errorMessage)
    }

    recognition.onend = () => {
      console.log('语音识别已结束')
    }

    return recognition
  }, [language, onError])

  // 获取识别错误信息
  const getRecognitionErrorMessage = (error: string) => {
    switch (error) {
      case 'no-speech':
        return '未检测到语音，请重试'
      case 'audio-capture':
        return '无法访问麦克风，请检查权限设置'
      case 'not-allowed':
        return '麦克风权限被拒绝，请在浏览器设置中允许访问'
      case 'network':
        return '网络错误，请检查网络连接'
      case 'service-not-allowed':
        return '语音识别服务不可用'
      default:
        return `语音识别错误: ${error}`
    }
  }

  // 开始录音
  const startRecording = async () => {
    if (!checkBrowserSupport()) return

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        } 
      })

      // 初始化MediaRecorder
      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : 'audio/mp4'
      })
      
      mediaRecorderRef.current = mediaRecorder
      audioChunksRef.current = []

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data)
        }
      }

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' })
        const audioUrl = URL.createObjectURL(audioBlob)
        
        setCurrentRecording({
          blob: audioBlob,
          url: audioUrl,
          duration: recordingTime
        })
        
        // 停止所有音轨
        stream.getTracks().forEach(track => track.stop())
        setShowModal(true)
      }

      // 开始录音
      mediaRecorder.start(100) // 每100ms收集一次数据
      setIsRecording(true)
      setRecordingTime(0)
      setTranscript('')

      // 启动语音识别
      const recognition = initSpeechRecognition()
      if (recognition) {
        recognitionRef.current = recognition
        recognition.start()
      }

      // 启动计时器
      timerRef.current = setInterval(() => {
        setRecordingTime(prev => {
          const newTime = prev + 1
          if (newTime >= maxDuration) {
            stopRecording()
            message.warning(`录音时长已达到最大限制 ${maxDuration} 秒`)
          }
          return newTime
        })
      }, 1000)

      message.success('开始录音...')
    } catch (error) {
      console.error('启动录音失败:', error)
      message.error('无法访问麦克风，请检查权限设置')
      onError?.('无法访问麦克风')
    }
  }

  // 停止录音
  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop()
      setIsRecording(false)
      
      // 停止语音识别
      if (recognitionRef.current) {
        recognitionRef.current.stop()
        recognitionRef.current = null
      }
      
      // 清除计时器
      if (timerRef.current) {
        clearInterval(timerRef.current)
        timerRef.current = null
      }
      
      message.success('录音完成')
    }
  }

  // 播放录音
  const playRecording = () => {
    if (!currentRecording) return

    if (isPlaying) {
      audioRef.current?.pause()
      setIsPlaying(false)
    } else {
      const audio = new Audio(currentRecording.url)
      audioRef.current = audio
      
      audio.onended = () => {
        setIsPlaying(false)
      }
      
      audio.onerror = () => {
        message.error('播放失败')
        setIsPlaying(false)
      }
      
      audio.play()
      setIsPlaying(true)
    }
  }

  // 暂停播放
  const pausePlayback = () => {
    if (audioRef.current) {
      audioRef.current.pause()
      setIsPlaying(false)
    }
  }

  // 确认使用录音结果
  const confirmRecording = () => {
    if (transcript.trim()) {
      onTranscript(transcript.trim())
      message.success('语音转文字完成')
    } else {
      message.warning('未识别到有效文字内容')
    }
    closeModal()
  }

  // 处理确认
  const handleConfirm = () => {
    confirmRecording()
  }

  // 处理取消
  const handleCancel = () => {
    closeModal()
  }

  // 关闭模态框
  const closeModal = () => {
    setShowModal(false)
    setCurrentRecording(null)
    setTranscript('')
    setIsPlaying(false)
    
    if (audioRef.current) {
      audioRef.current.pause()
      audioRef.current = null
    }
  }

  // 删除录音
  const deleteRecording = () => {
    if (currentRecording) {
      URL.revokeObjectURL(currentRecording.url)
    }
    closeModal()
  }

  // 格式化时间显示
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
  }

  // 清理资源
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current)
      }
      if (recognitionRef.current) {
        recognitionRef.current.stop()
      }
      if (currentRecording) {
        URL.revokeObjectURL(currentRecording.url)
      }
    }
  }, [currentRecording])

  return (
    <>
      {/* 语音输入按钮 */}
      <Tooltip title={isRecording ? '停止录音' : '语音输入'}>
        <Button
          type={isRecording ? 'primary' : 'default'}
          size={window.innerWidth < 768 ? 'small' : 'middle'}
          icon={<AudioOutlined />}
          onClick={isRecording ? stopRecording : startRecording}
          disabled={disabled || !isSupported}
          className={`transition-all duration-200 ${
            isRecording 
              ? 'bg-red-500 border-red-500 text-white hover:bg-red-600 animate-pulse' 
              : 'hover:border-blue-500 hover:text-blue-500'
          }`}
        />
      </Tooltip>

      {/* 语音输入模态框 */}
      <Modal
        title={
          <div className="flex items-center space-x-2">
            <AudioOutlined className="text-blue-500" />
            <span>语音输入</span>
          </div>
        }
        open={showModal}
        onCancel={handleCancel}
        footer={null}
        width={window.innerWidth < 768 ? '90%' : 500}
        centered
        className="voice-input-modal"
      >
        <div className="space-y-4 sm:space-y-6">
          {/* 录音状态显示 */}
          <div className="text-center">
            {isRecording ? (
              <div className="space-y-3 sm:space-y-4">
                {/* 录音动画 */}
                <div className="flex justify-center">
                  <div className="relative">
                    <div className="w-16 h-16 sm:w-20 sm:h-20 bg-red-500 rounded-full flex items-center justify-center animate-pulse">
                      <AudioOutlined className="text-white text-xl sm:text-2xl" />
                    </div>
                    {/* 声波动画 */}
                    <div className="absolute inset-0 rounded-full border-2 border-red-300 animate-ping"></div>
                    <div className="absolute inset-0 rounded-full border-2 border-red-200 animate-ping" style={{ animationDelay: '0.5s' }}></div>
                  </div>
                </div>
                
                <div>
                  <p className="text-base sm:text-lg font-medium text-gray-800">正在录音...</p>
                  <p className="text-xs sm:text-sm text-gray-500 mt-1">
                    录音时长: {Math.floor(recordingTime / 60)}:{(recordingTime % 60).toString().padStart(2, '0')}
                  </p>
                  <p className="text-xs text-gray-400 mt-1">最长录音时间: 60秒</p>
                </div>

                <Button 
                  type="primary" 
                  danger 
                  size={window.innerWidth < 768 ? 'middle' : 'large'}
                  onClick={stopRecording}
                  className="px-6 sm:px-8"
                >
                  停止录音
                </Button>
              </div>
            ) : isProcessing ? (
              <div className="space-y-3 sm:space-y-4">
                <div className="flex justify-center">
                  <div className="w-16 h-16 sm:w-20 sm:h-20 bg-blue-500 rounded-full flex items-center justify-center">
                    <LoadingOutlined className="text-white text-xl sm:text-2xl animate-spin" />
                  </div>
                </div>
                <p className="text-base sm:text-lg font-medium text-gray-800">正在处理语音...</p>
                <p className="text-xs sm:text-sm text-gray-500">请稍候，正在将语音转换为文字</p>
              </div>
            ) : audioBlob ? (
              <div className="space-y-4 sm:space-y-6">
                {/* 录音回放 */}
                <div className="bg-gray-50 p-3 sm:p-4 rounded-lg">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm font-medium text-gray-700">录音回放</span>
                    <span className="text-xs text-gray-500">
                      时长: {Math.floor(recordingTime / 60)}:{(recordingTime % 60).toString().padStart(2, '0')}
                    </span>
                  </div>
                  
                  <div className="flex items-center space-x-3">
                    <Button
                      type="primary"
                      size="small"
                      icon={isPlaying ? <PauseCircleOutlined /> : <PlayCircleOutlined />}
                      onClick={isPlaying ? pausePlayback : playRecording}
                      className="flex-shrink-0"
                    >
                      {isPlaying ? '暂停' : '播放'}
                    </Button>
                    
                    {/* 简单的波形显示 */}
                    <div className="flex-1 h-8 bg-gray-200 rounded flex items-center px-2">
                      <div className="w-full h-1 bg-blue-500 rounded" style={{ width: '100%' }}></div>
                    </div>
                  </div>
                </div>

                {/* 转录结果 */}
                {transcript && (
                  <div className="bg-blue-50 p-3 sm:p-4 rounded-lg">
                    <div className="flex items-center space-x-2 mb-2">
                      <CheckCircleOutlined className="text-green-500" />
                      <span className="text-sm font-medium text-gray-700">识别结果</span>
                    </div>
                    <p className="text-sm sm:text-base text-gray-800 leading-relaxed">{transcript}</p>
                  </div>
                )}

                {/* 错误信息 */}
                {error && (
                  <div className="bg-red-50 p-3 sm:p-4 rounded-lg">
                    <div className="flex items-center space-x-2 mb-2">
                      <ExclamationCircleOutlined className="text-red-500" />
                      <span className="text-sm font-medium text-red-700">识别失败</span>
                    </div>
                    <p className="text-sm text-red-600">{error}</p>
                  </div>
                )}

                {/* 操作按钮 */}
                <div className="flex flex-col sm:flex-row space-y-2 sm:space-y-0 sm:space-x-3">
                  <Button 
                    onClick={startRecording}
                    icon={<RedoOutlined />}
                    className="flex-1"
                  >
                    重新录音
                  </Button>
                  
                  {transcript && (
                    <Button 
                      type="primary" 
                      onClick={handleConfirm}
                      icon={<CheckOutlined />}
                      className="flex-1"
                    >
                      使用此文本
                    </Button>
                  )}
                  
                  <Button 
                    onClick={handleCancel}
                    className="flex-1"
                  >
                    取消
                  </Button>
                </div>
              </div>
            ) : (
              <div className="space-y-4 sm:space-y-6">
                <div className="flex justify-center">
                  <div className="w-16 h-16 sm:w-20 sm:h-20 bg-gray-100 rounded-full flex items-center justify-center">
                    <AudioOutlined className="text-gray-400 text-xl sm:text-2xl" />
                  </div>
                </div>
                
                <div>
                  <p className="text-base sm:text-lg font-medium text-gray-800">准备开始录音</p>
                  <p className="text-xs sm:text-sm text-gray-500 mt-2">
                    点击下方按钮开始录音，支持最长60秒录音
                  </p>
                </div>

                <Button 
                  type="primary" 
                  size={window.innerWidth < 768 ? 'middle' : 'large'}
                  onClick={startRecording}
                  icon={<AudioOutlined />}
                  className="px-6 sm:px-8"
                >
                  开始录音
                </Button>
              </div>
            )}
          </div>

          {/* 浏览器支持提示 */}
          {!isSupported && (
            <div className="bg-yellow-50 p-3 sm:p-4 rounded-lg">
              <div className="flex items-center space-x-2">
                <ExclamationCircleOutlined className="text-yellow-500" />
                <span className="text-sm font-medium text-yellow-700">浏览器不支持</span>
              </div>
              <p className="text-xs sm:text-sm text-yellow-600 mt-1">
                您的浏览器不支持语音识别功能，请使用Chrome、Edge或Safari浏览器
              </p>
            </div>
          )}
        </div>
      </Modal>
    </>
  )
}

export default VoiceInput