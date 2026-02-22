import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { useApi } from '../hooks/useApi'
import { useUser } from '@clerk/clerk-react'
import { format } from 'date-fns'
import { Plus, Zap, Calendar, MessageSquare, Upload, ArrowRight } from 'lucide-react'
import EventModal from '../components/events/EventModal'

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

export default function Dashboard() {
    const api = useApi()
    const navigate = useNavigate()
    const { user } = useUser()
    const [todayEvents, setTodayEvents] = useState<Event[]>([])
    const [upcomingEvents, setUpcomingEvents] = useState<Event[]>([])
    const [loading, setLoading] = useState(true)
    const [selectedEvent, setSelectedEvent] = useState<Event | null>(null)

    const today = format(new Date(), 'EEEE, MMMM d')

    useEffect(() => {
        // Sync user on first load
        api.post('/api/v1/auth/sync').catch(() => { })
        Promise.all([
            api.get('/api/v1/events/today'),
            api.get('/api/v1/events/upcoming?limit=5'),
        ]).then(([t, u]) => {
            setTodayEvents(t.data)
            setUpcomingEvents(u.data)
        }).catch(() => { }).finally(() => setLoading(false))
    }, [])

    const quickActions = [
        { icon: MessageSquare, label: 'Chat with AI', to: '/chat', color: 'var(--accent)' },
        { icon: Upload, label: 'Upload Invite', to: '/upload', color: 'var(--success)' },
        { icon: Calendar, label: 'View Calendar', to: '/calendar', color: 'var(--warning)' },
    ]

    return (
        <div className="page-container" style={{ maxWidth: 900 }}>
            {/* Header */}
            <div className="page-header" style={{ marginBottom: 32 }}>
                <div>
                    <h1 style={{ marginBottom: 4 }}>
                        Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'},
                        {' '}{user?.firstName}
                    </h1>
                    <p className="caption">{today}</p>
                </div>
                <button className="btn btn-primary" onClick={() => navigate('/events')}>
                    <Plus size={16} /> New Event
                </button>
            </div>

            {/* Quick Actions */}
            <div className="flex gap-3" style={{ marginBottom: 32, flexWrap: 'wrap' }}>
                {quickActions.map(({ icon: Icon, label, to, color }) => (
                    <motion.button
                        key={to}
                        className="btn btn-secondary"
                        onClick={() => navigate(to)}
                        whileHover={{ scale: 1.02 }}
                        style={{ gap: 8 }}
                    >
                        <Icon size={16} color={color} />
                        {label}
                    </motion.button>
                ))}
            </div>

            {/* Today's Events */}
            <section style={{ marginBottom: 40 }}>
                <div className="flex items-center justify-between mb-4">
                    <h2 style={{ fontSize: 20 }}>Today</h2>
                    <span className="caption">{todayEvents.length} event{todayEvents.length !== 1 ? 's' : ''}</span>
                </div>

                {loading ? (
                    Array.from({ length: 2 }).map((_, i) => (
                        <div key={i} className="skeleton" style={{ height: 80, borderRadius: 16, marginBottom: 10 }} />
                    ))
                ) : todayEvents.length === 0 ? (
                    <div className="card" style={{ textAlign: 'center', padding: 40 }}>
                        <Zap size={32} color="var(--text-tertiary)" style={{ margin: '0 auto 12px' }} />
                        <p className="font-medium">No events today</p>
                        <p className="caption" style={{ marginTop: 4 }}>
                            Chat with the AI or upload an invitation to get started
                        </p>
                    </div>
                ) : (
                    todayEvents.map((ev, i) => (
                        <motion.div
                            key={ev._id}
                            className="event-card"
                            initial={{ opacity: 0, y: 12 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: i * 0.05 }}
                            onClick={() => setSelectedEvent(ev)}
                            style={{ marginBottom: 10 }}
                        >
                            <div className="event-card-time">
                                <div className="time">{ev.start_time || '--:--'}</div>
                                <div className="date">{format(new Date(), 'MMM d')}</div>
                            </div>
                            <div className="event-card-divider" />
                            <div className="event-card-content">
                                <div className="event-card-title">{ev.title}</div>
                                <div className="event-card-meta">
                                    {ev.venue_name && <span>{ev.venue_name}</span>}
                                    {ev.end_time && <span>Until {ev.end_time}</span>}
                                    <span className={`badge badge-${ev.status}`}>{ev.status}</span>
                                </div>
                            </div>
                        </motion.div>
                    ))
                )}
            </section>

            {/* Upcoming Events */}
            <section>
                <div className="flex items-center justify-between mb-4">
                    <h2 style={{ fontSize: 20 }}>Upcoming</h2>
                    <button className="btn btn-ghost btn-sm flex items-center gap-1" onClick={() => navigate('/events')}>
                        View all <ArrowRight size={14} />
                    </button>
                </div>

                {loading ? (
                    Array.from({ length: 3 }).map((_, i) => (
                        <div key={i} className="skeleton" style={{ height: 72, borderRadius: 16, marginBottom: 8 }} />
                    ))
                ) : upcomingEvents.length === 0 ? (
                    <p className="caption" style={{ textAlign: 'center', padding: 20 }}>
                        No upcoming events scheduled
                    </p>
                ) : (
                    upcomingEvents.map((ev, i) => (
                        <motion.div
                            key={ev._id}
                            className="event-card card-clickable"
                            initial={{ opacity: 0, y: 12 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: i * 0.05 + 0.1 }}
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
                                </div>
                            </div>
                        </motion.div>
                    ))
                )}
            </section>

            {selectedEvent && (
                <EventModal
                    event={selectedEvent}
                    onClose={() => setSelectedEvent(null)}
                    onUpdated={() => {
                        setSelectedEvent(null)
                        setLoading(true)
                        Promise.all([
                            api.get('/api/v1/events/today'),
                            api.get('/api/v1/events/upcoming?limit=5'),
                        ]).then(([t, u]) => {
                            setTodayEvents(t.data)
                            setUpcomingEvents(u.data)
                        }).finally(() => setLoading(false))
                    }}
                />
            )}
        </div>
    )
}
