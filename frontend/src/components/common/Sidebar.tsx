import React from 'react';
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
  Users,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';

export const Sidebar: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLanguage();

  if (!user) return null;

  const navItems = [
    {
      to: '/dashboard',
      label: t.dashboard,
      icon: LayoutDashboard,
      roles: ['judge', 'plaintiff', 'defendant', 'plaintiff_lawyer', 'defendant_lawyer', 'court_staff', 'admin'],
    },
    {
      to: '/create-case',
      label: t.createCase,
      icon: PlusCircle,
      roles: ['plaintiff', 'plaintiff_lawyer', 'court_staff', 'admin'],
    },
    {
      to: '/evidence',
      label: t.evidence,
      icon: FolderOpen,
      roles: ['judge', 'plaintiff', 'defendant', 'plaintiff_lawyer', 'defendant_lawyer', 'court_staff', 'admin'],
    },
    {
      to: '/readiness',
      label: t.readiness,
      icon: FileCheck2,
      roles: ['judge', 'court_staff', 'plaintiff_lawyer', 'defendant_lawyer', 'admin'],
    },
    {
      to: '/evidence-graph',
      label: 'Evidence Graph',
      icon: Share2,
      roles: ['judge', 'court_staff', 'plaintiff_lawyer', 'defendant_lawyer', 'admin'],
    },
    {
      to: '/judicial-brief',
      label: t.judicialBrief,
      icon: Gavel,
      roles: ['judge', 'court_staff', 'admin'],
    },
    {
      to: '/legal-research',
      label: t.legalResearch,
      icon: BookOpen,
      roles: ['judge', 'plaintiff_lawyer', 'defendant_lawyer', 'court_staff', 'admin', 'plaintiff', 'defendant'],
    },
    {
      to: '/related-cases',
      label: t.relatedCases,
      icon: GitBranch,
      roles: ['judge', 'court_staff', 'plaintiff_lawyer', 'defendant_lawyer', 'admin'],
    },
    {
      to: '/notifications',
      label: t.notifications,
      icon: Bell,
      roles: ['judge', 'plaintiff', 'defendant', 'plaintiff_lawyer', 'defendant_lawyer', 'court_staff', 'admin'],
    },
    {
      to: '/audit-logs',
      label: t.auditLogs,
      icon: ShieldAlert,
      roles: ['admin', 'court_staff', 'judge'],
    },
  ];

  const filteredNavItems = navItems.filter((item) => item.roles.includes(user.role));

  return (
    <aside className="w-64 bg-slate-900 border-r border-slate-800 flex flex-col shrink-0 min-h-[calc(100vh-4rem)]">
      
      {/* Role Context Header */}
      <div className="p-4 border-b border-slate-800">
        <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
          {t.activeRole}
        </div>
        <div className="flex items-center gap-2 mt-1">
          <div className="w-2.5 h-2.5 rounded-full bg-teal-400"></div>
          <div className="text-sm font-bold text-white capitalize truncate">
            {user.role.replace('_', ' ')}
          </div>
        </div>
        <div className="text-[11px] text-slate-400 truncate mt-0.5">
          {user.court_division || user.bar_registration_number || user.full_name}
        </div>
      </div>

      {/* Navigation Links */}
      <nav className="p-3 space-y-1 flex-1">
        {filteredNavItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-xs font-semibold transition ${
                  isActive
                    ? 'bg-sky-600 text-white shadow-sm'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      {/* Principle Footer */}
      <div className="p-4 border-t border-slate-800 bg-slate-950/40">
        <div className="text-[10px] text-slate-400 font-medium leading-relaxed">
          &ldquo;{t.aiAssistsJudgesDecide}&rdquo;
        </div>
      </div>
    </aside>
  );
};
