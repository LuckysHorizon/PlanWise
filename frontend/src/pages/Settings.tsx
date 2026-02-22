import { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useApi } from '../hooks/useApi'
import { useUser, useClerk } from '@clerk/clerk-react'
import { useTheme } from '../contexts/ThemeContext'
import { useToast } from '../contexts/ToastContext'
import { requestNotificationPermission } from '../lib/firebase'
import {
    User, Moon, Sun, Bell, Calendar, LogOut, ExternalLink, CheckCircle, XCircle
} from 'lucide-react'

interface SettingsSection {
    title: string
    children: React.ReactNode
}

function Section({ title, children }: SettingsSection) {
    return (
        <div className="card" style={{ marginBottom: 16 }}>
            <h3 style={{ marginBottom: 20 }}>{title}</h3>
            {children}
        </div>
    )
}

function ToggleRow({ label, desc, checked, onChange }: { label: string; desc?: string; checked: boolean; onChange: () => void }) {
    return (
        <div className="flex items-center justify-between" style={{ padding: '12px 0', borderBottom: '1px solid var(--border)' }}>
            <div>
                <div className="font-medium" style={{ fontSize: 14 }}>{label}</div>
                {desc && <div className="caption" style={{ marginTop: 2 }}>{desc}</div>}
            </div>
            <label className="toggle">
                <input type="checkbox" checked={checked} onChange={onChange} />
                <span className="toggle-slider" />
            </label>
        </div>
    )
}

export default function Settings() {
    const api = useApi()
    const { user } = useUser()
    const { signOut } = useClerk()
    const { theme, toggleTheme } = useTheme()
    const { showToast } = useToast()
    const [calendarConnected, setCalendarConnected] = useState(false)
    const [notificationsEnabled, setNotificationsEnabled] = useState(false)
    const [loadingCal, setLoadingCal] = useState(true)

    useEffect(() => {
        // Check calendar status
        api.get('/api/v1/calendar/status').then(r => {
            setCalendarConnected(r.data.connected)
        }).catch(() => { }).finally(() => setLoadingCal(false))

        // Check URL params for calendar_connected redirect
        const params = new URLSearchParams(window.location.search)
        if (params.get('calendar_connected') === 'true') {
            setCalendarConnected(true)
            showToast('Google Calendar connected successfully!', 'success')
            window.history.replaceState({}, '', '/settings')
        }
    }, [])

    const connectCalendar = async () => {
        try {
            const res = await api.get('/api/v1/calendar/auth-url')
            window.location.href = res.data.auth_url
        } catch {
            showToast('Failed to initiate Calendar connection', 'error')
        }
    }

    const disconnectCalendar = async () => {
        try {
            await api.post('/api/v1/calendar/disconnect')
            setCalendarConnected(false)
            showToast('Google Calendar disconnected', 'info')
        } catch {
            showToast('Failed to disconnect', 'error')
        }
    }

    const enableNotifications = async () => {
        const token = await requestNotificationPermission()
        if (token) {
            await api.post('/api/v1/notifications/register', { fcm_token: token }).catch(() => { })
            setNotificationsEnabled(true)
            showToast('Push notifications enabled!', 'success')
        } else {
            showToast('Notification permission denied', 'warning')
        }
    }

    return (
        <div className="page-container" style={{ maxWidth: 640 }}>
            <div className="page-header">
                <h1>Settings</h1>
            </div>

            {/* Profile */}
            <Section title="Profile">
                <div className="flex items-center gap-4" style={{ padding: '4px 0 16px' }}>
                    {user?.imageUrl ? (
                        <img src={user.imageUrl} alt="Avatar" style={{ width: 56, height: 56, borderRadius: '50%', objectFit: 'cover' }} />
                    ) : (
                        <div style={{ width: 56, height: 56, borderRadius: '50%', background: 'var(--accent)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <User size={24} color="#fff" />
                        </div>
                    )}
                    <div>
                        <div className="font-semibold" style={{ fontSize: 16 }}>{user?.fullName}</div>
                        <div className="caption">{user?.primaryEmailAddress?.emailAddress}</div>
                        <div className="caption" style={{ marginTop: 4, color: 'var(--success)' }}>Google account</div>
                    </div>
                </div>
            </Section>

            {/* Appearance */}
            <Section title="Appearance">
                <ToggleRow
                    label="Dark Mode"
                    desc="Switch between light and dark theme"
                    checked={theme === 'dark'}
                    onChange={toggleTheme}
                />
            </Section>

            {/* Notifications */}
            <Section title="Notifications">
                <ToggleRow
                    label="Push Notifications"
                    desc="Get reminders for events and status updates"
                    checked={notificationsEnabled}
                    onChange={() => notificationsEnabled ? setNotificationsEnabled(false) : enableNotifications()}
                />
                <div className="caption" style={{ padding: '12px 0 0', color: 'var(--text-tertiary)' }}>
                    Notifications include: 1 day before, 1 hour before, and smart departure reminders.
                </div>
            </Section>

            {/* Google Calendar */}
            <Section title="Google Calendar">
                {loadingCal ? (
                    <div className="skeleton" style={{ height: 56, borderRadius: 12 }} />
                ) : (
                    <div>
                        <div className="flex items-center justify-between" style={{ padding: '12px 0' }}>
                            <div>
                                <div className="flex items-center gap-2 font-medium" style={{ fontSize: 14 }}>
                                    {calendarConnected
                                        ? <><CheckCircle size={16} color="var(--success)" /> Connected</>
                                        : <><XCircle size={16} color="var(--text-tertiary)" /> Not Connected</>
                                    }
                                </div>
                                <div className="caption" style={{ marginTop: 4 }}>
                                    {calendarConnected
                                        ? 'Events sync bidirectionally with your Google Calendar'
                                        : 'Connect to sync events with Google Calendar'
                                    }
                                </div>
                            </div>
                            {calendarConnected ? (
                                <button className="btn btn-danger btn-sm" onClick={disconnectCalendar}>Disconnect</button>
                            ) : (
                                <motion.button
                                    className="btn btn-primary btn-sm flex items-center gap-2"
                                    onClick={connectCalendar}
                                    whileHover={{ scale: 1.02 }}
                                >
                                    <Calendar size={14} /> Connect
                                    <ExternalLink size={12} />
                                </motion.button>
                            )}
                        </div>
                    </div>
                )}
            </Section>

            {/* Logout */}
            <Section title="Account">
                <button
                    className="btn btn-danger w-full flex items-center justify-center gap-2"
                    onClick={() => signOut({ redirectUrl: '/' })}
                >
                    <LogOut size={16} /> Sign Out
                </button>
            </Section>
        </div>
    )
}
