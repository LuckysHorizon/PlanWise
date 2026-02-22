import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useApi } from '../../hooks/useApi'
import { useToast } from '../../contexts/ToastContext'
import { X, MapPin, Clock, Trash2, Edit3, Save, Navigation } from 'lucide-react'

interface Event {
    _id: string
    title: string
    date: string
    start_time?: string
    end_time?: string
    venue_name?: string
    venue_address?: string
    status: string
    event_type: string
    description?: string
    google_event_id?: string
}

interface EventModalProps {
    event: Event
    onClose: () => void
    onUpdated: () => void
}

export default function EventModal({ event, onClose, onUpdated }: EventModalProps) {
    const api = useApi()
    const { showToast } = useToast()
    const [editing, setEditing] = useState(false)
    const [form, setForm] = useState({ ...event })
    const [deleting, setDeleting] = useState(false)
    const [saving, setSaving] = useState(false)

    const handleSave = async () => {
        setSaving(true)
        try {
            await api.put(`/api/v1/events/${event._id}`, form)
            showToast('Event updated', 'success')
            onUpdated()
        } catch {
            showToast('Failed to update event', 'error')
        } finally { setSaving(false) }
    }

    const handleDelete = async () => {
        if (!deleting) { setDeleting(true); return }
        try {
            await api.delete(`/api/v1/events/${event._id}`)
            showToast('Event deleted', 'info')
            onUpdated()
        } catch {
            showToast('Failed to delete event', 'error')
        }
    }

    return (
        <AnimatePresence>
            <motion.div
                className="modal-overlay"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={onClose}
            >
                <motion.div
                    className="modal"
                    initial={{ scale: 0.95, opacity: 0, y: 10 }}
                    animate={{ scale: 1, opacity: 1, y: 0 }}
                    exit={{ scale: 0.95, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    onClick={e => e.stopPropagation()}
                >
                    <div className="modal-header">
                        {editing ? (
                            <input
                                className="form-input w-full"
                                value={form.title}
                                onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                                style={{ fontSize: 20, fontWeight: 600, border: 'none', padding: '4px 0', background: 'transparent', borderBottom: '2px solid var(--accent)' }}
                            />
                        ) : (
                            <h2>{event.title}</h2>
                        )}
                        <button className="btn-icon btn-ghost" onClick={onClose} style={{ marginLeft: 12 }}>
                            <X size={18} />
                        </button>
                    </div>

                    {/* Meta row */}
                    <div className="flex gap-4 mb-6" style={{ flexWrap: 'wrap' }}>
                        <span className={`badge badge-${event.status}`}>{event.status}</span>
                        <span className="badge badge-upcoming">{event.event_type}</span>
                        {event.google_event_id && (
                            <span className="badge badge-upcoming" style={{ background: 'var(--success-light)', color: 'var(--success)' }}>
                                Synced to Google
                            </span>
                        )}
                    </div>

                    {/* Fields */}
                    <div style={{ display: 'grid', gap: 16 }}>
                        {/* Date/Time */}
                        <div className="flex gap-3">
                            <div className="form-group" style={{ flex: 1, marginBottom: 0 }}>
                                <label className="form-label"><Clock size={12} style={{ display: 'inline', marginRight: 4 }} />Date</label>
                                {editing ? (
                                    <input className="form-input" type="date" value={form.date} onChange={e => setForm(f => ({ ...f, date: e.target.value }))} />
                                ) : (
                                    <div style={{ padding: '10px 14px', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)', fontSize: 14 }}>{event.date}</div>
                                )}
                            </div>
                            <div className="form-group" style={{ flex: 1, marginBottom: 0 }}>
                                <label className="form-label">Start Time</label>
                                {editing ? (
                                    <input className="form-input" type="time" value={form.start_time || ''} onChange={e => setForm(f => ({ ...f, start_time: e.target.value }))} />
                                ) : (
                                    <div style={{ padding: '10px 14px', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)', fontSize: 14 }}>{event.start_time || '—'}</div>
                                )}
                            </div>
                            <div className="form-group" style={{ flex: 1, marginBottom: 0 }}>
                                <label className="form-label">End Time</label>
                                {editing ? (
                                    <input className="form-input" type="time" value={form.end_time || ''} onChange={e => setForm(f => ({ ...f, end_time: e.target.value }))} />
                                ) : (
                                    <div style={{ padding: '10px 14px', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)', fontSize: 14 }}>{event.end_time || '—'}</div>
                                )}
                            </div>
                        </div>

                        {/* Venue */}
                        {(event.venue_name || editing) && (
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label className="form-label"><MapPin size={12} style={{ display: 'inline', marginRight: 4 }} />Venue</label>
                                {editing ? (
                                    <input className="form-input" value={form.venue_name || ''} onChange={e => setForm(f => ({ ...f, venue_name: e.target.value }))} placeholder="Venue name" />
                                ) : (
                                    <div style={{ padding: '10px 14px', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)', fontSize: 14 }}>
                                        {event.venue_name}
                                        {event.venue_address && (
                                            <div className="caption" style={{ marginTop: 4 }}>{event.venue_address}</div>
                                        )}
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Description */}
                        {(event.description || editing) && (
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label className="form-label">Description</label>
                                {editing ? (
                                    <textarea className="form-input" value={form.description || ''} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} />
                                ) : (
                                    <div style={{ padding: '10px 14px', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)', fontSize: 14, lineHeight: 1.6 }}>
                                        {event.description}
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Maps link */}
                    {event.venue_address && !editing && (
                        <a
                            href={`https://maps.google.com/maps?q=${encodeURIComponent(event.venue_address)}`}
                            target="_blank"
                            rel="noreferrer"
                            className="btn btn-secondary btn-sm flex items-center gap-2"
                            style={{ marginTop: 16, width: 'fit-content' }}
                        >
                            <Navigation size={14} /> Get Directions
                        </a>
                    )}

                    <div className="divider" />

                    {/* Actions */}
                    <div className="flex gap-3">
                        {editing ? (
                            <>
                                <motion.button className="btn btn-primary" onClick={handleSave} disabled={saving} whileHover={{ scale: 1.01 }}>
                                    <Save size={15} /> {saving ? 'Saving...' : 'Save Changes'}
                                </motion.button>
                                <button className="btn btn-secondary" onClick={() => { setEditing(false); setForm({ ...event }) }}>Cancel</button>
                            </>
                        ) : (
                            <>
                                <button className="btn btn-secondary flex items-center gap-2" onClick={() => setEditing(true)}>
                                    <Edit3 size={15} /> Edit
                                </button>
                                <button
                                    className={`btn btn-danger flex items-center gap-2 ${deleting ? 'btn-primary' : ''}`}
                                    onClick={handleDelete}
                                    style={deleting ? { background: 'var(--error)', color: '#fff' } : {}}
                                >
                                    <Trash2 size={15} />
                                    {deleting ? 'Confirm Delete' : 'Delete'}
                                </button>
                            </>
                        )}
                    </div>
                </motion.div>
            </motion.div>
        </AnimatePresence>
    )
}
