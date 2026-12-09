import React from 'react';
import { Bell, CheckCheck, Mail, MessageSquare } from 'lucide-react';
import { useLostLinkStore } from '../lib/store';

export const NotificationsPage: React.FC = () => {
  const {
    state,
    currentUser,
    markNotificationRead,
    markAllNotificationsRead,
    setCurrentPage,
  } = useLostLinkStore();

  const myMessages = state.notifications.filter(
    (n) => n.recipientRole === state.currentRole
  );

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Notification Inbox ({currentUser.role.toUpperCase()})
          </h1>
          <p className="text-xs text-slate-500">
            Simulated Email &amp; SMS alerts for {currentUser.name} ({currentUser.email} /{' '}
            {currentUser.phone})
          </p>
        </div>

        {myMessages.some((m) => !m.read) && (
          <button
            type="button"
            onClick={markAllNotificationsRead}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <CheckCheck className="h-3.5 w-3.5 text-indigo-600" />
            <span>Mark all read</span>
          </button>
        )}
      </div>

      {myMessages.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <Bell className="mx-auto h-9 w-9 text-slate-300" />
          <p className="mt-2 text-sm font-semibold text-slate-700">Inbox is empty</p>
          <p className="mt-1 text-xs text-slate-500">
            Notifications appear automatically when matches are found, claims submitted, approved, or returned.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {myMessages.map((msg) => (
            <div
              key={msg.id}
              onClick={() => markNotificationRead(msg.id)}
              className={`cursor-pointer rounded-2xl border p-4 transition ${
                msg.read
                  ? 'border-slate-200 bg-white'
                  : 'border-indigo-200 bg-indigo-50/40 shadow-sm'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                      msg.channel === 'email'
                        ? 'bg-sky-100 text-sky-800'
                        : 'bg-violet-100 text-violet-800'
                    }`}
                  >
                    {msg.channel === 'email' ? (
                      <Mail className="h-3 w-3" />
                    ) : (
                      <MessageSquare className="h-3 w-3" />
                    )}
                    {msg.channel}
                  </span>
                  <h2 className="text-sm font-bold text-slate-900">{msg.subject}</h2>
                  {!msg.read && (
                    <span className="h-2 w-2 rounded-full bg-indigo-600" aria-label="Unread" />
                  )}
                </div>
                <span className="text-[11px] text-slate-400">
                  {new Date(msg.createdAt).toLocaleString()}
                </span>
              </div>

              <p className="mt-2 text-xs leading-relaxed text-slate-700">{msg.body}</p>

              {msg.subject.includes('QR Handover Ready') && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setCurrentPage('handover');
                  }}
                  className="mt-2.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  Open QR Pass
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
