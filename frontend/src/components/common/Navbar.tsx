import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, ChevronDown, Globe, LogOut, Scale } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage, LanguageCode } from '../../context/LanguageContext';
import { UserRole } from '../../types';

const roles: Array<{ id: UserRole; label: string }> = [
  { id: 'judge', label: 'Judge' },
  { id: 'plaintiff', label: 'Plaintiff' },
  { id: 'defendant', label: 'Defendant' },
  { id: 'plaintiff_lawyer', label: 'Plaintiff counsel' },
  { id: 'defendant_lawyer', label: 'Defendant counsel' },
  { id: 'court_staff', label: 'Court staff' },
  { id: 'admin', label: 'Administrator' },
];

const languages: Array<{ code: LanguageCode; label: string }> = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिंदी (Hindi)' },
  { code: 'gu', label: 'ગુજરાતી (Gujarati)' },
];

export const Navbar: React.FC = () => {
  const { user, logout, switchRole } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [roleError, setRoleError] = useState<string | null>(null);
  const [switchingRole, setSwitchingRole] = useState(false);

  const handleRoleSwitch = async (role: UserRole) => {
    setSwitchingRole(true);
    setRoleError(null);
    try {
      await switchRole(role);
      setRoleMenuOpen(false);
    } catch (error) {
      setRoleError(error instanceof Error ? error.message : 'Unable to switch demo role.');
    } finally {
      setSwitchingRole(false);
    }
  };

  return (
    <header className="nf-topbar sticky top-0 z-50 border-b border-slate-200 bg-[#fffefa]">
      <div className="nf-topbar-inner mx-auto flex h-16 max-w-[1600px] items-center justify-between gap-2 px-3 sm:gap-3 sm:px-6">
        <Link to="/" className="flex min-w-0 items-center gap-3 no-underline">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#e7efeb] text-[#1d5c55]">
            <Scale className="h-[18px] w-[18px]" strokeWidth={1.8} />
          </span>
          <span className="min-w-0">
            <span className="block whitespace-nowrap text-sm font-bold tracking-[-0.03em] text-[#19343d] sm:text-[16px]">{t.appName}</span>
            <span className="hidden text-[10px] font-semibold uppercase tracking-[0.1em] text-[#718087] sm:block">
              Legal intelligence · Judicial decision support
            </span>
          </span>
        </Link>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {!user && (
            <>
              <Link to="/legal-library" className="hidden rounded-md px-3 py-2 text-sm font-semibold text-[#4d626a] transition hover:bg-[#f3f3ee] hover:text-[#19343d] sm:inline-flex">
                Legal resources
              </Link>
              <Link to="/login" className="rounded-md px-3 py-2 text-sm font-semibold text-[#4d626a] transition hover:bg-[#f3f3ee] hover:text-[#19343d]">
                Sign in
              </Link>
              <Link to="/register" className="nf-button-primary min-h-9 px-3 py-2 text-sm">
                <span className="sm:hidden">Register</span>
                <span className="hidden sm:inline">Create account</span>
              </Link>
            </>
          )}

          <div className="relative">
            <button
              type="button"
              aria-label="Choose interface language"
              aria-expanded={langMenuOpen}
              onClick={() => { setLangMenuOpen(!langMenuOpen); setRoleMenuOpen(false); }}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#dedfd9] bg-white px-2.5 text-xs font-semibold text-[#435960] transition hover:bg-[#f8f8f4]"
            >
              <Globe className="h-4 w-4 text-[#28766d]" />
              <span className="hidden uppercase sm:inline">{language}</span>
              <ChevronDown className="hidden h-3 w-3 sm:block" />
            </button>
            {langMenuOpen && (
              <div className="absolute right-0 z-50 mt-2 w-48 rounded-md border border-[#dedfd9] bg-white py-1 shadow-lg">
                <p className="px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-[#718087]">Interface language</p>
                {languages.map((item) => (
                  <button
                    type="button"
                    key={item.code}
                    onClick={() => { setLanguage(item.code); setLangMenuOpen(false); }}
                    className="flex w-full items-center justify-between px-3 py-2 text-left text-sm text-[#354c54] transition hover:bg-[#f5f5f0]"
                  >
                    {item.label}
                    {language === item.code && <span className="font-bold text-[#28766d]">✓</span>}
                  </button>
                ))}
              </div>
            )}
          </div>

          {user && (
            <>
              <div className="relative">
                <button
                  type="button"
                  aria-expanded={roleMenuOpen}
                  onClick={() => { setRoleMenuOpen(!roleMenuOpen); setLangMenuOpen(false); setRoleError(null); }}
                  className="nf-role-switch inline-flex h-9 items-center gap-2 rounded-md border border-[#dedfd9] bg-white px-2.5 text-xs font-semibold capitalize text-[#354c54] transition hover:bg-[#f8f8f4]"
                >
                  <span className="hidden text-[#718087] sm:inline">Workspace</span>
                  <span className="nf-role-label">{user.role.replace('_', ' ')}</span>
                  <ChevronDown className="h-3 w-3 text-[#718087]" />
                </button>
                {roleMenuOpen && (
                  <div className="absolute right-0 z-50 mt-2 w-56 overflow-hidden rounded-md border border-[#dedfd9] bg-white py-1 shadow-lg">
                    <p className="border-b border-[#e9e9e3] px-3 py-2 text-[10px] font-bold uppercase tracking-wider text-[#718087]">
                      Demo role
                    </p>
                    {roles.map((role) => (
                      <button
                        type="button"
                        key={role.id}
                        disabled={switchingRole}
                        onClick={() => { void handleRoleSwitch(role.id); }}
                        className={`w-full px-3 py-2 text-left text-sm transition hover:bg-[#f5f5f0] disabled:opacity-50 ${
                          user.role === role.id ? 'font-bold text-[#1d5c55]' : 'text-[#435960]'
                        }`}
                      >
                        {role.label}
                      </button>
                    ))}
                    {roleError && <p role="alert" className="border-t border-[#e9e9e3] px-3 py-2 text-xs text-rose-700">{roleError}</p>}
                  </div>
                )}
              </div>

              <Link
                to="/notifications"
                aria-label="Notifications"
                className="nf-mobile-notifications inline-flex h-9 w-9 items-center justify-center rounded-md border border-[#dedfd9] bg-white text-[#52656c] transition hover:bg-[#f8f8f4] hover:text-[#19343d]"
              >
                <Bell className="h-4 w-4" />
              </Link>

              <div className="hidden min-w-0 items-center gap-2 border-l border-[#dedfd9] pl-3 md:flex">
                <span className="max-w-36 truncate text-xs font-semibold text-[#354c54]" title={user.full_name}>{user.full_name}</span>
                <button
                  type="button"
                  onClick={logout}
                  aria-label="Sign out"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#637178] transition hover:bg-[#f3f3ee] hover:text-[#19343d]"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
              <button
                type="button"
                onClick={logout}
                aria-label="Sign out"
                className="inline-flex h-9 w-9 items-center justify-center rounded-md text-[#637178] transition hover:bg-[#f3f3ee] hover:text-[#19343d] md:hidden"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
};
