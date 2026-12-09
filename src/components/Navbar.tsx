import React from 'react';
import {
  Bell,
  Compass,
  FileSearch,
  Home,
  QrCode,
  ShieldCheck,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { useLostLinkStore, type AppPage } from '../lib/store';
import type { UserRole } from '../lib/types';

const ROLES: Array<{ id: UserRole; label: string; badge: string }> = [
  { id: 'student', label: 'Student', badge: 'Maya Patel' },
  { id: 'staff', label: 'Staff', badge: 'Marcus Chen' },
  { id: 'admin', label: 'Admin', badge: 'Dr. Elena Vance' },
];

export const Navbar: React.FC = () => {
  const { state, currentPage, setCurrentPage, setRole, currentUser } = useLostLinkStore();

  const unreadCount = state.notifications.filter(
    (n) => n.recipientRole === state.currentRole && !n.read
  ).length;

  const navItems: Array<{
    id: AppPage;
    label: string;
    icon: React.ReactNode;
    roles?: UserRole[];
  }> = [
    { id: 'home', label: 'Home', icon: <Home className="h-4 w-4" /> },
    { id: 'matches', label: 'Matches', icon: <Sparkles className="h-4 w-4" /> },
    { id: 'admin', label: 'Admin', icon: <ShieldCheck className="h-4 w-4" /> },
    { id: 'handover', label: 'Handover', icon: <QrCode className="h-4 w-4" /> },
    { id: 'notifications', label: 'Inbox', icon: <Bell className="h-4 w-4" /> },
  ];

  const handleRoleChange = (role: UserRole) => {
    setRole(role);
    if (role === 'admin' && (currentPage === 'report-lost' || currentPage === 'verification')) {
      setCurrentPage('admin');
    } else if (role === 'staff' && currentPage === 'admin') {
      setCurrentPage('handover');
    }
  };

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto max-w-6xl px-3 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-2 py-2.5">
          {/* Brand */}
          <button
            type="button"
            onClick={() => setCurrentPage('home')}
            className="flex items-center gap-2 text-left focus:outline-none"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <Compass className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-base font-bold tracking-tight text-slate-900">LostLink</span>
                <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-indigo-700">
                  Demo
                </span>
              </div>
              <p className="hidden text-[11px] text-slate-500 sm:block">
                Campus AI Lost &amp; Found Recovery
              </p>
            </div>
          </button>

          {/* Role Switcher */}
          <div className="flex items-center gap-2">
            <div
              className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1"
              role="group"
              aria-label="Role Switcher"
            >
              {ROLES.map((r) => {
                const active = state.currentRole === r.id;
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => handleRoleChange(r.id)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition sm:px-3 ${
                      active
                        ? 'bg-white text-indigo-700 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {r.label}
                  </button>
                );
              })}
            </div>
            <div className="hidden items-center gap-1.5 rounded-lg bg-slate-50 px-2.5 py-1 text-xs text-slate-600 md:flex">
              <UserCheck className="h-3.5 w-3.5 text-indigo-600" />
              <span className="font-medium text-slate-800">{currentUser.name}</span>
            </div>
          </div>
        </div>

        {/* Navigation Strip */}
        <nav className="flex flex-wrap items-center gap-1 pb-2" aria-label="Primary">
          {navItems.map((item) => {
            const active = currentPage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setCurrentPage(item.id)}
                className={`relative flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition sm:text-sm ${
                  active
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
                {item.id === 'notifications' && unreadCount > 0 && (
                  <span
                    className={`ml-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold ${
                      active ? 'bg-white text-indigo-700' : 'bg-rose-600 text-white'
                    }`}
                  >
                    {unreadCount}
                  </span>
                )}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setCurrentPage('report-lost')}
            className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition sm:text-sm ${
              currentPage === 'report-lost'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <FileSearch className="h-4 w-4" />
            <span>Report Lost</span>
          </button>
          <button
            type="button"
            onClick={() => setCurrentPage('report-found')}
            className={`flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition sm:text-sm ${
              currentPage === 'report-found'
                ? 'bg-indigo-600 text-white shadow-sm'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <span>Report Found</span>
          </button>
        </nav>
      </div>
    </header>
  );
};
