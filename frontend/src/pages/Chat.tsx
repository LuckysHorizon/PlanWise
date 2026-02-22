import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useApi } from '../hooks/useApi'
import { format } from 'date-fns'
import { Send, Paperclip, Trash2 } from 'lucide-react'
import { useToast } from '../contexts/ToastContext'

interface Message {
    role: 'user' | 'assistant'
    content: string
    timestamp?: string
}

export default function Chat() {
    const api = useApi()
    const { showToast } = useToast()
    const [messages, setMessages] = useState<Message[]>([])
    const [input, setInput] = useState('')
    const [loading, setLoading] = useState(false)
    const [fetching, setFetching] = useState(true)
    const bottomRef = useRef<HTMLDivElement>(null)
    const textareaRef = useRef<HTMLTextAreaElement>(null)

    useEffect(() => {
        api.get('/api/v1/chat/history').then(r => {
            setMessages(r.data.messages || [])
        }).catch(() => { }).finally(() => setFetching(false))
    }, [])

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
    }, [messages, loading])

    const sendMessage = async () => {
        const text = input.trim()
        if (!text || loading) return
        setInput('')
        const userMsg: Message = { role: 'user', content: text, timestamp: new Date().toISOString() }
        setMessages(prev => [...prev, userMsg])
        setLoading(true)
        try {
            const res = await api.post('/api/v1/chat', { message: text })
            const aiMsg: Message = { role: 'assistant', content: res.data.reply, timestamp: new Date().toISOString() }
            setMessages(prev => [...prev, aiMsg])
            if (res.data.action_taken) {
                showToast(`Action: ${res.data.action_taken.replace('_', ' ')}`, 'success')
            }
        } catch {
            showToast('Failed to send message. Please try again.', 'error')
            setMessages(prev => prev.slice(0, -1))
        } finally {
            setLoading(false)
        }
    }

    const clearHistory = async () => {
        await api.delete('/api/v1/chat/history').catch(() => { })
        setMessages([])
        showToast('Chat history cleared', 'info')
    }

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage() }
    }

    return (
        <div className="chat-container" style={{ height: '100%' }}>
            {/* Header */}
            <div className="chat-header flex items-center justify-between">
                <div>
                    <h2 style={{ fontSize: 18 }}>AI Task Manager</h2>
                    <p className="caption" style={{ marginTop: 2 }}>
                        Chat to create, update, and manage your events
                    </p>
                </div>
                <button className="btn-icon btn-ghost" onClick={clearHistory} title="Clear history">
                    <Trash2 size={17} />
                </button>
            </div>

            {/* Messages */}
            <div className="chat-messages">
                {fetching ? (
                    <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-tertiary)' }}>
                        Loading...
                    </div>
                ) : messages.length === 0 ? (
                    <div style={{ textAlign: 'center', padding: '48px 24px' }}>
                        <div style={{ fontSize: 40, marginBottom: 16 }}>
                            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--text-tertiary)" strokeWidth="1.5" style={{ margin: '0 auto' }}>
                                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                            </svg>
                        </div>
                        <h3 style={{ marginBottom: 8 }}>Start a conversation</h3>
                        <p className="caption" style={{ maxWidth: 360, margin: '0 auto' }}>
                            Try: "Schedule a team meeting on March 5th at 2PM" or
                            "What events do I have this week?"
                        </p>
                    </div>
                ) : (
                    <AnimatePresence initial={false}>
                        {messages.map((msg, i) => (
                            <motion.div
                                key={i}
                                className="flex flex-col"
                                style={{ alignItems: msg.role === 'user' ? 'flex-end' : 'flex-start' }}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.2 }}
                            >
                                <div className={`chat-bubble ${msg.role}`}>
                                    {msg.content}
                                </div>
                                {msg.timestamp && (
                                    <div className="chat-timestamp">
                                        {format(new Date(msg.timestamp), 'h:mm a')}
                                    </div>
                                )}
                            </motion.div>
                        ))}
                    </AnimatePresence>
                )}
                {loading && (
                    <div className="typing-indicator">
                        <div className="typing-dot" />
                        <div className="typing-dot" />
                        <div className="typing-dot" />
                    </div>
                )}
                <div ref={bottomRef} />
            </div>

            {/* Input */}
            <div className="chat-input-bar">
                <textarea
                    ref={textareaRef}
                    className="chat-input"
                    rows={1}
                    placeholder="Message your AI assistant..."
                    value={input}
                    onChange={e => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    style={{ lineHeight: 1.5 }}
                />
                <motion.button
                    className="btn btn-primary btn-icon"
                    onClick={sendMessage}
                    disabled={!input.trim() || loading}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    style={{ opacity: !input.trim() || loading ? 0.5 : 1, width: 44, height: 44, borderRadius: 22 }}
                >
                    <Send size={18} />
                </motion.button>
            </div>
        </div>
    )
}
