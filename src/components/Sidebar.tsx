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
    <div className="flex h-full flex-col bg-[#0B1426] text-slate-200 border-r border-slate-800/80 select-none">
      {/* Brand header */}
      <div className="flex items-center justify-between px-5 py-5 border-b border-slate-800/80">
        <button
          type="button"
          onClick={() => handleNavClick('library')}
          className="flex items-center gap-3 text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 rounded-md"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-600/20 text-blue-400 border border-blue-500/30">
            <BookOpen className="h-4.5 w-4.5" />
          </div>
          <div className="min-w-0">
            <div className="font-display text-sm font-semibold tracking-tight text-white whitespace-nowrap">
              {t.brandTitle}
            </div>
            <div className="text-xs text-slate-400 whitespace-nowrap">
              {t.brandSubtitle}
            </div>
          </div>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close menu"
          className="lg:hidden rounded-md p-2 text-slate-400 hover:bg-slate-800 hover:text-white transition-colors"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Primary navigation */}
      <nav aria-label="Primary Navigation" className="flex-1 px-3 py-5 space-y-1">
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
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-300 hover:bg-slate-800/70 hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Public Google Drive status footer */}
      <div className="p-4 border-t border-slate-800/80 space-y-3">
        <div className="space-y-1">
          <div className="text-xs font-medium text-slate-400">
            {t.driveSection}
          </div>
          <div
            className="text-sm font-medium text-slate-100 truncate"
            title={rootFolderName ?? 'Effortless English'}
          >
            {rootFolderName ?? 'Effortless English'}
          </div>
          <div className="text-xs text-slate-400 tabular-nums">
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
          className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-50 px-3 py-2 text-xs font-medium text-slate-100 transition-colors whitespace-nowrap"
        >
          <RefreshCw
            className={`h-3.5 w-3.5 shrink-0 ${isScanning ? 'animate-spin' : ''}`}
          />
          <span>{t.syncDrive}</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-64 shrink-0 h-screen sticky top-0">
        {sidebarContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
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
