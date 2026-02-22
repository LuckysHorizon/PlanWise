import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useApi } from '../../hooks/useApi'
import { useToast } from '../../contexts/ToastContext'
import { X, Plus } from 'lucide-react'

interface CreateEventModalProps {
    onClose: () => void
    onCreated: () => void
}

const EVENT_TYPES = ['meeting', 'appointment', 'social', 'sports', 'entertainment', 'education', 'holiday', 'other']

export default function CreateEventModal({ onClose, onCreated }: CreateEventModalProps) {
    const api = useApi()
    const { showToast } = useToast()
    const [loading, setLoading] = useState(false)
    const [form, setForm] = useState({
        title: '',
        date: '',
        start_time: '',
        end_time: '',
        venue_name: '',
        venue_address: '',
        description: '',
        event_type: 'meeting',
        sync_to_google: true,
    })

    const handleChange = (key: string, value: string | boolean) =>
        setForm(f => ({ ...f, [key]: value }))

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault()
        if (!form.title || !form.date) return showToast('Title and date are required', 'warning')
        setLoading(true)
        try {
            await api.post('/api/v1/events', form)
            showToast('Event created!', 'success')
            onCreated()
        } catch (err: any) {
            showToast(err.response?.data?.detail || 'Failed to create event', 'error')
        } finally { setLoading(false) }
    }

    return (
        <AnimatePresence>
            <motion.div
                className="modal-overlay"
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                onClick={onClose}
            >
                <motion.div
                    className="modal"
                    initial={{ scale: 0.95, y: 10 }} animate={{ scale: 1, y: 0 }}
                    exit={{ scale: 0.95, opacity: 0 }} transition={{ duration: 0.2 }}
                    onClick={e => e.stopPropagation()}
                >
                    <div className="modal-header">
                        <h2>Create Event</h2>
                        <button className="btn-icon btn-ghost" onClick={onClose}><X size={18} /></button>
                    </div>

                    <form onSubmit={handleSubmit}>
                        <div className="form-group">
                            <label className="form-label">Event Title *</label>
                            <input className="form-input" placeholder="e.g. Team Standup" value={form.title} onChange={e => handleChange('title', e.target.value)} required />
                        </div>

                        <div className="flex gap-3">
                            <div className="form-group" style={{ flex: 1 }}>
                                <label className="form-label">Date *</label>
                                <input className="form-input" type="date" value={form.date} onChange={e => handleChange('date', e.target.value)} required />
                            </div>
                            <div className="form-group" style={{ flex: 1 }}>
                                <label className="form-label">Start Time</label>
                                <input className="form-input" type="time" value={form.start_time} onChange={e => handleChange('start_time', e.target.value)} />
                            </div>
                            <div className="form-group" style={{ flex: 1 }}>
                                <label className="form-label">End Time</label>
                                <input className="form-input" type="time" value={form.end_time} onChange={e => handleChange('end_time', e.target.value)} />
                            </div>
                        </div>

                        <div className="form-group">
                            <label className="form-label">Event Type</label>
                            <select className="form-input" value={form.event_type} onChange={e => handleChange('event_type', e.target.value)}>
                                {EVENT_TYPES.map(t => <option key={t} value={t}>{t.charAt(0).toUpperCase() + t.slice(1)}</option>)}
                            </select>
                        </div>

                        <div className="form-group">
                            <label className="form-label">Venue Name</label>
                            <input className="form-input" placeholder="e.g. Conference Room B" value={form.venue_name} onChange={e => handleChange('venue_name', e.target.value)} />
                        </div>

                        <div className="form-group">
                            <label className="form-label">Venue Address</label>
                            <input className="form-input" placeholder="e.g. 123 Main St, New York" value={form.venue_address} onChange={e => handleChange('venue_address', e.target.value)} />
                        </div>

                        <div className="form-group">
                            <label className="form-label">Description</label>
                            <textarea className="form-input" rows={3} placeholder="Optional notes..." value={form.description} onChange={e => handleChange('description', e.target.value)} />
                        </div>

                        <div className="flex items-center justify-between" style={{ padding: '8px 0 20px' }}>
                            <div>
                                <div className="font-medium" style={{ fontSize: 14 }}>Sync to Google Calendar</div>
                                <div className="caption">Add this event to your Google Calendar</div>
                            </div>
                            <label className="toggle">
                                <input type="checkbox" checked={form.sync_to_google} onChange={() => handleChange('sync_to_google', !form.sync_to_google)} />
                                <span className="toggle-slider" />
                            </label>
                        </div>

                        <div className="flex gap-3">
                            <motion.button
                                type="submit"
                                className="btn btn-primary w-full flex items-center justify-center gap-2"
                                disabled={loading}
                                whileHover={{ scale: 1.01 }}
                                whileTap={{ scale: 0.98 }}
                            >
                                <Plus size={16} /> {loading ? 'Creating...' : 'Create Event'}
                            </motion.button>
                            <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
                        </div>
                    </form>
                </motion.div>
            </motion.div>
        </AnimatePresence>
    )
}
