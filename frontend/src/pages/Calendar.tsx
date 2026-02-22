import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useApi } from '../hooks/useApi'
import {
    format, startOfMonth, endOfMonth, startOfWeek, endOfWeek,
    eachDayOfInterval, isSameMonth, isToday, isSameDay, addMonths, subMonths
} from 'date-fns'
import EventModal from '../components/events/EventModal'
import { ChevronLeft, ChevronRight } from 'lucide-react'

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

export default function Calendar() {
    const api = useApi()
    const [currentMonth, setCurrentMonth] = useState(new Date())
    const [events, setEvents] = useState<Event[]>([])
    const [loading, setLoading] = useState(true)
    const [selectedDay, setSelectedDay] = useState<Date | null>(null)
    const [selectedEvent, setSelectedEvent] = useState<Event | null>(null)

    const fetchEvents = async (month: Date) => {
        setLoading(true)
        const from = format(startOfMonth(month), 'yyyy-MM-dd')
        const to = format(endOfMonth(month), 'yyyy-MM-dd')
        try {
            const res = await api.get(`/api/v1/events?date_from=${from}&date_to=${to}`)
            setEvents(res.data)
        } catch { } finally { setLoading(false) }
    }

    useEffect(() => { fetchEvents(currentMonth) }, [currentMonth])

    const weeks = (() => {
        const start = startOfWeek(startOfMonth(currentMonth))
        const end = endOfWeek(endOfMonth(currentMonth))
        return eachDayOfInterval({ start, end })
    })()

    const eventsForDay = (day: Date) =>
        events.filter(ev => ev.date === format(day, 'yyyy-MM-dd'))

    return (
        <div className="page-container" style={{ maxWidth: 900 }}>
            {/* Header */}
            <div className="page-header">
                <h1>{format(currentMonth, 'MMMM yyyy')}</h1>
                <div className="flex gap-2">
                    <button className="btn-icon btn-secondary" onClick={() => setCurrentMonth(m => subMonths(m, 1))}>
                        <ChevronLeft size={18} />
                    </button>
                    <button className="btn btn-secondary btn-sm" onClick={() => setCurrentMonth(new Date())}>
                        Today
                    </button>
                    <button className="btn-icon btn-secondary" onClick={() => setCurrentMonth(m => addMonths(m, 1))}>
                        <ChevronRight size={18} />
                    </button>
                </div>
            </div>

            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                {/* Day headers */}
                <div className="calendar-grid" style={{ borderBottom: '1px solid var(--border)' }}>
                    {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
                        <div key={d} className="calendar-day-header">{d}</div>
                    ))}
                </div>

                {/* Days grid */}
                <div className="calendar-grid">
                    {weeks.map(day => {
                        const dayEvents = eventsForDay(day)
                        const isCurrentMonth = isSameMonth(day, currentMonth)
                        return (
                            <div
                                key={day.toISOString()}
                                className={`calendar-day ${isToday(day) ? 'today' : ''} ${selectedDay && isSameDay(day, selectedDay) ? 'selected' : ''} ${!isCurrentMonth ? 'other-month' : ''}`}
                                onClick={() => setSelectedDay(day)}
                            >
                                <div className="cal-date">{format(day, 'd')}</div>
                                {loading ? null : dayEvents.slice(0, 2).map(ev => (
                                    <div
                                        key={ev._id}
                                        className="cal-event-chip"
                                        onClick={(e) => { e.stopPropagation(); setSelectedEvent(ev) }}
                                    >
                                        {ev.start_time ? `${ev.start_time} ` : ''}{ev.title}
                                    </div>
                                ))}
                                {dayEvents.length > 2 && (
                                    <div className="caption" style={{ fontSize: 10, paddingTop: 2 }}>
                                        +{dayEvents.length - 2} more
                                    </div>
                                )}
                            </div>
                        )
                    })}
                </div>
            </div>

            {/* Day events list */}
            <AnimatePresence>
                {selectedDay && eventsForDay(selectedDay).length > 0 && (
                    <motion.div
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0 }}
                        style={{ marginTop: 24 }}
                    >
                        <h3 style={{ marginBottom: 12 }}>{format(selectedDay, 'EEEE, MMMM d')}</h3>
                        {eventsForDay(selectedDay).map(ev => (
                            <div
                                key={ev._id}
                                className="event-card card-clickable"
                                style={{ marginBottom: 8 }}
                                onClick={() => setSelectedEvent(ev)}
                            >
                                <div className="event-card-time">
                                    <div className="time">{ev.start_time || 'TBD'}</div>
                                </div>
                                <div className="event-card-divider" />
                                <div className="event-card-content">
                                    <div className="event-card-title">{ev.title}</div>
                                    <div className="event-card-meta">
                                        {ev.venue_name && <span>{ev.venue_name}</span>}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </motion.div>
                )}
            </AnimatePresence>

            {selectedEvent && (
                <EventModal
                    event={selectedEvent}
                    onClose={() => setSelectedEvent(null)}
                    onUpdated={() => { setSelectedEvent(null); fetchEvents(currentMonth) }}
                />
            )}
        </div>
    )
}
