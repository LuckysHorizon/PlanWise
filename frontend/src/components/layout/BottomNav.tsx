import { NavLink } from 'react-router-dom'
import { LayoutDashboard, Calendar, MessageSquare, Upload, Settings } from 'lucide-react'

const items = [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Home' },
    { to: '/calendar', icon: Calendar, label: 'Calendar' },
    { to: '/chat', icon: MessageSquare, label: 'Chat' },
    { to: '/upload', icon: Upload, label: 'Upload' },
    { to: '/settings', icon: Settings, label: 'Settings' },
]

export default function BottomNav() {
    return (
        <nav className="bottom-nav">
            <div className="bottom-nav-items">
                {items.map(({ to, icon: Icon, label }) => (
                    <NavLink
                        key={to}
                        to={to}
                        className={({ isActive }) => `bottom-nav-item ${isActive ? 'active' : ''}`}
                    >
                        <Icon />
                        <span>{label}</span>
                    </NavLink>
                ))}
            </div>
        </nav>
    )
}
