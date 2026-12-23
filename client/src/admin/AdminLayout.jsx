import React, { useEffect, useState } from 'react';
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  Bell,
  Briefcase,
  ExternalLink,
  FileText,
  FolderTree,
  Globe,
  GraduationCap,
  HeartHandshake,
  Image,
  KeyRound,
  LayoutDashboard,
  Layers,
  LogOut,
  Mail,
  Menu as MenuIcon,
  MessageSquareQuote,
  Navigation,
  Newspaper,
  Search,
  Settings,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const SIDEBAR_ITEMS = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/admin/pages', label: 'Pages', icon: FileText, perm: 'pages:read' },
  { to: '/admin/page-builder', label: 'Page Builder', icon: Layers, perm: 'sections:write' },
  { to: '/admin/media', label: 'Media Library', icon: Image, perm: 'media:read' },
  { to: '/admin/services', label: 'Services', icon: Briefcase, perm: 'services:write' },
  { to: '/admin/experts', label: 'Experts', icon: Users, perm: 'experts:write' },
  { to: '/admin/volunteers', label: 'Volunteers', icon: HeartHandshake, perm: 'volunteers:write' },
  { to: '/admin/trainings', label: 'Trainings', icon: GraduationCap, perm: 'trainings:write' },
  { to: '/admin/blogs', label: 'Blogs', icon: Newspaper, perm: 'blogs:write' },
  { to: '/admin/categories', label: 'Categories', icon: FolderTree, perm: 'blogs:write' },
  { to: '/admin/testimonials', label: 'Testimonials', icon: MessageSquareQuote, perm: 'testimonials:write' },
  { to: '/admin/menus', label: 'Menus', icon: Navigation, perm: 'menus:write' },
  { to: '/admin/contacts', label: 'Contact Inquiries', icon: Mail, perm: 'contacts:read' },
  { to: '/admin/newsletter', label: 'Newsletter', icon: Bell, perm: 'newsletter:read' },
  { to: '/admin/seo', label: 'SEO Manager', icon: Globe, perm: 'seo:write' },
  { to: '/admin/settings', label: 'Website Settings', icon: Settings, perm: 'settings:write' },
  { to: '/admin/users', label: 'Admin Users', icon: ShieldCheck, role: 'SUPER_ADMIN' },
  { to: '/admin/activity-logs', label: 'Activity Logs', icon: Activity, perm: 'logs:read' },
  { to: '/admin/change-password', label: 'Change Password', icon: KeyRound },
];

export default function AdminLayout() {
  const { user, loading, logout, hasPermission, hasRole } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [quickFilter, setQuickFilter] = useState('');
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    if (!user) return;
    api
      .get('/admin/dashboard/stats')
      .then((res) => setUnreadCount(res.data?.kpis?.unreadInquiries || 0))
      .catch(() => {});
  }, [user, location.pathname]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F9F0]">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-[#6EA343] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-sm text-[#294145] font-medium">Loading Climantra CMS...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/admin/login" replace state={{ from: location.pathname }} />;
  }

  const visibleItems = SIDEBAR_ITEMS.filter((item) => {
    if (item.role && !hasRole(item.role)) return false;
    if (item.perm && !hasPermission(item.perm)) return false;
    if (quickFilter && !item.label.toLowerCase().includes(quickFilter.toLowerCase())) return false;
    return true;
  });

  const pathSegs = location.pathname.replace(/^\/admin\/?/, '').split('/').filter(Boolean);
  const currentTitle =
    SIDEBAR_ITEMS.find((i) => (i.end ? location.pathname === i.to : location.pathname.startsWith(i.to) && i.to !== '/admin'))?.label ||
    'Dashboard';

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login', { replace: true });
  };

  return (
    <div className="min-h-screen flex bg-[#F5F7F6] text-[#294145]">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-64 bg-[#294145] text-white flex flex-col transition-transform duration-200 ${
          sidebarOpen ? 'translate-x-0 visible' : '-translate-x-full invisible lg:translate-x-0 lg:visible'
        }`}
      >
        <div className="p-4 border-b border-white/10 flex items-center justify-between">
          <Link to="/admin" className="flex items-center gap-2.5">
            <img
              src="/uploads/original/climantra-removebg-preview-150x150.png"
              alt="Climantra"
              className="w-9 h-9 rounded-lg bg-white p-1 object-contain"
            />
            <div>
              <p className="font-heading text-lg font-semibold leading-none tracking-wide">CLIMANTRA</p>
              <p className="text-[10px] text-[#9AD66B] uppercase tracking-widest mt-0.5">CMS Admin</p>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-3 pt-3 pb-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-white/50 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={quickFilter}
              onChange={(e) => setQuickFilter(e.target.value)}
              placeholder="Filter modules..."
              className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-white/10 text-xs text-white placeholder:text-white/50 focus:outline-none focus:bg-white/15"
            />
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-0.5">
          {visibleItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl text-[13px] font-medium transition-colors ${
                    isActive
                      ? 'bg-[#6EA343] text-white shadow-sm'
                      : 'text-white/80 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <span className="flex items-center gap-2.5 truncate">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.to === '/admin/contacts' && unreadCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-[#101010] text-[10px] font-bold">
                    {unreadCount}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className="p-3 border-t border-white/10">
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-[13px] font-medium text-red-200 hover:bg-red-500/20 hover:text-white transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content Wrapper */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-white border-b border-gray-200 px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open sidebar"
              className="lg:hidden p-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-[#294145] cursor-pointer"
            >
              <MenuIcon className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] text-gray-400">
                <Link to="/admin" className="hover:text-[#6EA343]">Admin</Link>
                {pathSegs.map((seg, idx) => (
                  <React.Fragment key={idx}>
                    <span>/</span>
                    <span className="capitalize truncate">{seg.replace(/-/g, ' ')}</span>
                  </React.Fragment>
                ))}
              </div>
              <h1 className="font-heading text-lg sm:text-xl font-semibold text-[#294145] truncate leading-tight">
                {currentTitle}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              to="/"
              target="_blank"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-gray-200 text-xs font-medium text-[#294145] hover:border-[#6EA343] hover:text-[#6EA343]"
            >
              <ExternalLink className="w-3.5 h-3.5" /> View Site
            </Link>

            <Link
              to="/admin/contacts"
              className="relative p-2 rounded-xl bg-gray-100 hover:bg-[#F4F9F0] text-[#294145]"
              aria-label="Inquiries Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#6EA343] text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </Link>

            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((v) => !v)}
                className="flex items-center gap-2 p-1.5 pr-3 rounded-xl border border-gray-200 hover:border-[#6EA343] cursor-pointer"
              >
                <div className="w-7 h-7 rounded-lg bg-[#6EA343] text-white font-heading font-bold text-sm flex items-center justify-center">
                  {user.name?.[0]?.toUpperCase() || 'A'}
                </div>
                <div className="hidden md:block text-left">
                  <p className="text-xs font-semibold text-[#294145] leading-none">{user.name}</p>
                  <p className="text-[10px] text-[#6EA343] mt-0.5">{user.roles?.[0] || 'ADMIN'}</p>
                </div>
              </button>

              {profileMenuOpen && (
                <div
                  className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-xl border border-gray-100 py-1.5 z-50"
                  onMouseLeave={() => setProfileMenuOpen(false)}
                >
                  <Link
                    to="/admin/change-password"
                    onClick={() => setProfileMenuOpen(false)}
                    className="block px-4 py-2 text-xs text-[#294145] hover:bg-[#F4F9F0]"
                  >
                    Profile &amp; Password
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full text-left px-4 py-2 text-xs text-red-600 hover:bg-red-50 cursor-pointer"
                  >
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main className="flex-1 p-4 sm:p-6 overflow-x-hidden">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
