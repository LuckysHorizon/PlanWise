import { NavLink } from 'react-router-dom'
import { useUser, UserButton } from '@clerk/clerk-react'
import {
    LayoutDashboard, Calendar, MessageSquare, Upload, Settings, Zap
} from 'lucide-react'

const navItems = [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/calendar', icon: Calendar, label: 'Calendar' },
    { to: '/events', icon: Zap, label: 'Events' },
    { to: '/chat', icon: MessageSquare, label: 'AI Chat' },
    { to: '/upload', icon: Upload, label: 'Upload' },
    { to: '/settings', icon: Settings, label: 'Settings' },
]

export default function Sidebar() {
    const { user } = useUser()

    return (
        <aside className="app-sidebar">
            {/* Logo */}
            <div className="sidebar-logo">
                <div className="sidebar-logo-mark">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.5">
                        <rect x="3" y="4" width="18" height="18" rx="4" />
                        <line x1="16" y1="2" x2="16" y2="6" />
                        <line x1="8" y1="2" x2="8" y2="6" />
                        <line x1="3" y1="10" x2="21" y2="10" />
                    </svg>
                </div>
                <span className="sidebar-logo-text">PlanWise</span>
            </div>

            {/* Navigation */}
            <nav className="sidebar-nav">
                <div className="label" style={{ padding: '8px 12px 6px', marginBottom: 4 }}>Main Menu</div>
                {navItems.map(({ to, icon: Icon, label }) => (
                    <NavLink
                        key={to}
                        to={to}
                        className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
                    >
                        <Icon size={18} />
                        {label}
                    </NavLink>
                ))}
            </nav>

            {/* Footer: user */}
            <div className="sidebar-footer">
                <div className="flex items-center gap-3">
                    <UserButton afterSignOutUrl="/" />
                    <div style={{ minWidth: 0 }}>
                        <div className="font-medium truncate" style={{ fontSize: 13 }}>
                            {user?.firstName} {user?.lastName}
                        </div>
                        <div className="caption truncate">{user?.primaryEmailAddress?.emailAddress}</div>
                    </div>
                </div>
            </div>
        </aside>
    )
}
