import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
import { SignInButton, SignedIn, SignedOut } from '@clerk/clerk-react'
import { useTheme } from '../contexts/ThemeContext'
import { Calendar, MessageSquare, Upload, Navigation, Bell, Moon, Sun, ArrowRight } from 'lucide-react'

const features = [
    {
        icon: MessageSquare,
        title: 'AI Task Manager',
        desc: 'Chat naturally to create, update, and manage events. Powered by Groq LLM.',
    },
    {
        icon: Upload,
        title: 'Invitation Upload',
        desc: 'Upload invitation images or PDFs. AI extracts all event details automatically.',
    },
    {
        icon: Navigation,
        title: 'Travel Intelligence',
        desc: 'Real-time traffic-aware departure suggestions for every event.',
    },
    {
        icon: Bell,
        title: 'Smart Notifications',
        desc: 'Get push reminders 1 day before, 1 hour before, and at ideal departure time.',
    },
]

export default function Landing() {
    const navigate = useNavigate()
    const { theme, toggleTheme } = useTheme()

    return (
        <div style={{ minHeight: '100vh', background: 'var(--bg-primary)' }}>
            {/* Header */}
            <header className="landing-header">
                <div className="flex items-center gap-3">
                    <div style={{
                        width: 32, height: 32, background: 'var(--accent)',
                        borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center'
                    }}>
                        <Calendar size={18} color="#fff" />
                    </div>
                    <span style={{ fontSize: 17, fontWeight: 600, letterSpacing: -0.3 }}>PlanWise</span>
                </div>
                <div className="flex items-center gap-3">
                    <button className="btn-icon btn-ghost" onClick={toggleTheme} aria-label="Toggle theme">
                        {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
                    </button>
                    <SignedOut>
                        <SignInButton mode="modal">
                            <button className="btn btn-primary btn-sm">Sign In</button>
                        </SignInButton>
                    </SignedOut>
                    <SignedIn>
                        <button className="btn btn-primary btn-sm" onClick={() => navigate('/dashboard')}>
                            Open App
                        </button>
                    </SignedIn>
                </div>
            </header>

            {/* Hero */}
            <section className="landing-hero" style={{ paddingTop: 80, paddingBottom: 80 }}>
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                >
                    <div className="badge badge-upcoming" style={{ marginBottom: 20, display: 'inline-flex' }}>
                        AI-Powered Scheduling
                    </div>
                    <h1 style={{ marginBottom: 20, letterSpacing: -1 }}>
                        Your intelligent<br />time companion
                    </h1>
                    <p style={{ color: 'var(--text-secondary)', maxWidth: 520, margin: '0 auto 40px', fontSize: 17 }}>
                        PlanWise uses conversational AI to manage your schedule, extract event
                        details from invitations, and ensure you're always on time.
                    </p>
                    <div className="flex justify-center gap-3" style={{ flexWrap: 'wrap' }}>
                        <SignedOut>
                            <SignInButton mode="modal">
                                <motion.button
                                    className="btn btn-primary"
                                    style={{ fontSize: 16, padding: '13px 28px' }}
                                    whileHover={{ scale: 1.03 }}
                                    whileTap={{ scale: 0.98 }}
                                >
                                    Get Started Free
                                    <ArrowRight size={18} />
                                </motion.button>
                            </SignInButton>
                        </SignedOut>
                        <SignedIn>
                            <motion.button
                                className="btn btn-primary"
                                style={{ fontSize: 16, padding: '13px 28px' }}
                                whileHover={{ scale: 1.03 }}
                                onClick={() => navigate('/dashboard')}
                            >
                                Go to Dashboard
                                <ArrowRight size={18} />
                            </motion.button>
                        </SignedIn>
                    </div>
                </motion.div>
            </section>

            {/* Features */}
            <section className="landing-features">
                {features.map((f, i) => (
                    <motion.div
                        key={f.title}
                        className="feature-card"
                        initial={{ opacity: 0, y: 24 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.4, delay: 0.1 * i }}
                        whileHover={{ y: -4 }}
                    >
                        <div className="feature-icon">
                            <f.icon size={20} />
                        </div>
                        <h3 style={{ marginBottom: 8 }}>{f.title}</h3>
                        <p className="caption" style={{ fontSize: 14, lineHeight: 1.6 }}>{f.desc}</p>
                    </motion.div>
                ))}
            </section>

            {/* Footer */}
            <footer className="landing-footer">
                <span>PlanWise — AI Event Management</span>
                <div className="flex gap-4">
                    <a href="#" className="caption">Privacy</a>
                    <a href="#" className="caption">Terms</a>
                    <a href="#" className="caption">Contact</a>
                </div>
            </footer>
        </div>
    )
}
