"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { Bell, X, CheckCheck, Send, Play } from "lucide-react";
import Link from "next/link";

export default function NotificationDropdown() {
  const [open, setOpen] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const fetchNotifications = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications?unread=true");
      const data = await res.json();
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch {}
  }, []);

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 10000);
    return () => clearInterval(interval);
  }, [fetchNotifications]);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  async function handleRead(id: string) {
    await fetch(`/api/notifications/${id}/read`, { method: "PUT" });
    fetchNotifications();
  }

  async function handleReadAll() {
    await fetch("/api/notifications/read-all", { method: "PUT" });
    setNotifications([]);
    setUnreadCount(0);
  }

  const iconMap: Record<string, any> = {
    TRANSMISSION: Send,
    PRISE_EN_CHARGE: Play,
  };

  return (
    <div ref={dropdownRef} className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="relative p-2 rounded-lg hover:bg-zinc-50 transition-colors"
      >
        <Bell className="h-5 w-5 text-muted" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-10 z-50 w-80 sm:w-96 rounded-xl border border-border bg-white shadow-lg">
          <div className="flex items-center justify-between px-4 py-3 border-b border-border">
            <h3 className="text-sm font-semibold">Notifications</h3>
            {unreadCount > 0 && (
              <button onClick={handleReadAll}
                className="text-xs text-primary hover:text-primary-light font-medium flex items-center gap-1">
                <CheckCheck className="h-3.5 w-3.5" /> Tout marquer lu
              </button>
            )}
          </div>

          <div className="max-h-96 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="px-4 py-8 text-center text-sm text-muted">
                <Bell className="h-6 w-6 mx-auto mb-2 opacity-50" />
                Aucune nouvelle notification
              </div>
            ) : (
              notifications.map((n: any) => {
                const Icon = iconMap[n.type] || Bell;
                return (
                  <div key={n.id}
                    className="flex items-start gap-3 px-4 py-3 hover:bg-zinc-50 border-b border-border last:border-0">
                    <div className={`rounded-full p-1.5 mt-0.5 ${
                      n.type === "TRANSMISSION" ? "bg-blue-50 text-blue-600" :
                      n.type === "PRISE_EN_CHARGE" ? "bg-green-50 text-green-600" :
                      "bg-zinc-50 text-zinc-600"
                    }`}>
                      <Icon className="h-3.5 w-3.5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium">{n.title}</p>
                      <p className="text-xs text-muted mt-0.5">{n.message}</p>
                      <p className="text-[10px] text-muted mt-1">
                        {n.dossier?.reference}
                        {" · "}{new Date(n.createdAt).toLocaleString("fr-FR")}
                      </p>
                    </div>
                    <Link href={`/dashboard/dossiers/${n.dossierId}`}
                      onClick={() => { handleRead(n.id); setOpen(false); }}
                      className="shrink-0 text-xs text-primary hover:text-primary-light font-medium mt-1">
                      Voir
                    </Link>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
