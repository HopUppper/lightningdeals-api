import React, { useState, useEffect } from 'react';
import { NavLink, Outlet, useNavigate, Link, useLocation } from 'react-router-dom';
import {
  Zap,
  LayoutDashboard,
  Key,
  Activity,
  LifeBuoy,
  Settings,
  LogOut,
  BookOpen,
  CreditCard,
  Menu,
  X,
  Cpu,
  Receipt,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { NotificationCenter } from '../../components/NotificationCenter';

interface NavItem {
  name: string;
  path: string;
  icon: any;
  end?: boolean;
}

export const UserDashboardLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const location = useLocation();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  useEffect(() => {
    if (user && user.role !== 'admin' && !user.emailVerified) {
      navigate(`/verify-email?email=${encodeURIComponent(user.email)}`, { replace: true });
    }
  }, [user, navigate]);

  useEffect(() => {
    setMobileNavOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.body.style.overflow = mobileNavOpen ? 'hidden' : '';
    }
    return () => {
      if (typeof document !== 'undefined') {
        document.body.style.overflow = '';
      }
    };
  }, [mobileNavOpen]);

  // Focused, uncluttered navigation for early-stage customers
  const navItems: NavItem[] = [
    { name: 'Overview', path: '/dashboard', icon: LayoutDashboard, end: true },
    { name: 'API Keys', path: '/dashboard/keys', icon: Key },
    { name: 'Usage', path: '/dashboard/usage', icon: Activity },
    { name: 'Models', path: '/dashboard/models', icon: Cpu },
    { name: 'Plans & Billing', path: '/dashboard/plan', icon: CreditCard },
    { name: 'Orders', path: '/dashboard/orders', icon: Receipt },
    { name: 'Docs', path: '/docs', icon: BookOpen },
    { name: 'Support', path: '/dashboard/support', icon: LifeBuoy },
    { name: 'Settings', path: '/dashboard/settings', icon: Settings },
  ];

  const isStudio =
    location.pathname.startsWith('/dashboard/studio') ||
    location.pathname.startsWith('/dashboard/chat') ||
    location.pathname.startsWith('/dashboard/builder') ||
    location.pathname.startsWith('/dashboard/websites');

  return (
    <div
      className={`ax-bg-grid text-[#18181B] flex flex-col font-sans antialiased ${
        isStudio ? 'h-screen max-h-screen overflow-hidden' : 'min-h-screen'
      }`}
    >
      {/* Top Header */}
      {!isStudio && (
        <header className="h-16 border-b border-zinc-200/90 bg-white/95 backdrop-blur-sm sticky top-0 z-40 px-4 sm:px-6 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileNavOpen(!mobileNavOpen)}
              className="p-2 rounded-lg text-zinc-600 hover:text-zinc-950 md:hidden border border-zinc-200 bg-[#FAF9F7] cursor-pointer"
              aria-label="Toggle Navigation"
            >
              {mobileNavOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>

            <Link to="/" className="flex items-center gap-2.5 group">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#6D28D9] border-2 border-[#18181B] text-white shadow-[2px_2px_0_0_#18181B]">
                <Zap className="w-4 h-4 fill-current text-white" />
              </div>
              <span className="font-display text-base sm:text-lg font-extrabold text-[#18181B] tracking-tight">
                LightningAPI
              </span>
            </Link>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/pricing"
              className="hidden sm:inline-flex items-center px-3 py-1.5 rounded-lg bg-[#6D28D9] hover:bg-[#5B21B6] text-white text-xs font-semibold transition-colors"
            >
              Buy Plan
            </Link>
            <NotificationCenter />
            <div className="flex items-center gap-2.5 border-l border-zinc-200 pl-3">
              <div className="text-right hidden sm:block">
                <p className="text-xs font-semibold text-zinc-950">{user?.name || 'Account'}</p>
                <p className="text-[11px] text-zinc-500 font-mono">{user?.email}</p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="p-2 rounded-xl text-zinc-400 hover:text-zinc-900 hover:bg-zinc-100 transition-colors cursor-pointer"
                title="Sign Out"
                aria-label="Sign out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </header>
      )}

      {/* Main Container */}
      {isStudio ? (
        <div className="flex-1 w-full min-h-0 flex overflow-hidden">
          <Outlet />
        </div>
      ) : (
        <div className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 grid md:grid-cols-[220px_1fr] gap-6 items-start">
          {/* Clean Sidebar Navigation */}
          <aside
            className={`md:block ${
              mobileNavOpen ? 'block' : 'hidden'
            } space-y-1 bg-white p-3 rounded-2xl border border-zinc-200/90 shadow-[0_1px_2px_rgba(24,24,27,0.04)] md:sticky md:top-20`}
          >
            {navItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.end}
                onClick={() => setMobileNavOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 px-3 py-2 rounded-xl text-[13px] transition-all ${
                    isActive
                      ? 'bg-violet-50 text-[#6D28D9] font-semibold border border-violet-200/70'
                      : 'text-zinc-600 font-medium hover:text-zinc-950 hover:bg-[#FAF9F7] border border-transparent'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <item.icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#6D28D9]' : 'text-zinc-400'}`} />
                    <span>{item.name}</span>
                  </>
                )}
              </NavLink>
            ))}
          </aside>

          {/* Content Outlet */}
          <main className="min-w-0 dashboard-shell">
            <Outlet />
          </main>
        </div>
      )}
    </div>
  );
};

export default UserDashboardLayout;
