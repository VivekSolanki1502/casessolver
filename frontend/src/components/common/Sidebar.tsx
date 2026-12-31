import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  FolderOpen,
  PlusCircle,
  FileCheck2,
  Share2,
  BookOpen,
  GitBranch,
  Gavel,
  Bell,
  ShieldAlert,
  MoreHorizontal,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';

type NavSection = 'Workspace' | 'Casework' | 'Research' | 'Records';

export const Sidebar: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);

  if (!user) return null;

  const navItems = [
    {
      to: '/dashboard',
      label: t.dashboard,
      icon: LayoutDashboard,
      section: 'Workspace' as NavSection,
      roles: ['judge', 'plaintiff', 'defendant', 'plaintiff_lawyer', 'defendant_lawyer', 'court_staff', 'admin'],
    },
    {
      to: '/create-case',
      label: t.createCase,
      icon: PlusCircle,
      section: 'Casework' as NavSection,
      roles: ['plaintiff', 'plaintiff_lawyer', 'court_staff', 'admin'],
    },
    {
      to: '/evidence',
      label: t.evidence,
      icon: FolderOpen,
      section: 'Casework' as NavSection,
      roles: ['judge', 'plaintiff', 'defendant', 'plaintiff_lawyer', 'defendant_lawyer', 'court_staff', 'admin'],
    },
    {
      to: '/readiness',
      label: t.readiness,
      icon: FileCheck2,
      section: 'Casework' as NavSection,
      roles: ['judge', 'court_staff', 'plaintiff_lawyer', 'defendant_lawyer', 'admin'],
    },
    {
      to: '/evidence-graph',
      label: 'Evidence graph',
      icon: Share2,
      section: 'Casework' as NavSection,
      roles: ['judge', 'court_staff', 'plaintiff_lawyer', 'defendant_lawyer', 'admin'],
    },
    {
      to: '/judicial-brief',
      label: t.judicialBrief,
      icon: Gavel,
      section: 'Workspace' as NavSection,
      roles: ['judge', 'court_staff', 'admin'],
    },
    {
      to: '/legal-research',
      label: t.legalResearch,
      icon: BookOpen,
      section: 'Research' as NavSection,
      roles: ['judge', 'plaintiff_lawyer', 'defendant_lawyer', 'court_staff', 'admin', 'plaintiff', 'defendant'],
    },
    {
      to: '/related-cases',
      label: 'Related cases',
      icon: GitBranch,
      section: 'Research' as NavSection,
      roles: ['judge', 'court_staff', 'plaintiff_lawyer', 'defendant_lawyer', 'admin'],
    },
    {
      to: '/notifications',
      label: t.notifications,
      icon: Bell,
      section: 'Records' as NavSection,
      roles: ['judge', 'plaintiff', 'defendant', 'plaintiff_lawyer', 'defendant_lawyer', 'court_staff', 'admin'],
    },
    {
      to: '/audit-logs',
      label: t.auditLogs,
      icon: ShieldAlert,
      section: 'Records' as NavSection,
      roles: ['admin', 'court_staff', 'judge'],
    },
  ];

  const filteredItems = navItems.filter((item) => item.roles.includes(user.role));
  const sections: NavSection[] = ['Workspace', 'Casework', 'Research', 'Records'];
  const secondMobilePath = user.role === 'judge'
    ? '/judicial-brief'
    : filteredItems.some((item) => item.to === '/create-case')
      ? '/create-case'
      : '/evidence';
  const mobilePrimaryPaths = ['/dashboard', secondMobilePath, '/evidence', '/legal-research'];
  const mobilePrimaryItems = filteredItems.filter((item) => mobilePrimaryPaths.includes(item.to));
  const mobileSecondaryItems = filteredItems.filter((item) => !mobilePrimaryPaths.includes(item.to));
  const mobileLabels: Record<string, string> = {
    '/create-case': t.mobileCreateCase,
    '/evidence': t.mobileEvidence,
    '/judicial-brief': t.mobileBrief,
    '/legal-research': t.mobileResearch,
  };

  return (
    <>
      <aside className="hidden w-[232px] shrink-0 flex-col self-start border-r border-[#dedfd9] bg-[#fafaf6] md:sticky md:top-16 md:flex md:min-h-[calc(100vh-4rem)]">
        <div className="border-b border-[#e7e7e1] px-5 py-5">
          <p className="nf-kicker">Workspace</p>
          <p className="mt-1.5 truncate text-sm font-bold capitalize text-[#19343d]">{user.role.replace('_', ' ')}</p>
          <p className="mt-0.5 truncate text-xs text-[#718087]">
            {user.court_division || user.bar_registration_number || user.full_name}
          </p>
        </div>

        <nav aria-label="Main navigation" className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
          {sections.map((section) => {
            const items = filteredItems.filter((item) => item.section === section);
            if (items.length === 0) return null;
            return (
              <div key={section}>
                <h2 className="mb-1.5 px-2 text-[10px] font-bold uppercase tracking-[0.12em] text-[#879198]">{section}</h2>
                <div className="space-y-0.5">
                  {items.map((item) => {
                    const Icon = item.icon;
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        className={({ isActive }) =>
                          `relative flex items-center gap-3 rounded-md px-2.5 py-2.5 text-[13px] font-semibold transition-colors ${
                            isActive
                              ? 'bg-[#e8efeb] text-[#1d5c55] before:absolute before:inset-y-2 before:left-0 before:w-[2px] before:rounded-full before:bg-[#28766d]'
                              : 'text-[#52656c] hover:bg-[#f0f1ec] hover:text-[#19343d]'
                          }`
                        }
                      >
                        <Icon className="h-[17px] w-[17px] shrink-0" strokeWidth={1.8} />
                        <span className="truncate">{item.label}</span>
                      </NavLink>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        <div className="border-t border-[#e7e7e1] px-5 py-4">
          <p className="text-xs font-semibold leading-relaxed text-[#637178]">AI analysis is advisory. Judicial decisions remain with the authorized judge.</p>
        </div>
      </aside>

      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[#dedfd9] bg-[#fffefa] md:hidden"
      >
        {mobileMoreOpen && (
          <div id="mobile-more-menu" className="absolute inset-x-3 bottom-full mb-2 max-h-[55vh] overflow-y-auto rounded-md border border-[#dedfd9] bg-[#fffefa] p-2 shadow-lg">
            <p className="px-2 py-2 text-[10px] font-bold uppercase tracking-[0.12em] text-[#879198]">More workspace links</p>
            <div className="grid grid-cols-2 gap-1">
              {mobileSecondaryItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileMoreOpen(false)}
                    className={({ isActive }) =>
                      `flex min-h-11 items-center gap-2 rounded-md px-2 py-2 text-xs font-semibold ${
                        isActive ? 'bg-[#e8efeb] text-[#1d5c55]' : 'text-[#52656c] hover:bg-[#f1f2ed]'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" strokeWidth={1.8} />
                    <span className="truncate">{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
          </div>
        )}
        <div className="flex w-full justify-around gap-1 px-2 py-1.5">
          {mobilePrimaryItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileMoreOpen(false)}
                aria-label={item.label}
                className={({ isActive }) =>
                  `flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-md px-1 py-1.5 text-center text-[10px] font-semibold transition-colors ${
                    isActive ? 'bg-[#e8efeb] text-[#1d5c55]' : 'text-[#637178]'
                  }`
                }
              >
                <Icon className="h-[17px] w-[17px]" strokeWidth={1.8} />
                  <span className="max-w-[76px] truncate">{mobileLabels[item.to] ?? item.label}</span>
              </NavLink>
            );
          })}
          {mobileSecondaryItems.length > 0 && (
            <button
              type="button"
              aria-expanded={mobileMoreOpen}
              aria-controls="mobile-more-menu"
              onClick={() => setMobileMoreOpen((open) => !open)}
              className={`flex min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-md px-1 py-1.5 text-[10px] font-semibold ${
                mobileMoreOpen ? 'bg-[#e8efeb] text-[#1d5c55]' : 'text-[#637178]'
              }`}
            >
              <MoreHorizontal className="h-[17px] w-[17px]" strokeWidth={1.8} />
              <span>More</span>
            </button>
          )}
        </div>
      </nav>
    </>
  );
};
