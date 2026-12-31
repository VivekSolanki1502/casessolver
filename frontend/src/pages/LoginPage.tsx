import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AlertCircle, ArrowRight, Lock, Mail, Scale } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { UserRole } from '../types';

const demoRoles: Array<{ role: UserRole; label: string }> = [
  { role: 'judge', label: 'Judge' },
  { role: 'plaintiff', label: 'Plaintiff / claimant' },
  { role: 'defendant', label: 'Defendant / respondent' },
  { role: 'plaintiff_lawyer', label: 'Plaintiff counsel' },
  { role: 'defendant_lawyer', label: 'Defendant counsel' },
  { role: 'court_staff', label: 'Court staff' },
  { role: 'admin', label: 'Administrator' },
];

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { login, demoLogin } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [demoRole, setDemoRole] = useState<UserRole>('judge');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await login(email, password);
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed. Please verify your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleDemo = async () => {
    setLoading(true);
    setError(null);
    try {
      await demoLogin(demoRole);
      navigate('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Demo access is unavailable.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto grid min-h-[calc(100vh-9rem)] max-w-[1120px] items-center gap-10 px-5 py-12 sm:px-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16 lg:px-12">
      <section>
        <p className="nf-kicker">NyayaFlow · Secure workspace</p>
        <h1 className="mt-3 font-editorial text-4xl leading-tight tracking-[-0.025em] text-[#19343d] sm:text-5xl">A considered workspace for serious legal work.</h1>
        <p className="mt-4 max-w-lg text-sm leading-6 text-[#637178]">
          Sign in to access case records, legal research, evidence review, or the judicial workspace permitted for your account.
        </p>
        <div className="mt-8 border-l-2 border-[#28766d] bg-[#e9eeea] px-5 py-4">
          <div className="flex items-center gap-2 text-sm font-bold text-[#19343d]"><Scale className="h-4 w-4 text-[#28766d]" /> AI assists; judges decide.</div>
          <p className="mt-1 text-xs leading-5 text-[#637178]">AI-generated analysis is advisory. It does not create or replace an authorized judge’s independent decision.</p>
        </div>
        <Link to="/legal-library" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-[#1d5c55] hover:underline">
          Browse the local legal reference index <ArrowRight className="h-4 w-4" />
        </Link>
      </section>

      <section className="rounded-md border border-[#dedfd9] bg-[#fffefa] p-5 sm:p-8">
        <div className="mb-6">
          <p className="nf-kicker">Account access</p>
          <h2 className="mt-2 font-editorial text-2xl text-[#19343d]">Sign in to NyayaFlow</h2>
          <p className="mt-1 text-sm text-[#637178]">Use the email and password associated with your account.</p>
        </div>
        {error && (
          <div role="alert" className="mb-4 flex items-start gap-2 rounded-md border border-[#e7c8c5] bg-[#fcf3f2] p-3 text-sm text-[#8e423e]">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /><span>{error}</span>
          </div>
        )}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="mb-1.5 block text-sm font-semibold text-[#354c54]">Email address</label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#879198]" />
              <input id="login-email" type="email" autoComplete="username" required value={email} onChange={(event) => setEmail(event.target.value)} className="min-h-11 w-full rounded-md border border-[#cfd5d0] bg-white py-2 pl-10 pr-3 text-sm" />
            </div>
          </div>
          <div>
            <label htmlFor="login-password" className="mb-1.5 block text-sm font-semibold text-[#354c54]">Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#879198]" />
              <input id="login-password" type="password" autoComplete="current-password" required value={password} onChange={(event) => setPassword(event.target.value)} className="min-h-11 w-full rounded-md border border-[#cfd5d0] bg-white py-2 pl-10 pr-3 text-sm" />
            </div>
          </div>
          <button type="submit" disabled={loading} className="nf-button-primary w-full disabled:cursor-wait disabled:opacity-60">
            {loading ? <LoadingSpinner size="sm" message="Signing in…" /> : <>Sign in <ArrowRight className="h-4 w-4" /></>}
          </button>
        </form>

        <div className="my-6 border-t border-[#e5e6e0]" />

        <div>
          <label htmlFor="demo-role" className="mb-1.5 block text-sm font-semibold text-[#354c54]">Explore a demo workspace</label>
          <p className="mb-3 text-xs leading-5 text-[#718087]">Demo access uses fictional records and is available only when the demo service is enabled.</p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <select id="demo-role" value={demoRole} onChange={(event) => setDemoRole(event.target.value as UserRole)} className="min-h-10 min-w-0 flex-1 rounded-md border border-[#cfd5d0] bg-white px-3 text-sm">
              {demoRoles.map((item) => <option key={item.role} value={item.role}>{item.label}</option>)}
            </select>
            <button type="button" onClick={() => { void handleDemo(); }} disabled={loading} className="nf-button-secondary disabled:cursor-wait disabled:opacity-60">
              {loading ? 'Opening…' : 'Open demo'}
            </button>
          </div>
        </div>

        <p className="mt-6 border-t border-[#e5e6e0] pt-4 text-sm text-[#637178]">
          Need an account? <Link to="/register" className="font-semibold text-[#1d5c55] hover:underline">Register as a litigant or counsel</Link>
        </p>
      </section>
    </div>
  );
};
