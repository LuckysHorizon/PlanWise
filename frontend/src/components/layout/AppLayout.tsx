import { motion } from 'framer-motion'
import Sidebar from './Sidebar'
import RightPanel from './RightPanel'
import BottomNav from './BottomNav'

interface AppLayoutProps {
    children: React.ReactNode
    fullHeight?: boolean
    hideRight?: boolean
}

export default function AppLayout({ children, fullHeight, hideRight }: AppLayoutProps) {
    return (
        <div className="app-layout">
            <Sidebar />
            <main
                className="app-main"
                style={fullHeight ? { display: 'flex', flexDirection: 'column', overflow: 'hidden' } : undefined}
            >
                <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25 }}
                    style={fullHeight ? { flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' } : undefined}
                >
                    {children}
                </motion.div>
            </main>
            {!hideRight && <RightPanel />}
            <BottomNav />
        </div>
    )
}
