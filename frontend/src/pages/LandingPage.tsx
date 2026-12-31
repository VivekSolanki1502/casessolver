import React from 'react';
import { Link } from 'react-router-dom';
import {
  Scale,
  ShieldCheck,
  FileCheck2,
  Share2,
  BookOpen,
  ArrowRight,
  Gavel,
  Lock,
  Mail,
  Zap,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { UserRole } from '../types';

export const LandingPage: React.FC = () => {
  const { switchRole } = useAuth();
  const { t } = useLanguage();

  const demoPersonas: Array<{ role: UserRole; title: string; subtitle: string; color: string }> = [
    {
      role: 'judge',
      title: 'Presiding Judge',
      subtitle: 'Justice Rajesh Sharma - Review briefs & record orders',
      color: 'hover:border-purple-500 hover:bg-purple-50/50',
    },
    {
      role: 'plaintiff',
      title: 'Plaintiff / Claimant',
      subtitle: 'TechCorp Innovations - File case & upload evidence',
      color: 'hover:border-sky-500 hover:bg-sky-50/50',
    },
    {
      role: 'defendant',
      title: 'Defendant / Respondent',
      subtitle: 'Nexus Solutions - Review notice & file rejoinder',
      color: 'hover:border-amber-500 hover:bg-amber-50/50',
    },
    {
      role: 'plaintiff_lawyer',
      title: "Plaintiff's Counsel",
      subtitle: 'Adv. Sanjay Verma - Verified Bar ID D/1482/2012',
      color: 'hover:border-indigo-500 hover:bg-indigo-50/50',
    },
    {
      role: 'court_staff',
      title: 'Court Registry Staff',
      subtitle: 'Virendra Shukla - Scrutiny & readiness checks',
      color: 'hover:border-emerald-500 hover:bg-emerald-50/50',
    },
    {
      role: 'admin',
      title: 'System Administrator',
      subtitle: 'Audit logs, email provider & platform security',
      color: 'hover:border-slate-800 hover:bg-slate-100',
    },
  ];

  return (
    <div className="bg-slate-50">
      
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-slate-900 via-slate-900 to-slate-800 text-white pt-20 pb-28 px-4 sm:px-6 lg:px-8">
        <div className="max-w-5xl mx-auto text-center space-y-6">
          
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-800/80 border border-slate-700 text-xs font-semibold text-teal-400 shadow-xs">
            <Scale className="w-4 h-4 text-teal-400" />
            <span>AI-Powered Judicial Case Management & Decision Support Platform</span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tight leading-tight">
            Smarter Case Processing.{' '}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-400 to-teal-300">
              Faster Justice.
            </span>
          </h1>

          <p className="text-base sm:text-lg text-slate-300 max-w-3xl mx-auto leading-relaxed">
            NyayaFlow enables court benches, litigants, and verified legal counsel to organize dockets, 
            evaluate evidence relationships, verify legal citations, and generate balanced advisory briefs—while preserving human judicial authority.
          </p>

          <div className="pt-4 flex flex-wrap justify-center gap-4">
            <Link
              to="/login"
              className="px-6 py-3 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-sm transition shadow-lg flex items-center gap-2"
            >
              Access Judicial Portal <ArrowRight className="w-4 h-4" />
            </Link>
            <a
              href="#demo-personas"
              className="px-6 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-semibold text-sm transition"
            >
              Explore 7 User Roles
            </a>
          </div>

          <div className="pt-8 flex items-center justify-center gap-6 text-xs text-slate-400">
            <div className="flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              <span>Cryptographic SHA-256 Hashing</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Lock className="w-4 h-4 text-sky-400" />
              <span>Strict RBAC & IDOR Defense</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Gavel className="w-4 h-4 text-purple-400" />
              <span>AI Assists; Judges Decide</span>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive 1-Click Role Exploration */}
      <section id="demo-personas" className="py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
        <div className="text-center max-w-3xl mx-auto mb-12">
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Complete Two-Sided Judicial Ecosystem
          </h2>
          <p className="text-slate-600 text-sm mt-2">
            Experience NyayaFlow from the perspective of any stakeholder. Click any persona below to launch their authenticated dashboard instantly:
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {demoPersonas.map((p) => (
            <div
              key={p.role}
              onClick={() => {
                switchRole(p.role);
                window.location.href = '/dashboard';
              }}
              className={`bg-white rounded-xl border border-slate-200 p-5 shadow-xs hover:shadow-md transition cursor-pointer flex flex-col justify-between ${p.color}`}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Role Persona
                  </span>
                  <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                </div>
                <h3 className="font-bold text-base text-slate-900">{p.title}</h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">{p.subtitle}</p>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-sky-600">
                <span>Enter as {p.title}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Five Differentiating Features Grid */}
      <section className="py-20 bg-slate-900 text-white px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <span className="text-teal-400 font-bold text-xs uppercase tracking-wider">
              Platform Innovations
            </span>
            <h2 className="text-3xl font-black mt-2">Five Core Differentiating Features</h2>
            <p className="text-slate-400 text-sm mt-2">
              Engineered specifically for the demands of the modern Indian judicial and dispute resolution framework.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            
            {/* Feature 1 */}
            <div className="bg-slate-800/90 border border-slate-700 rounded-xl p-6">
              <div className="p-3 bg-sky-950 text-sky-400 rounded-xl w-fit mb-4 border border-sky-800">
                <Share2 className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-lg text-white">Evidence Relationship Graph</h3>
              <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                Interactive semantic graph linking claims, exhibits, witnesses, and pleadings. Flags contradictions and missing certificates with source quotes.
              </p>
            </div>

            {/* Feature 2 */}
            <div className="bg-slate-800/90 border border-slate-700 rounded-xl p-6">
              <div className="p-3 bg-emerald-950 text-emerald-400 rounded-xl w-fit mb-4 border border-emerald-800">
                <FileCheck2 className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-lg text-white">Case Readiness Checker</h3>
              <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                Automated procedural scrutiny evaluating Vakalatnama verification, Section 12A mediation compliance, and Section 65B electronic certificates.
              </p>
            </div>

            {/* Feature 3 */}
            <div className="bg-slate-800/90 border border-slate-700 rounded-xl p-6">
              <div className="p-3 bg-purple-950 text-purple-400 rounded-xl w-fit mb-4 border border-purple-800">
                <BookOpen className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-lg text-white">Legal Source Verification Guard</h3>
              <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                Validates statutory citations and Supreme Court precedents against authentic repositories, distinguishing binding authority from persuasive commentary.
              </p>
            </div>

            {/* Feature 4 */}
            <div className="bg-slate-800/90 border border-slate-700 rounded-xl p-6">
              <div className="p-3 bg-amber-950 text-amber-400 rounded-xl w-fit mb-4 border border-amber-800">
                <Zap className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-lg text-white">Case Connection Intelligence</h3>
              <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                Identifies common parties and flags potential duplicate filings across court registries with strict cross-case privacy boundaries and no auto-merging.
              </p>
            </div>

            {/* Feature 5 */}
            <div className="bg-slate-800/90 border border-slate-700 rounded-xl p-6">
              <div className="p-3 bg-teal-950 text-teal-400 rounded-xl w-fit mb-4 border border-teal-800">
                <Scale className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-lg text-white">Multilingual Legal Access</h3>
              <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                Seamless tri-lingual UI in English, Hindi (हिंदी), and Gujarati (ગુજરાતી) with plain-language legal concept explanations and official NALSA aid links.
              </p>
            </div>

            {/* Feature 6 */}
            <div className="bg-slate-800/90 border border-slate-700 rounded-xl p-6">
              <div className="p-3 bg-rose-950 text-rose-400 rounded-xl w-fit mb-4 border border-rose-800">
                <Mail className="w-6 h-6" />
              </div>
              <h3 className="font-bold text-lg text-white">Real Transactional Email Engine</h3>
              <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                Multi-party notices dispatched to litigants, verified counsel, and court staff with idempotency keys, delivery tracking, and development test outbox.
              </p>
            </div>

          </div>
        </div>
      </section>

      {/* Guiding Principle Banner */}
      <section className="py-16 bg-sky-900 text-white text-center px-4">
        <div className="max-w-3xl mx-auto space-y-4">
          <Scale className="w-10 h-10 text-teal-300 mx-auto" />
          <h2 className="text-2xl font-bold tracking-tight">
            The Fundamental Constitutional Principle
          </h2>
          <p className="text-sky-100 text-sm leading-relaxed">
            &ldquo;AI assists; judges decide. AI must never autonomously determine guilt, innocence, liability, or the final judicial outcome. A qualified human judicial authority retains decision-making responsibility.&rdquo;
          </p>
          <div className="pt-2">
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-white text-slate-900 font-bold text-xs hover:bg-slate-100 transition shadow"
            >
              Launch Dashboard &bull; NF-2026-0814 Docket <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </section>

    </div>
  );
};
