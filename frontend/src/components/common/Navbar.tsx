import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Scale, Globe, Bell, User as UserIcon, LogOut, ChevronDown, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage, LanguageCode } from '../../context/LanguageContext';
import { UserRole } from '../../types';

export const Navbar: React.FC = () => {
  const { user, logout, switchRole } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);

  const roles: Array<{ id: UserRole; label: string; desc: string }> = [
    { id: 'judge', label: 'Judge', desc: 'Justice Rajesh Sharma - Commercial Division' },
    { id: 'plaintiff', label: 'Plaintiff', desc: 'Aravind Patel (TechCorp Innovations)' },
    { id: 'defendant', label: 'Defendant', desc: 'Meera Sen (Nexus Solutions Pvt Ltd)' },
    { id: 'plaintiff_lawyer', label: 'Plaintiff Lawyer', desc: 'Adv. Sanjay Verma (D/1482/2012)' },
    { id: 'defendant_lawyer', label: 'Defendant Lawyer', desc: 'Adv. Priya Gupta (D/2190/2015)' },
    { id: 'court_staff', label: 'Court Staff', desc: 'Virendra Shukla (Registry Scrutiny Wing)' },
    { id: 'admin', label: 'System Administrator', desc: 'Platform IT & Security Operations' },
  ];

  const languages: Array<{ code: LanguageCode; label: string }> = [
    { code: 'en', label: 'English' },
    { code: 'hi', label: 'हिंदी (Hindi)' },
    { code: 'gu', label: 'ગુજરાતી (Gujarati)' },
  ];

  const roleBadgeColors: Record<UserRole, string> = {
    judge: 'bg-purple-100 text-purple-800 border-purple-300',
    plaintiff: 'bg-blue-100 text-blue-800 border-blue-300',
    defendant: 'bg-amber-100 text-amber-800 border-amber-300',
    plaintiff_lawyer: 'bg-indigo-100 text-indigo-800 border-indigo-300',
    defendant_lawyer: 'bg-orange-100 text-orange-800 border-orange-300',
    court_staff: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    admin: 'bg-slate-800 text-white border-slate-700',
  };

  return (
    <header className="bg-slate-900 text-white border-b border-slate-800 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        
        {/* Brand */}
        <div className="flex items-center gap-3">
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-tr from-sky-600 to-teal-500 flex items-center justify-center shadow-md">
              <Scale className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="font-bold text-lg tracking-tight text-white group-hover:text-sky-300 transition">
                {t.appName}
              </span>
              <span className="hidden sm:block text-[11px] text-slate-400 font-medium">
                {t.tagline}
              </span>
            </div>
          </Link>

          <div className="hidden lg:flex items-center gap-1.5 ml-4 px-2.5 py-1 bg-slate-800/80 rounded-full border border-slate-700 text-[11px] text-teal-400 font-medium">
            <ShieldCheck className="w-3.5 h-3.5 text-teal-400" />
            <span>AI Assists &bull; Judges Decide</span>
          </div>
        </div>

        {/* Right Nav controls */}
        <div className="flex items-center gap-3">
          
          {/* Language selector */}
          <div className="relative">
            <button
              onClick={() => { setLangMenuOpen(!langMenuOpen); setRoleMenuOpen(false); }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-300 transition"
              title="Select Language"
            >
              <Globe className="w-3.5 h-3.5 text-sky-400" />
              <span className="uppercase">{language}</span>
              <ChevronDown className="w-3 h-3 text-slate-400" />
            </button>

            {langMenuOpen && (
              <div className="absolute right-0 mt-2 w-44 bg-white text-slate-800 rounded-lg shadow-xl border border-slate-200 py-1.5 z-50">
                <div className="px-3 py-1 text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                  Interface Language
                </div>
                {languages.map((l) => (
                  <button
                    key={l.code}
                    onClick={() => { setLanguage(l.code); setLangMenuOpen(false); }}
                    className={`w-full text-left px-3 py-1.5 text-xs flex items-center justify-between hover:bg-slate-100 ${
                      language === l.code ? 'font-semibold text-sky-600 bg-sky-50' : 'text-slate-700'
                    }`}
                  >
                    {l.label}
                    {language === l.code && <span className="text-sky-600 font-bold">&check;</span>}
                  </button>
                ))}
              </div>
            )}
          </div>

          {user && (
            <>
              {/* Role Switcher (Crucial for Demoing All 7 Personas) */}
              <div className="relative">
                <button
                  onClick={() => { setRoleMenuOpen(!roleMenuOpen); setLangMenuOpen(false); }}
                  className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-sky-950/80 hover:bg-sky-900 border border-sky-800/60 text-xs font-medium text-sky-200 transition"
                  title="Switch between the 7 roles for testing"
                >
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
                  <span className="capitalize">{user.role.replace('_', ' ')}</span>
                  <ChevronDown className="w-3 h-3 text-sky-300" />
                </button>

                {roleMenuOpen && (
                  <div className="absolute right-0 mt-2 w-72 bg-white text-slate-800 rounded-lg shadow-2xl border border-slate-200 py-2 z-50">
                    <div className="px-3.5 py-1 text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-100">
                      Switch Role Persona (Interactive Demo)
                    </div>
                    {roles.map((r) => (
                      <button
                        key={r.id}
                        onClick={() => { switchRole(r.id); setRoleMenuOpen(false); }}
                        className={`w-full text-left px-3.5 py-2 text-xs flex flex-col hover:bg-slate-50 transition ${
                          user.role === r.id ? 'bg-sky-50 border-l-4 border-sky-600' : ''
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-slate-900">{r.label}</span>
                          <span className={`text-[10px] px-1.5 py-0.5 rounded border capitalize ${roleBadgeColors[r.id]}`}>
                            {r.id.replace('_', ' ')}
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-500 truncate mt-0.5">{r.desc}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Notification icon link */}
              <Link
                to="/notifications"
                className="p-2 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition relative"
                title="Notifications & Dispatched Emails"
              >
                <Bell className="w-4 h-4 text-sky-400" />
                <span className="absolute top-1 right-1 w-2 h-2 bg-sky-400 rounded-full"></span>
              </Link>

              {/* User profile info & logout */}
              <div className="hidden md:flex items-center gap-2 pl-2 border-l border-slate-800">
                <div className="text-right">
                  <div className="text-xs font-semibold text-white truncate max-w-[140px]">{user.full_name}</div>
                  <div className="text-[10px] text-slate-400 truncate max-w-[140px]">{user.email}</div>
                </div>
                <button
                  onClick={logout}
                  className="p-1.5 rounded bg-slate-800 hover:bg-rose-900/60 text-slate-400 hover:text-rose-200 transition"
                  title="Sign Out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </>
          )}

          {!user && (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="px-3.5 py-1.5 rounded-md text-xs font-semibold text-slate-200 hover:text-white bg-slate-800 hover:bg-slate-700 transition"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="px-3.5 py-1.5 rounded-md text-xs font-semibold text-white bg-sky-600 hover:bg-sky-500 transition shadow-sm"
              >
                Register
              </Link>
            </div>
          )}

        </div>
      </div>
    </header>
  );
};
