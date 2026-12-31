import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Scale, Lock, Mail, AlertCircle, ArrowRight, UserCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { UserRole } from '../types';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { login, demoLogin } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Authentication failed. Please verify credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemo = async (role: UserRole) => {
    setLoading(true);
    setError(null);
    try {
      await demoLogin(role);
      navigate('/dashboard');
    } catch (err: any) {
      setError(err.message || 'Demo authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-8rem)] flex items-center justify-center p-4 sm:p-6 lg:p-8 bg-slate-50">
      <div className="max-w-md w-full space-y-6">
        
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="w-12 h-12 bg-slate-900 rounded-xl flex items-center justify-center mx-auto shadow-md">
            <Scale className="w-6 h-6 text-sky-400" />
          </div>
          <h1 className="text-2xl font-black text-slate-900">Sign in to NyayaFlow</h1>
          <p className="text-xs text-slate-500">
            Secure, authenticated judicial decision support portal
          </p>
        </div>

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-800 p-3.5 rounded-lg flex items-center gap-2 text-xs">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Traditional Form */}
        <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="email"
                required
                placeholder="name@court.gov.in or party@domain.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full pl-9 pr-3.5 py-2.5 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="password"
                required
                placeholder="••••••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-9 pr-3.5 py-2.5 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs transition shadow-sm disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                <span>Authenticating...</span>
              </>
            ) : (
              <>Sign In</>
            )}
          </button>
        </form>

        {/* 1-Click Persona Demo Sign In */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 space-y-3">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
            <UserCheck className="w-4 h-4 text-teal-600" />
            <span className="font-bold text-xs text-slate-800 uppercase tracking-wider">
              1-Click Demo Evaluation Personas
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 text-xs">
            <button
              onClick={() => handleQuickDemo('judge')}
              className="p-2.5 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-900 border border-purple-200 font-semibold text-left transition flex flex-col"
            >
              <span className="text-[10px] uppercase text-purple-600 font-bold">Bench Presiding</span>
              <span>Justice Sharma</span>
            </button>

            <button
              onClick={() => handleQuickDemo('court_staff')}
              className="p-2.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-900 border border-emerald-200 font-semibold text-left transition flex flex-col"
            >
              <span className="text-[10px] uppercase text-emerald-600 font-bold">Court Registry</span>
              <span>Registrar Shukla</span>
            </button>

            <button
              onClick={() => handleQuickDemo('plaintiff')}
              className="p-2.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-900 border border-sky-200 font-semibold text-left transition flex flex-col"
            >
              <span className="text-[10px] uppercase text-sky-600 font-bold">Claimant</span>
              <span>Aravind Patel</span>
            </button>

            <button
              onClick={() => handleQuickDemo('defendant')}
              className="p-2.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 font-semibold text-left transition flex flex-col"
            >
              <span className="text-[10px] uppercase text-amber-600 font-bold">Respondent</span>
              <span>Meera Sen</span>
            </button>

            <button
              onClick={() => handleQuickDemo('plaintiff_lawyer')}
              className="p-2.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-900 border border-indigo-200 font-semibold text-left transition flex flex-col"
            >
              <span className="text-[10px] uppercase text-indigo-600 font-bold">Counsel (Pl.)</span>
              <span>Adv. Verma</span>
            </button>

            <button
              onClick={() => handleQuickDemo('admin')}
              className="p-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-900 border border-slate-300 font-semibold text-left transition flex flex-col"
            >
              <span className="text-[10px] uppercase text-slate-600 font-bold">Admin</span>
              <span>System Admin</span>
            </button>
          </div>
        </div>

        <div className="text-center text-xs text-slate-500">
          Need a litigant or advocate account?{' '}
          <Link to="/register" className="text-sky-600 font-semibold hover:underline">
            Register here
          </Link>
        </div>

      </div>
    </div>
  );
};
