import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowRight, Lock, Mail, User, Phone, Award, AlertCircle } from 'lucide-react';
import { authService } from '../services/authService';
import { LoadingSpinner } from '../components/common/LoadingSpinner';

export const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    full_name: '',
    role: 'plaintiff',
    phone: '',
    bar_registration_number: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await authService.register(formData);
      navigate('/login');
    } catch (err: any) {
      setError(err.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto grid min-h-[calc(100vh-9rem)] max-w-[1120px] items-start gap-10 px-5 py-12 sm:px-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-center lg:gap-16 lg:px-12">
      <section>
        <p className="nf-kicker">Create an account</p>
        <h1 className="mt-3 font-editorial text-4xl leading-tight tracking-[-0.025em] text-[#19343d] sm:text-5xl">A clear starting point for your casework.</h1>
        <p className="mt-4 max-w-md text-sm leading-6 text-[#637178]">
          Register as a litigant or legal counsel. Your workspace and case access are based on your selected role and authorized case assignments.
        </p>
        <div className="mt-8 border-l-2 border-[#28766d] bg-[#e9eeea] px-5 py-4">
          <h2 className="text-sm font-bold text-[#19343d]">Counsel registration</h2>
          <p className="mt-1 text-xs leading-5 text-[#637178]">Advocate accounts require a Bar Council enrollment number. Representation access remains subject to registry verification.</p>
        </div>
        <p className="mt-6 text-xs leading-5 text-[#718087]">NyayaFlow provides decision-support tools. It does not issue legally binding judgments or replace independent legal advice.</p>
      </section>

      <section className="rounded-md border border-[#dedfd9] bg-[#fffefa] p-5 sm:p-8">
        <div className="mb-6">
          <p className="nf-kicker">Account details</p>
          <h2 className="mt-2 font-editorial text-2xl text-[#19343d]">Create your profile</h2>
          <p className="mt-1 text-sm text-[#637178]">Fields marked required must be completed.</p>
        </div>

        {error && (
          <div role="alert" className="mb-4 flex items-center gap-2 rounded-md border border-[#e7c8c5] bg-[#fcf3f2] p-3.5 text-sm text-[#8e423e]">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="register-name" className="mb-1.5 block text-sm font-semibold text-[#354c54]">Full legal name</label>
            <div className="relative">
              <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#879198]" />
              <input
                id="register-name"
                type="text"
                required
                autoComplete="name"
                placeholder="Name as it should appear on your account"
                value={formData.full_name}
                onChange={(e) => setFormData({ ...formData, full_name: e.target.value })}
                className="min-h-11 w-full rounded-md border border-[#cfd5d0] bg-white py-2 pl-10 pr-3 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="register-email" className="mb-1.5 block text-sm font-semibold text-[#354c54]">Email address</label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#879198]" />
              <input
                id="register-email"
                type="email"
                autoComplete="email"
                required
                placeholder="name@example.com"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                className="min-h-11 w-full rounded-md border border-[#cfd5d0] bg-white py-2 pl-10 pr-3 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="register-phone" className="mb-1.5 block text-sm font-semibold text-[#354c54]">Phone number <span className="font-normal text-[#879198]">(optional)</span></label>
            <div className="relative">
              <Phone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#879198]" />
              <input
                id="register-phone"
                type="tel"
                autoComplete="tel"
                placeholder="+91 98100 00000"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="min-h-11 w-full rounded-md border border-[#cfd5d0] bg-white py-2 pl-10 pr-3 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="register-role" className="mb-1.5 block text-sm font-semibold text-[#354c54]">Account role</label>
            <select
              id="register-role"
              value={formData.role}
              onChange={(e) => setFormData({ ...formData, role: e.target.value })}
              className="min-h-11 w-full rounded-md border border-[#cfd5d0] bg-white px-3 text-sm"
            >
              <option value="plaintiff">Plaintiff / claimant</option>
              <option value="defendant">Defendant / respondent</option>
              <option value="plaintiff_lawyer">Plaintiff counsel</option>
              <option value="defendant_lawyer">Defendant counsel</option>
            </select>
          </div>

          {['plaintiff_lawyer', 'defendant_lawyer'].includes(formData.role) && (
            <div>
              <label htmlFor="register-bar" className="mb-1.5 block text-sm font-semibold text-[#354c54]">
                State Bar Council enrollment number <span className="text-[#a14e49]">*</span>
              </label>
              <div className="relative">
                <Award className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#879198]" />
                <input
                  id="register-bar"
                  type="text"
                  required
                  placeholder="e.g. D/1482/2012"
                  value={formData.bar_registration_number}
                  onChange={(e) => setFormData({ ...formData, bar_registration_number: e.target.value })}
                  className="min-h-11 w-full rounded-md border border-[#cfd5d0] bg-white py-2 pl-10 pr-3 text-sm"
                />
              </div>
              <span className="mt-1 block text-xs leading-5 text-[#9a682b]">
                Counsel representation access is subject to registry verification.
              </span>
            </div>
          )}

          <div>
            <label htmlFor="register-password" className="mb-1.5 block text-sm font-semibold text-[#354c54]">Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#879198]" />
              <input
                id="register-password"
                type="password"
                autoComplete="new-password"
                required
                placeholder="••••••••••••"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                className="min-h-11 w-full rounded-md border border-[#cfd5d0] bg-white py-2 pl-10 pr-3 text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="nf-button-primary w-full disabled:cursor-wait disabled:opacity-60"
          >
            {loading ? <LoadingSpinner size="sm" message="Creating account…" /> : <>Create account <ArrowRight className="h-4 w-4" /></>}
          </button>
        </form>

        <div className="text-center text-xs text-slate-500">
          Already have an authorized profile?{' '}
          <Link to="/login" className="font-semibold text-[#1d5c55] hover:underline">
            Sign in
          </Link>
        </div>
      </section>
    </div>
  );
};
