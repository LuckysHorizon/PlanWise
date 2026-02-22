import { useEffect, useState } from 'react'
import { useApi } from '../../hooks/useApi'
import { Lightbulb, Navigation, AlertCircle, RefreshCw } from 'lucide-react'
import { format } from 'date-fns'

interface Event {
    _id: string
    title: string
    date: string
    start_time?: string
    venue_name?: string
}

export default function RightPanel() {
    const api = useApi()
    const [upcomingEvents, setUpcomingEvents] = useState<Event[]>([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        api.get('/api/v1/events/upcoming?limit=3')
            .then(r => setUpcomingEvents(r.data))
            .catch(() => { })
            .finally(() => setLoading(false))
    }, [])

    return (
        <aside className="app-right-panel">
            <div className="right-panel-header">
                <h3>Intelligence</h3>
                <p className="caption" style={{ marginTop: 4 }}>
                    {format(new Date(), 'EEEE, MMM d')}
                </p>
            </div>

            {/* Upcoming */}
            <div className="right-panel-section">
                <div className="label" style={{ marginBottom: 12 }}>Upcoming</div>
                {loading ? (
                    Array.from({ length: 3 }).map((_, i) => (
                        <div key={i} className="skeleton" style={{ height: 56, borderRadius: 12, marginBottom: 8 }} />
                    ))
                ) : upcomingEvents.length === 0 ? (
                    <p className="caption" style={{ textAlign: 'center', padding: '16px 0' }}>
                        No upcoming events
                    </p>
                ) : (
                    upcomingEvents.map(ev => (
                        <div key={ev._id} className="insight-card suggestion" style={{ marginBottom: 8 }}>
                            <div className="font-medium" style={{ fontSize: 13 }}>{ev.title}</div>
                            <div className="caption" style={{ marginTop: 2 }}>
                                {ev.date} {ev.start_time ? `at ${ev.start_time}` : ''}
                                {ev.venue_name ? ` · ${ev.venue_name}` : ''}
                            </div>
                        </div>
                    ))
                )}
            </div>

            {/* AI Tip */}
            <div className="right-panel-section">
                <div className="label" style={{ marginBottom: 12 }}>Quick Tip</div>
                <div className="insight-card travel">
                    <div className="flex items-center gap-2 mb-2">
                        <Navigation size={14} color="var(--accent)" />
                        <span className="font-medium" style={{ fontSize: 13 }}>Smart Travel</span>
                    </div>
                    <p className="caption">
                        Upload an invitation and I'll automatically extract the venue
                        and calculate travel time for you.
                    </p>
                </div>
            </div>

            {/* Feature Suggestion */}
            <div className="right-panel-section">
                <div className="label" style={{ marginBottom: 12 }}>AI Features</div>
                <div className="insight-card suggestion" style={{ marginBottom: 8 }}>
                    <div className="flex items-center gap-2 mb-1">
                        <Lightbulb size={14} color="var(--success)" />
                        <span className="font-medium" style={{ fontSize: 13 }}>Chat to Manage</span>
                    </div>
                    <p className="caption">Tell me "Schedule a meeting on Friday at 3PM" and I'll handle it.</p>
                </div>
                <div className="insight-card conflict">
                    <div className="flex items-center gap-2 mb-1">
                        <AlertCircle size={14} color="var(--error)" />
                        <span className="font-medium" style={{ fontSize: 13 }}>Conflict Detection</span>
                    </div>
                    <p className="caption">I'll warn you if a new event overlaps with existing ones.</p>
                </div>
            </div>
        </aside>
    )
}
