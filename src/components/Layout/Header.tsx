import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { User } from 'lucide-react';
import NotificationBell from '../NotificationBell';
import Logo from '../Logo';

import { useAuth } from '../../contexts/AuthContext';
import DemoBadge from '../../demo/DemoBadge';
import { DEMO_ENTRY_PATH } from '../../demo/demoMode';

export default function Header() {
    const { user } = useAuth();
    const location = useLocation();
    const isAuthPage = ['/login', '/signup', '/reset-password', DEMO_ENTRY_PATH].includes(location.pathname);

    if (isAuthPage) return null;

    return (
        <>
            {/* Desktop Header */}
            <header
                className="
          hidden md:block
          sticky top-0 z-50
          bg-white/80 dark:bg-ios-card-dark/80 backdrop-blur-xl
          border-b border-gray-100 dark:border-ios-separator-dark
          shadow-sm
          transition-all duration-200
        "
            >
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-center md:justify-between">
                    {/* Left: Logo */}
                    <Link to="/dashboard" className="group">
                        <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                            <Logo size="md" />
                        </motion.div>
                    </Link>

                    <DemoBadge />

                    {/* Right: Notifications & Profile */}
                    {user && (
                        <div className="flex items-center gap-4">
                            <NotificationBell />
                            <Link to="/profile" className="w-8 h-8 rounded-full bg-gray-100 dark:bg-ios-surface-dark flex items-center justify-center hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors">
                                <User className="w-5 h-5 text-gray-600 dark:text-gray-400" />
                            </Link>
                        </div>
                    )}
                </div>
            </header>

            {/* Mobile Header */}
            <header
                className="
          md:hidden
          fixed top-0 left-0 right-0 z-50
          bg-white dark:bg-ios-card-dark
          border-b border-gray-100 dark:border-ios-separator-dark
          shadow-sm
        "
                style={{ paddingTop: 'max(env(safe-area-inset-top), 48px)' }}
            >
                <div className={`relative px-4 h-16 flex items-center justify-center`}>
                    <DemoBadge compact />
                    {/* Logo only */}
                    <Link to="/dashboard">
                        <Logo size="sm" />
                    </Link>
                </div>
            </header>
        </>
    );
}
