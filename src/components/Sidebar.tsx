import {
  BookOpen,
  Compass,
  Library,
  RefreshCw,
  Settings,
  X,
} from 'lucide-react';
import type { AppRoute } from '../types/lesson';
import { UI_TEXT } from '../utils/i18n';

interface SidebarProps {
  activeRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  rootFolderName: string | null;
  lessonCount: number;
  isScanning: boolean;
  onRefreshDrive: () => void;
  language: 'en' | 'vi';
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  activeRoute,
  onNavigate,
  rootFolderName,
  lessonCount,
  isScanning,
  onRefreshDrive,
  language,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const t = UI_TEXT[language];

  const navItems: {
    id: AppRoute;
    label: string;
    icon: typeof Library;
  }[] = [
    { id: 'library', label: t.navLibrary, icon: Library },
    { id: 'guide', label: t.navGuide, icon: Compass },
    { id: 'settings', label: t.navSettings, icon: Settings },
  ];

  const handleNavClick = (id: AppRoute) => {
    onNavigate(id);
    onCloseMobile();
  };

  const sidebarContent = (
    <div className="relative flex h-full flex-col bg-gradient-to-b from-[#0A1024] via-[#0F1733] to-[#151D3F] text-slate-200 border-r border-white/10 select-none overflow-hidden">
      {/* Subtle decorative sidebar glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 h-56 w-56 rounded-full bg-indigo-500/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-12 -right-20 h-48 w-48 rounded-full bg-violet-500/15 blur-3xl"
      />

      {/* Brand header */}
      <div className="relative flex items-center justify-between px-5 pt-6 pb-5">
        <button
          type="button"
          onClick={() => handleNavClick('library')}
          className="flex items-center gap-3.5 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 rounded-2xl"
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 via-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-500/30">
            <BookOpen className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="font-display text-sm font-bold tracking-tight text-white whitespace-nowrap">
              {t.brandTitle}
            </div>
            <div className="text-xs text-indigo-200/70 whitespace-nowrap">
              {t.brandSubtitle}
            </div>
          </div>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close menu"
          className="lg:hidden rounded-full p-2 text-slate-400 hover:bg-white/10 hover:text-white transition-colors"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Primary navigation */}
      <nav aria-label="Primary Navigation" className="relative flex-1 px-4 py-3 space-y-1.5">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            activeRoute === item.id ||
            (activeRoute === 'lesson' && item.id === 'library');
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-full text-sm font-medium transition-all duration-200 whitespace-nowrap active:scale-[0.98] ${
                isActive
                  ? 'bg-gradient-to-r from-indigo-500 to-violet-600 text-white shadow-lg shadow-indigo-600/35'
                  : 'text-slate-300 hover:bg-white/[0.08] hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Bottom stack: Glassmorphism Google Drive Card */}
      <div className="relative p-4">
        {/* Public Google Drive Glassmorphism Card */}
        <div className="rounded-2xl bg-white/[0.07] backdrop-blur-md border border-white/12 p-4 space-y-3 shadow-lg shadow-black/20">
          <div className="space-y-1">
            <div className="text-[11px] font-medium text-indigo-200/75">
              {t.driveSection}
            </div>
            <div
              className="text-sm font-semibold text-white truncate"
              title={rootFolderName ?? 'Effortless English'}
            >
              {rootFolderName ?? 'Effortless English'}
            </div>
            <div className="text-xs text-slate-300/80 tabular-nums">
              {t.lessonsCount(lessonCount)}
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              onRefreshDrive();
              onCloseMobile();
            }}
            disabled={isScanning}
            className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-white/12 hover:bg-white/20 disabled:opacity-50 px-3.5 py-2 text-xs font-semibold text-white transition-all duration-200 active:scale-[0.98] whitespace-nowrap"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 shrink-0 ${isScanning ? 'animate-spin' : ''}`}
            />
            <span>{t.syncDrive}</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-72 shrink-0 h-screen sticky top-0">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] h-full">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
