import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Zap,
  Menu,
  X,
  Key,
  ArrowRight,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  ShoppingBag,
  Settings,
  CreditCard,
  Activity,
  LifeBuoy,
  BookOpen,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export const SiteHeader: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const { user, logout } = useAuth();
  const { cartItems, openCart } = useCart();
  const location = useLocation();
  const navigate = useNavigate();
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMobileMenuOpen(false);
    setProfileDropdownOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setProfileDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    setProfileDropdownOpen(false);
    await logout();
    navigate('/');
  };

  const navLinks = [
    { name: 'Plans', href: '/pricing' },
    { name: 'Models', href: '/models' },
    { name: 'How It Works', href: '/how-it-works' },
    { name: 'Documentation', href: '/docs' },
    { name: 'Check Key', href: '/check-key' },
    { name: 'FAQ', href: '/faq' },
  ];

  const getUserInitials = () => {
    if (!user) return 'U';
    if (user.name && user.name.trim()) {
      const parts = user.name.trim().split(/\s+/);
      if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
      return user.name.slice(0, 2).toUpperCase();
    }
    return user.email ? user.email.slice(0, 2).toUpperCase() : 'U';
  };

  return (
    <header className="sticky top-0 z-50 px-3 sm:px-4 py-3 pointer-events-none font-sans">
      <nav
        aria-label="Primary"
        className="pointer-events-auto mx-auto flex max-w-5xl items-center justify-between gap-2 sm:gap-3 rounded-2xl md:rounded-full border-2 border-[#18181B] bg-white/95 backdrop-blur-md px-3 sm:px-5 py-2 sm:py-2.5 shadow-[3px_3px_0_0_#18181B] sm:shadow-[4px_4px_0_0_#18181B]"
      >
        {/* Brand Wordmark */}
        <Link
          to="/"
          className="flex items-center gap-1.5 sm:gap-2 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-600 rounded-lg shrink-0"
          aria-label="LightningAPI Homepage"
        >
          <div className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-xl bg-[#6D28D9] text-white border-2 border-[#18181B] shadow-[2px_2px_0_0_#18181B] group-hover:-translate-y-0.5 transition-transform">
            <Zap className="w-3.5 h-3.5 sm:w-4 sm:h-4 fill-current text-white" />
          </div>
          <div className="flex items-baseline">
            <span className="text-sm sm:text-lg font-extrabold tracking-tight font-display text-[#18181B]">
              LightningAPI
            </span>
            <span className="hidden sm:inline text-xs font-mono font-semibold text-zinc-500 ml-0.5">
              .pro
            </span>
          </div>
        </Link>

        {/* Desktop Links */}
        <div className="hidden lg:flex items-center gap-1 xl:gap-2">
          {navLinks.map((link) => {
            const isActive = location.pathname === link.href;
            return (
              <Link
                key={link.name}
                to={link.href}
                className={`px-3 py-1.5 text-sm font-semibold rounded-full transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-[#F3F2EF] text-[#18181B]'
                    : 'text-[#52525B] hover:text-[#18181B] hover:bg-[#FAF9F7]'
                }`}
              >
                {link.name}
              </Link>
            );
          })}
        </div>

        {/* Desktop Right Actions */}
        <div className="hidden lg:flex items-center gap-2.5 shrink-0">
          {cartItems.length > 0 && (
            <button
              type="button"
              onClick={openCart}
              className="relative p-2 rounded-full border-2 border-[#18181B] bg-white text-[#18181B] hover:bg-[#F3F2EF] transition-colors cursor-pointer"
              title="View cart"
              aria-label={`Cart with ${cartItems.length} items`}
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="absolute -top-1.5 -right-1.5 bg-[#6D28D9] text-white text-[10px] w-4 h-4 rounded-full flex items-center justify-center font-mono font-bold border border-[#18181B]">
                {cartItems.length}
              </span>
            </button>
          )}

          {user ? (
            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                className="flex items-center gap-2 p-1 pl-1.5 pr-3 rounded-full bg-white hover:bg-[#F3F2EF] border-2 border-[#18181B] text-[#18181B] transition-colors cursor-pointer"
                aria-expanded={profileDropdownOpen}
                aria-haspopup="true"
              >
                <div className="w-7 h-7 rounded-full bg-[#6D28D9] text-white font-bold text-xs flex items-center justify-center shrink-0">
                  {getUserInitials()}
                </div>
                <span className="text-xs font-bold max-w-[110px] truncate">
                  {user.name || user.email.split('@')[0]}
                </span>
                <ChevronDown className={`w-3.5 h-3.5 text-zinc-500 transition-transform ${profileDropdownOpen ? 'rotate-180' : ''}`} />
              </button>

              <AnimatePresence>
                {profileDropdownOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.98 }}
                    transition={{ duration: 0.14 }}
                    className="absolute right-0 top-full mt-3 w-64 rounded-2xl bg-white border-2 border-[#18181B] shadow-[4px_4px_0_0_#18181B] py-2 z-50 text-[#18181B]"
                  >
                    <div className="px-4 py-3 border-b border-zinc-200 bg-[#FAF9F7]">
                      <p className="text-xs font-bold truncate">{user.name || 'LightningAPI User'}</p>
                      <p className="text-[11px] text-zinc-500 truncate font-mono">{user.email}</p>
                    </div>
                    <div className="py-1">
                      <Link
                        to={user.role === 'admin' ? '/deez' : '/dashboard'}
                        className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium hover:bg-[#F3F2EF]"
                      >
                        <LayoutDashboard className="w-4 h-4 text-[#6D28D9]" />
                        <span>Dashboard</span>
                      </Link>
                      <Link to="/dashboard/keys" className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium hover:bg-[#F3F2EF]">
                        <Key className="w-4 h-4 text-zinc-500" />
                        <span>API Keys</span>
                      </Link>
                      <Link to="/dashboard/orders" className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium hover:bg-[#F3F2EF]">
                        <CreditCard className="w-4 h-4 text-zinc-500" />
                        <span>Orders &amp; Plans</span>
                      </Link>
                      <Link to="/dashboard/usage" className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium hover:bg-[#F3F2EF]">
                        <Activity className="w-4 h-4 text-zinc-500" />
                        <span>Usage Analytics</span>
                      </Link>
                      <Link to="/dashboard/docs" className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium hover:bg-[#F3F2EF]">
                        <BookOpen className="w-4 h-4 text-zinc-500" />
                        <span>Developer Docs</span>
                      </Link>
                      <Link to="/dashboard/support" className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium hover:bg-[#F3F2EF]">
                        <LifeBuoy className="w-4 h-4 text-zinc-500" />
                        <span>Support</span>
                      </Link>
                      <Link to="/dashboard/settings" className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium hover:bg-[#F3F2EF]">
                        <Settings className="w-4 h-4 text-zinc-500" />
                        <span>Account Settings</span>
                      </Link>
                    </div>
                    <div className="pt-1 mt-1 border-t border-zinc-200">
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer text-left"
                      >
                        <LogOut className="w-4 h-4" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ) : (
            <>
              <Link
                to="/login"
                className="px-3 py-1.5 text-sm font-semibold text-[#52525B] hover:text-[#18181B] transition-colors whitespace-nowrap"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="ax-pill-accent px-4 py-2 text-xs sm:text-sm whitespace-nowrap"
              >
                <span>Get Started</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </>
          )}
        </div>

        {/* Mobile / Tablet Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2 lg:hidden shrink-0">
          {cartItems.length > 0 && (
            <button
              type="button"
              onClick={openCart}
              className="relative p-1.5 sm:p-2 rounded-full border-2 border-[#18181B] bg-white text-[#18181B]"
              aria-label="View cart"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="absolute -top-1 -right-1 bg-[#6D28D9] text-white text-[10px] w-4 h-4 rounded-full flex items-center justify-center font-mono font-bold">
                {cartItems.length}
              </span>
            </button>
          )}
          <Link
            to={user ? '/dashboard' : '/pricing'}
            className="ax-pill-accent px-3 py-1.5 text-[11px] sm:text-xs whitespace-nowrap"
          >
            {user ? 'Dashboard' : 'Plans'}
          </Link>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-xl border-2 border-[#18181B] bg-[#FAF9F7] text-[#18181B] cursor-pointer"
            aria-label={mobileMenuOpen ? 'Close navigation' : 'Open navigation'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </nav>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.16 }}
            className="pointer-events-auto lg:hidden mx-auto mt-2 max-w-5xl rounded-2xl border-2 border-[#18181B] bg-white p-4 shadow-[4px_4px_0_0_#18181B] space-y-3"
          >
            <div className="grid grid-cols-1 gap-1">
              {navLinks.map((link) => (
                <Link
                  key={link.name}
                  to={link.href}
                  className="flex items-center justify-between px-3 py-2.5 text-sm font-semibold text-[#18181B] rounded-xl hover:bg-[#F3F2EF]"
                >
                  <span>{link.name}</span>
                  <ArrowRight className="w-4 h-4 text-zinc-400" />
                </Link>
              ))}
            </div>
            <div className="pt-3 border-t border-zinc-200 flex flex-col gap-2">
              {user ? (
                <div className="flex items-center justify-between gap-2">
                  <Link
                    to={user.role === 'admin' ? '/deez' : '/dashboard'}
                    className="flex-1 text-center py-2.5 rounded-full bg-[#18181B] text-white text-sm font-bold"
                  >
                    Dashboard
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="px-4 py-2.5 rounded-full border-2 border-[#18181B] text-rose-600 text-sm font-bold"
                  >
                    Sign Out
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to="/login"
                    className="ax-pill-secondary py-2.5 text-sm text-center"
                  >
                    Login
                  </Link>
                  <Link
                    to="/register"
                    className="ax-pill-accent py-2.5 text-sm text-center"
                  >
                    Get Started
                  </Link>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
};

export default SiteHeader;
