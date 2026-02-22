import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useApi } from '../hooks/useApi'
import { Plus, Search, Filter } from 'lucide-react'
import EventModal from '../components/events/EventModal'
import CreateEventModal from '../components/events/CreateEventModal'
import { format } from 'date-fns'

interface Event {
    _id: string
    title: string
    date: string
    start_time?: string
    end_time?: string
    venue_name?: string
    status: string
    event_type: string
}

export default function Events() {
    const api = useApi()
    const [events, setEvents] = useState<Event[]>([])
    const [loading, setLoading] = useState(true)
    const [search, setSearch] = useState('')
    const [statusFilter, setStatusFilter] = useState('all')
    const [selectedEvent, setSelectedEvent] = useState<Event | null>(null)
    const [showCreate, setShowCreate] = useState(false)

    const fetchEvents = async () => {
        setLoading(true)
        try {
            const params = new URLSearchParams()
            if (statusFilter !== 'all') params.set('status', statusFilter)
            const res = await api.get(`/api/v1/events?${params}`)
            setEvents(res.data)
        } catch { } finally { setLoading(false) }
    }

    useEffect(() => { fetchEvents() }, [statusFilter])

    const filtered = events.filter(ev =>
        ev.title.toLowerCase().includes(search.toLowerCase()) ||
        (ev.venue_name || '').toLowerCase().includes(search.toLowerCase())
    )

    const grouped = filtered.reduce((acc, ev) => {
        const key = ev.date >= format(new Date(), 'yyyy-MM-dd') ? 'upcoming' : 'past'
        acc[key] = [...(acc[key] || []), ev]
        return acc
    }, {} as Record<string, Event[]>)

    return (
        <div className="page-container" style={{ maxWidth: 860 }}>
            <div className="page-header">
                <h1>Events</h1>
                <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
                    <Plus size={16} /> New Event
                </button>
            </div>

            {/* Search & Filter */}
            <div className="flex gap-3 mb-6" style={{ flexWrap: 'wrap' }}>
                <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
                    <Search size={15} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)' }} />
                    <input
                        className="form-input w-full"
                        style={{ paddingLeft: 36 }}
                        placeholder="Search events..."
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                    />
                </div>
                <div className="flex gap-2">
                    {['all', 'upcoming', 'completed', 'cancelled'].map(s => (
                        <button
                            key={s}
                            className={`btn btn-sm ${statusFilter === s ? 'btn-primary' : 'btn-secondary'}`}
                            onClick={() => setStatusFilter(s)}
                        >
                            {s.charAt(0).toUpperCase() + s.slice(1)}
                        </button>
                    ))}
                </div>
            </div>

            {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                    <div key={i} className="skeleton" style={{ height: 76, borderRadius: 16, marginBottom: 10 }} />
                ))
            ) : filtered.length === 0 ? (
                <div className="card" style={{ textAlign: 'center', padding: 56 }}>
                    <p className="font-medium" style={{ marginBottom: 8 }}>No events found</p>
                    <p className="caption">Create your first event or upload an invitation</p>
                </div>
            ) : (
                <>
                    {grouped.upcoming && grouped.upcoming.length > 0 && (
                        <section style={{ marginBottom: 32 }}>
                            <h3 style={{ marginBottom: 12, fontSize: 14, color: 'var(--text-secondary)' }}>UPCOMING</h3>
                            <AnimatePresence>
                                {grouped.upcoming.map((ev, i) => (
                                    <motion.div
                                        key={ev._id}
                                        className="event-card card-clickable"
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: i * 0.04 }}
                                        onClick={() => setSelectedEvent(ev)}
                                        style={{ marginBottom: 8 }}
                                    >
                                        <div className="event-card-time">
                                            <div className="time">{ev.start_time || 'TBD'}</div>
                                            <div className="date">{ev.date}</div>
                                        </div>
                                        <div className="event-card-divider" />
                                        <div className="event-card-content">
                                            <div className="event-card-title">{ev.title}</div>
                                            <div className="event-card-meta">
                                                {ev.venue_name && <span>{ev.venue_name}</span>}
                                                <span className={`badge badge-${ev.status}`}>{ev.status}</span>
                                            </div>
                                        </div>
                                    </motion.div>
                                ))}
                            </AnimatePresence>
                        </section>
                    )}
                    {grouped.past && grouped.past.length > 0 && (
                        <section>
                            <h3 style={{ marginBottom: 12, fontSize: 14, color: 'var(--text-secondary)' }}>PAST</h3>
                            {grouped.past.map((ev, i) => (
                                <motion.div
                                    key={ev._id}
                                    className="event-card card-clickable"
                                    initial={{ opacity: 0, y: 10 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: i * 0.04 }}
                                    onClick={() => setSelectedEvent(ev)}
                                    style={{ marginBottom: 8, opacity: 0.7 }}
                                >
                                    <div className="event-card-time">
                                        <div className="time">{ev.start_time || 'TBD'}</div>
                                        <div className="date">{ev.date}</div>
                                    </div>
                                    <div className="event-card-divider" />
                                    <div className="event-card-content">
                                        <div className="event-card-title">{ev.title}</div>
                                        <div className="event-card-meta">
                                            {ev.venue_name && <span>{ev.venue_name}</span>}
                                        </div>
                                    </div>
                                </motion.div>
                            ))}
                        </section>
                    )}
                </>
            )}

            {selectedEvent && (
                <EventModal
                    event={selectedEvent}
                    onClose={() => setSelectedEvent(null)}
                    onUpdated={() => { setSelectedEvent(null); fetchEvents() }}
                />
            )}
            {showCreate && (
                <CreateEventModal
                    onClose={() => setShowCreate(false)}
                    onCreated={() => { setShowCreate(false); fetchEvents() }}
                />
            )}
        </div>
    )
}
