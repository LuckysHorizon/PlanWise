import { useState, useCallback } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useDropzone } from 'react-dropzone'
import { useApi } from '../hooks/useApi'
import { useToast } from '../contexts/ToastContext'
import { useNavigate } from 'react-router-dom'
import { Upload as UploadIcon, FileText, CheckCircle, Edit3 } from 'lucide-react'

interface ExtractedEvent {
    title: string
    date: string | null
    start_time: string | null
    end_time: string | null
    venue_name: string | null
    venue_address: string | null
    description: string | null
    event_type: string
    is_multi_day: boolean
    end_date: string | null
}

type UploadState = 'idle' | 'uploading' | 'extracted' | 'confirmed'

export default function Upload() {
    const api = useApi()
    const { showToast } = useToast()
    const navigate = useNavigate()
    const [uploadState, setUploadState] = useState<UploadState>('idle')
    const [progress, setProgress] = useState(0)
    const [extracted, setExtracted] = useState<ExtractedEvent | null>(null)
    const [editMode, setEditMode] = useState(false)
    const [form, setForm] = useState<ExtractedEvent | null>(null)

    const onDrop = useCallback(async (files: File[]) => {
        const file = files[0]
        if (!file) return
        setUploadState('uploading')
        setProgress(0)

        const formData = new FormData()
        formData.append('file', file)

        try {
            // Simulate progress
            const interval = setInterval(() => setProgress(p => Math.min(p + 15, 85)), 300)
            const res = await api.post('/api/v1/upload/invitation', formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
            })
            clearInterval(interval)
            setProgress(100)
            setExtracted(res.data.extracted)
            setForm(res.data.extracted)
            setTimeout(() => setUploadState('extracted'), 300)
        } catch (err: any) {
            showToast(err.response?.data?.detail || 'Upload failed', 'error')
            setUploadState('idle')
            setProgress(0)
        }
    }, [api, showToast])

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        accept: { 'image/*': ['.jpg', '.jpeg', '.png'], 'application/pdf': ['.pdf'] },
        maxFiles: 1,
        disabled: uploadState === 'uploading',
    })

    const handleConfirm = async () => {
        if (!form) return
        try {
            await api.post('/api/v1/upload/confirm', form)
            showToast('Event created and synced to calendar!', 'success')
            setUploadState('confirmed')
            setTimeout(() => navigate('/dashboard'), 1800)
        } catch {
            showToast('Failed to save event', 'error')
        }
    }

    return (
        <div className="page-container">
            <div className="page-header">
                <div>
                    <h1>Upload Invitation</h1>
                    <p className="caption" style={{ marginTop: 4 }}>
                        Upload an event invitation — AI extracts all details automatically.
                    </p>
                </div>
            </div>

            <AnimatePresence mode="wait">
                {/* Idle / Drag state */}
                {uploadState === 'idle' && (
                    <motion.div
                        key="idle"
                        initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                    >
                        <div {...getRootProps()} className={`dropzone ${isDragActive ? 'active' : ''}`}>
                            <input {...getInputProps()} />
                            <div className="dropzone-icon">
                                <UploadIcon size={56} />
                            </div>
                            <h3 style={{ marginBottom: 8 }}>
                                {isDragActive ? 'Drop it here' : 'Drop your invitation here'}
                            </h3>
                            <p className="caption">
                                Supports JPG, PNG, PDF up to 10MB
                            </p>
                            <button className="btn btn-primary" style={{ marginTop: 24 }} onClick={e => e.stopPropagation()}>
                                Browse Files
                            </button>
                        </div>
                    </motion.div>
                )}

                {/* Uploading */}
                {uploadState === 'uploading' && (
                    <motion.div key="uploading" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="card" style={{ textAlign: 'center', padding: 56 }}>
                        <FileText size={40} color="var(--accent)" style={{ margin: '0 auto 20px' }} />
                        <h3 style={{ marginBottom: 8 }}>Analyzing your invitation...</h3>
                        <p className="caption" style={{ marginBottom: 28 }}>AI is extracting event details</p>
                        <div style={{ background: 'var(--bg-secondary)', borderRadius: 999, height: 6, overflow: 'hidden' }}>
                            <motion.div
                                style={{ height: '100%', background: 'var(--accent)', borderRadius: 999 }}
                                animate={{ width: `${progress}%` }}
                                transition={{ duration: 0.4 }}
                            />
                        </div>
                        <p className="caption" style={{ marginTop: 10 }}>{progress}%</p>
                    </motion.div>
                )}

                {/* Extracted */}
                {uploadState === 'extracted' && form && (
                    <motion.div key="extracted" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col gap-4">
                        <div className="card">
                            <div className="flex items-center justify-between mb-4">
                                <h2 style={{ fontSize: 18 }}>Extracted Event Details</h2>
                                <button className="btn btn-ghost btn-sm flex items-center gap-2" onClick={() => setEditMode(e => !e)}>
                                    <Edit3 size={14} /> {editMode ? 'Done' : 'Edit'}
                                </button>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                                {[
                                    { label: 'Event Title', key: 'title' },
                                    { label: 'Event Type', key: 'event_type' },
                                    { label: 'Date', key: 'date' },
                                    { label: 'Start Time', key: 'start_time' },
                                    { label: 'End Time', key: 'end_time' },
                                    { label: 'Venue Name', key: 'venue_name' },
                                    { label: 'Venue Address', key: 'venue_address' },
                                    { label: 'Description', key: 'description' },
                                ].map(({ label, key }) => (
                                    <motion.div key={key} className="form-group" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
                                        <label className="form-label">{label}</label>
                                        {editMode ? (
                                            <input
                                                className="form-input"
                                                value={(form as any)[key] || ''}
                                                onChange={e => setForm(f => f ? { ...f, [key]: e.target.value } : f)}
                                            />
                                        ) : (
                                            <div style={{ padding: '10px 14px', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)', fontSize: 14 }}>
                                                {(form as any)[key] || <span style={{ color: 'var(--text-tertiary)' }}>Not detected</span>}
                                            </div>
                                        )}
                                    </motion.div>
                                ))}
                            </div>

                            <div className="divider" />
                            <div className="flex gap-3">
                                <motion.button
                                    className="btn btn-primary w-full"
                                    onClick={handleConfirm}
                                    whileHover={{ scale: 1.01 }}
                                    whileTap={{ scale: 0.98 }}
                                >
                                    Confirm & Save Event
                                </motion.button>
                                <button className="btn btn-secondary" onClick={() => { setUploadState('idle'); setProgress(0) }}>
                                    Re-upload
                                </button>
                            </div>
                        </div>
                    </motion.div>
                )}

                {/* Confirmed */}
                {uploadState === 'confirmed' && (
                    <motion.div key="confirmed" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="card" style={{ textAlign: 'center', padding: 64 }}>
                        <CheckCircle size={52} color="var(--success)" style={{ margin: '0 auto 20px' }} />
                        <h2>Event Created!</h2>
                        <p className="caption" style={{ marginTop: 8 }}>Synced with Google Calendar. Redirecting...</p>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    )
}
