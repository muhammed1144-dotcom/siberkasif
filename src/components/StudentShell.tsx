"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Award,
  BookOpen,
  ClipboardCheck,
  Flame,
  Gamepad2,
  LayoutDashboard,
  LogOut,
  Menu,
  Shield,
  Trophy,
  X,
} from "lucide-react";
import { BrandLogo } from "./BrandLogo";

export interface MeResponse {
  user: {
    id: number;
    email: string;
    username: string;
    role: "admin" | "student";
    gradeLevelId: number | null;
    gradeLevelName: string | null;
    dailyLimit: number;
    xpPoints: number;
  };
  quota: {
    used: number;
    limit: number;
    remaining: number;
    usageDate: string;
    isExceeded: boolean;
    periodLabel: string;
  };
  level: {
    level: number;
    title: string;
    currentLevelXp: number;
    nextLevelXp: number;
    progressPercent: number;
  };
  badges: {
    code: string;
    name: string;
    description: string;
    icon: string;
    color: string;
    earned_at: string;
  }[];
  journey: {
    preTestCompleted: boolean;
    preTestFirstScore: number | null;
    preTestAttempts: number;
    completedContents: number;
    totalContents: number;
    gamesPlayed: number;
    avgGameAccuracy: number;
    postTestUnlocked: boolean;
    postTestCompleted: boolean;
    postTestLatestScore: number | null;
    postTestAttempts: number;
  };
}

export function StudentShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [me, setMe] = useState<MeResponse | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  async function refreshMe() {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.status === 401) {
        router.push("/giris");
        return;
      }
      if (res.ok) {
        const data = await res.json();
        setMe(data);
      }
    } catch {
      // ignore transient network errors
    }
  }

  useEffect(() => {
    refreshMe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/giris");
    router.refresh();
  }

  const navItems = [
    { href: "/panel", label: "Genel Bakış", icon: LayoutDashboard },
    { href: "/panel/on-test", label: "1. Ön Test", icon: ClipboardCheck },
    { href: "/panel/egitim", label: "2. Eğitimler", icon: BookOpen },
    { href: "/panel/oyunlar", label: "3. Oyunlar & Görevler", icon: Gamepad2 },
    { href: "/panel/son-test", label: "4. Son Test & Gelişim", icon: Trophy },
  ];

  const quotaPct = me
    ? Math.min(100, Math.round((me.quota.used / Math.max(1, me.quota.limit)) * 100))
    : 0;

  return (
    <div className="min-h-screen bg-[#070d19] text-slate-100">
      {/* Üst Çubuk */}
      <header className="sticky top-0 z-30 border-b border-slate-800/90 bg-slate-950/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(!mobileOpen)}
              className="rounded-lg border border-slate-800 p-2 text-slate-300 lg:hidden"
              aria-label="Menüyü aç"
            >
              {mobileOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
            <Link href="/panel">
              <BrandLogo size="sm" />
            </Link>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-4">
            {me && (
              <>
                {/* Günlük Kota Göstergesi */}
                <div
                  className={`hidden items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-medium sm:flex ${
                    me.quota.isExceeded
                      ? "border-rose-500/40 bg-rose-500/10 text-rose-200"
                      : "border-slate-800 bg-slate-900 text-slate-300"
                  }`}
                  title="Günlük kullanım hakkınız her gece 00:00'da yenilenir."
                >
                  <Flame
                    size={14}
                    className={
                      me.quota.isExceeded ? "text-rose-400" : "text-amber-400"
                    }
                  />
                  <span>
                    Günlük Hak:{" "}
                    <strong className="text-white">
                      {me.quota.remaining}/{me.quota.limit}
                    </strong>
                  </span>
                </div>

                {/* XP & Kullanıcı */}
                <div className="hidden items-center gap-2 rounded-xl border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs md:flex">
                  <Award size={14} className="text-cyan-400" />
                  <span className="font-semibold text-white">
                    {me.user.username}
                  </span>
                  {me.user.gradeLevelName && (
                    <span className="rounded-md bg-cyan-500/15 px-1.5 py-0.5 text-[11px] text-cyan-300">
                      {me.user.gradeLevelName}
                    </span>
                  )}
                </div>

                {me.user.role === "admin" && (
                  <Link
                    href="/admin"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20"
                  >
                    <Shield size={14} />
                    Yönetici Paneli
                  </Link>
                )}
              </>
            )}

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-300 transition hover:border-rose-500/50 hover:text-rose-300"
            >
              <LogOut size={14} />
              <span className="hidden sm:inline">Çıkış</span>
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-7xl gap-6 px-4 py-6 sm:px-6">
        {/* Masaüstü Sol Menü */}
        <aside className="hidden w-64 shrink-0 lg:block">
          <div className="sticky top-20 space-y-4">
            <nav className="rounded-2xl border border-slate-800 bg-slate-900/75 p-3">
              <div className="mb-2 px-3 pt-1 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Öğrenme Yolculuğu
              </div>
              <div className="space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                        active
                          ? "bg-cyan-500/15 text-cyan-300 shadow-inner shadow-cyan-500/10"
                          : "text-slate-300 hover:bg-slate-800/70 hover:text-white"
                      }`}
                    >
                      <Icon size={18} />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            </nav>

            {/* Kota ve Seviye Kartı */}
            {me && (
              <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-300">
                    Seviye {me.level.level}: {me.level.title}
                  </span>
                  <span className="font-mono text-cyan-400">
                    {me.user.xpPoints} XP
                  </span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all"
                    style={{ width: `${me.level.progressPercent}%` }}
                  />
                </div>

                <div className="mt-4 border-t border-slate-800 pt-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">Günlük Kullanım Kotası</span>
                    <span
                      className={`font-semibold ${
                        me.quota.isExceeded ? "text-rose-400" : "text-emerald-400"
                      }`}
                    >
                      {me.quota.remaining} / {me.quota.limit} hak
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className={`h-full rounded-full transition-all ${
                        me.quota.isExceeded
                          ? "bg-rose-500"
                          : quotaPct > 75
                          ? "bg-amber-400"
                          : "bg-cyan-400"
                      }`}
                      style={{ width: `${quotaPct}%` }}
                    />
                  </div>
                  {me.quota.isExceeded && (
                    <p className="mt-2 text-[11px] leading-snug text-rose-300">
                      Bugünkü kullanım limitiniz doldu. Yarın yeni haklarınız
                      otomatik tanımlanacaktır.
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* Mobil Çekmece Menü */}
        {mobileOpen && (
          <div className="fixed inset-0 z-40 bg-slate-950/80 backdrop-blur-sm lg:hidden">
            <div className="h-full w-72 border-r border-slate-800 bg-slate-900 p-4">
              <div className="mb-4 flex items-center justify-between">
                <BrandLogo size="sm" />
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="space-y-1">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium ${
                        active
                          ? "bg-cyan-500/15 text-cyan-300"
                          : "text-slate-300 hover:bg-slate-800"
                      }`}
                    >
                      <Icon size={18} />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>
              {me && (
                <div className="mt-5 rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-xs">
                  <div className="font-semibold text-white">
                    {me.user.username} ({me.user.gradeLevelName || "Genel"})
                  </div>
                  <div className="mt-1 text-slate-400">
                    Kalan Günlük Hak: {me.quota.remaining} / {me.quota.limit}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Ana İçerik */}
        <main className="min-w-0 flex-1">{children}</main>
      </div>
    </div>
  );
}
