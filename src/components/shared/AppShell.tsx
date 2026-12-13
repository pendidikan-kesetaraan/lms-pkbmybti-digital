import React, { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  GraduationCap,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import type { PageBgSetting } from '../../types/lms';
import { useLms } from '../../context/LmsContext';
import { PageBackgroundLayer, ResolvedImage } from './StopMotionUI';

export interface NavItem {
  id: string;
  label: string;
  shortLabel?: string;
  icon: React.ReactNode;
  badge?: string | number;
}

interface AppShellProps {
  roleBadge: string;
  userTitle: string;
  userSubtitle: string;
  navItems: NavItem[];
  activeNavId: string;
  onSelectNav: (id: string) => void;
  pageBg?: PageBgSetting;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({
  roleBadge,
  userTitle,
  userSubtitle,
  navItems,
  activeNavId,
  onSelectNav,
  pageBg,
  children,
}) => {
  const { db, logout } = useLms();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const activeNav = navItems.find((n) => n.id === activeNavId) || navItems[0];
  const mobileBottomItems = navItems.slice(0, 4);
  const hasMoreForDrawer = navItems.length > 4;

  return (
    <div className="relative min-h-screen w-full" style={{ backgroundColor: 'var(--lms-bg)' }}>
      <PageBackgroundLayer setting={pageBg} />

      <div className="relative z-10 flex min-h-screen">
        {/* Desktop & Tablet Collapsible Sidebar */}
        <aside
          className={`no-print hidden lg:flex lg:flex-col lg:sticky lg:top-0 lg:h-screen border-r border-slate-200/80 bg-white/88 backdrop-blur-xl shadow-lg transition-all duration-200 ${
            sidebarCollapsed ? 'w-20' : 'w-72'
          }`}
        >
          {/* Brand Header */}
          <div className="flex items-center justify-between gap-2 border-b border-slate-200/70 px-4 py-4">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <ResolvedImage
                  fileRef={db.cmsConfig.logo}
                  alt={db.cmsConfig.title}
                  className="h-full w-full object-contain p-0.5"
                  fallback={<GraduationCap className="h-6 w-6 text-indigo-800" />}
                />
              </div>
              {!sidebarCollapsed && (
                <div className="min-w-0">
                  <h1 className="truncate text-sm font-extrabold tracking-tight text-slate-900">
                    {db.cmsConfig.title}
                  </h1>
                  <span className="inline-block rounded-md bg-indigo-50 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-indigo-700">
                    {roleBadge}
                  </span>
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => setSidebarCollapsed((c) => !c)}
              className="emboss-btn-soft rounded-xl p-1.5 text-slate-500"
              title={sidebarCollapsed ? 'Perluas sidebar' : 'Ciutkan sidebar'}
            >
              {sidebarCollapsed ? (
                <ChevronRight className="h-4 w-4" />
              ) : (
                <ChevronLeft className="h-4 w-4" />
              )}
            </button>
          </div>

          {/* Nav Links */}
          <nav className="flex-1 space-y-1.5 overflow-y-auto px-3 py-4" aria-label="Navigasi Utama">
            {navItems.map((item) => {
              const isActive = item.id === activeNavId;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectNav(item.id)}
                  title={sidebarCollapsed ? item.label : undefined}
                  className={`flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left text-sm font-bold transition-all ${
                    isActive
                      ? 'emboss-btn-primary text-white'
                      : 'text-slate-600 hover:bg-slate-100/90 hover:text-slate-900'
                  } ${sidebarCollapsed ? 'justify-center px-2' : ''}`}
                >
                  <span className="shrink-0">{item.icon}</span>
                  {!sidebarCollapsed && (
                    <>
                      <span className="flex-1 truncate">{item.label}</span>
                      {item.badge !== undefined && item.badge !== 0 && (
                        <span
                          className={`rounded-lg px-2 py-0.5 text-[11px] font-extrabold ${
                            isActive
                              ? 'bg-white/20 text-white'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Footer Profile & Logout */}
          <div className="border-t border-slate-200/70 p-3">
            {!sidebarCollapsed && (
              <div className="mb-2.5 rounded-2xl bg-slate-50/90 px-3 py-2.5 border border-slate-200/60">
                <p className="truncate text-xs font-extrabold text-slate-900">{userTitle}</p>
                <p className="truncate text-[11px] text-slate-500">{userSubtitle}</p>
              </div>
            )}
            <button
              type="button"
              onClick={logout}
              className={`emboss-btn-soft flex w-full items-center justify-center gap-2 rounded-2xl px-3 py-2.5 text-xs font-bold text-rose-700 hover:text-rose-800`}
            >
              <LogOut className="h-4 w-4" />
              {!sidebarCollapsed && <span>Keluar Sesi</span>}
            </button>
          </div>
        </aside>

        {/* Main Column */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Top Bar */}
          <header className="no-print sticky top-0 z-30 border-b border-slate-200/75 bg-white/85 px-4 py-3 backdrop-blur-xl sm:px-6">
            <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  className="emboss-btn-soft rounded-xl p-2 text-slate-700 lg:hidden"
                  aria-label="Buka menu navigasi"
                >
                  <Menu className="h-5 w-5" />
                </button>

                <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white lg:hidden">
                  <ResolvedImage
                    fileRef={db.cmsConfig.logo}
                    alt={db.cmsConfig.title}
                    className="h-full w-full object-contain p-0.5"
                    fallback={<GraduationCap className="h-5 w-5 text-indigo-800" />}
                  />
                </div>

                <div className="min-w-0">
                  <p className="truncate text-sm font-extrabold text-slate-900 sm:text-base">
                    {activeNav?.label || db.cmsConfig.title}
                  </p>
                  <p className="hidden truncate text-xs text-slate-500 sm:block">
                    {db.cmsConfig.subtitle}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <div className="hidden text-right md:block">
                  <p className="text-xs font-extrabold text-slate-800">{userTitle}</p>
                  <p className="text-[11px] text-slate-500">{userSubtitle}</p>
                </div>
                <button
                  type="button"
                  onClick={logout}
                  className="emboss-btn-soft inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold text-rose-700 lg:hidden"
                >
                  <LogOut className="h-4 w-4" />
                  <span className="hidden sm:inline">Keluar</span>
                </button>
              </div>
            </div>
          </header>

          {/* Main Content Canvas */}
          <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-5 pb-24 sm:px-6 lg:pb-10">
            {children}
          </main>

          {/* Footer */}
          <footer className="no-print border-t border-slate-200/70 bg-white/75 px-4 py-4 pb-24 text-center text-xs text-slate-500 backdrop-blur-sm lg:pb-4">
            {db.cmsConfig.footerText}
          </footer>
        </div>
      </div>

      {/* Mobile & Tablet Slide-Over Drawer */}
      {mobileMenuOpen && (
        <div
          className="no-print fixed inset-0 z-50 flex bg-slate-950/55 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="flex h-full w-72 max-w-[85vw] flex-col bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 px-4 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white">
                  <ResolvedImage
                    fileRef={db.cmsConfig.logo}
                    alt={db.cmsConfig.title}
                    className="h-full w-full object-contain p-0.5"
                    fallback={<GraduationCap className="h-5 w-5 text-indigo-800" />}
                  />
                </div>
                <div>
                  <p className="text-sm font-extrabold text-slate-900">{db.cmsConfig.title}</p>
                  <span className="text-[10px] font-bold uppercase text-indigo-700">
                    {roleBadge}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="flex-1 space-y-1.5 overflow-y-auto p-3">
              {navItems.map((item) => {
                const isActive = item.id === activeNavId;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectNav(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left text-sm font-bold ${
                      isActive
                        ? 'emboss-btn-primary text-white'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {item.icon}
                    <span className="flex-1 truncate">{item.label}</span>
                    {item.badge !== undefined && item.badge !== 0 && (
                      <span
                        className={`rounded-lg px-2 py-0.5 text-[11px] font-extrabold ${
                          isActive ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            <div className="border-t border-slate-100 p-3">
              <div className="mb-2.5 rounded-xl bg-slate-50 px-3 py-2">
                <p className="truncate text-xs font-extrabold text-slate-900">{userTitle}</p>
                <p className="truncate text-[11px] text-slate-500">{userSubtitle}</p>
              </div>
              <button
                type="button"
                onClick={logout}
                className="emboss-btn-soft flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold text-rose-700"
              >
                <LogOut className="h-4 w-4" /> Keluar Sesi
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Ergonomic Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Navigasi Bawah Mobile"
        className="no-print fixed right-0 bottom-0 left-0 z-40 border-t border-slate-200/80 bg-white/95 px-2 py-1.5 shadow-[0_-8px_24px_-8px_rgba(15,23,42,0.12)] backdrop-blur-xl lg:hidden"
      >
        <div className="mx-auto flex max-w-md items-center justify-around gap-1">
          {mobileBottomItems.map((item) => {
            const isActive = item.id === activeNavId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectNav(item.id)}
                className={`flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl px-1.5 py-1.5 text-[10px] font-bold transition-all ${
                  isActive ? 'text-indigo-800 bg-indigo-50/90' : 'text-slate-500'
                }`}
              >
                <span>{item.icon}</span>
                <span className="max-w-full truncate">{item.shortLabel || item.label}</span>
              </button>
            );
          })}
          {hasMoreForDrawer && (
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl px-1.5 py-1.5 text-[10px] font-bold text-slate-500"
            >
              <Menu className="h-5 w-5" />
              <span>Lainnya</span>
            </button>
          )}
        </div>
      </nav>
    </div>
  );
};
