import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, ExternalLink, Scale, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { UserRole } from '../types';

const personas: Array<{ role: UserRole; label: string }> = [
  { role: 'judge', label: 'Judge' },
  { role: 'plaintiff', label: 'Plaintiff / claimant' },
  { role: 'defendant', label: 'Defendant / respondent' },
  { role: 'plaintiff_lawyer', label: 'Plaintiff counsel' },
  { role: 'defendant_lawyer', label: 'Defendant counsel' },
  { role: 'court_staff', label: 'Court staff' },
  { role: 'admin', label: 'Administrator' },
];

const components = [
  {
    number: '01',
    title: 'Legal guidance studio',
    description: 'A local legal reference index and multilingual glossary are available. Issue-specific public guidance and lawyer research mode remain in development.',
    status: 'In progress',
  },
  {
    number: '02',
    title: 'Seven-agent AI system',
    description: 'A coordinating workflow structures specialist analysis. Model-backed agents require configured model access; non-execution is reported rather than simulated.',
    status: 'Prototype',
  },
  {
    number: '03',
    title: 'Evidence intelligence graph',
    description: 'Case records, parties, evidence, legal sources, orders, and advisory findings can be connected, with reassessment flags when new material arrives.',
    status: 'Prototype',
  },
  {
    number: '04',
    title: 'Role-based case management',
    description: 'Litigants, counsel, judges, court staff, and administrators use case-specific workflows. Production identity and court integrations are not configured.',
    status: 'Prototype',
  },
  {
    number: '05',
    title: 'Judicial brief workspace',
    description: 'Court personnel can review source-linked advisory analysis; a judge records independent review and authors any final judicial order.',
    status: 'Prototype',
  },
  {
    number: '06',
    title: 'Indian legal knowledge base',
    description: 'The local index exposes source links and verification status. Live retrieval from official repositories is not implemented.',
    status: 'In progress',
  },
];

export const LandingPage: React.FC = () => {
  const { switchRole } = useAuth();
  const navigate = useNavigate();
  const [selectedRole, setSelectedRole] = useState<UserRole>('judge');
  const [demoLoading, setDemoLoading] = useState(false);
  const [demoError, setDemoError] = useState<string | null>(null);

  const openDemo = async () => {
    setDemoLoading(true);
    setDemoError(null);
    try {
      await switchRole(selectedRole);
      navigate('/dashboard');
    } catch (error) {
      setDemoError(error instanceof Error ? error.message : 'Demo access is unavailable.');
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <div className="bg-[#f4f3ed] text-[#19343d]">
      <section className="mx-auto grid max-w-[1440px] gap-12 px-5 pb-16 pt-12 sm:px-8 sm:pt-16 lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:gap-20 lg:px-12 lg:pb-24 lg:pt-20">
        <div>
          <p className="nf-kicker">NyayaFlow · Legal intelligence</p>
          <h1 className="mt-5 max-w-3xl font-editorial text-[clamp(2.8rem,6vw,5.25rem)] leading-[1.02] tracking-[-0.035em] text-[#19343d]">
            Clarity for the case. Authority with the court.
          </h1>
          <p className="mt-6 max-w-2xl text-base leading-7 text-[#52656c] sm:text-lg">
            A connected workspace for case records, evidence relationships, legal references, and structured advisory review—designed to support people who make and participate in legal decisions.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/login" className="nf-button-primary">
              Sign in to your workspace <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/legal-library" className="nf-button-secondary">
              Open legal reference index <ExternalLink className="h-4 w-4" />
            </Link>
          </div>
          <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 border-t border-[#dedfd9] pt-5 text-xs font-semibold text-[#637178]">
            <span className="inline-flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-[#28766d]" /> Source and verification status shown</span>
            <span className="inline-flex items-center gap-2"><Scale className="h-4 w-4 text-[#28766d]" /> Human judicial authority preserved</span>
          </div>
        </div>

        <aside className="relative border-l-2 border-[#28766d] bg-[#e9eeea] px-6 py-7 sm:px-9 sm:py-9 lg:ml-3">
          <p className="nf-kicker">A clear boundary</p>
          <h2 className="mt-3 max-w-md font-editorial text-3xl leading-tight tracking-[-0.02em] text-[#19343d] sm:text-4xl">
            AI assists. Judges decide.
          </h2>
          <p className="mt-3 max-w-lg text-sm leading-6 text-[#52656c]">
            NyayaFlow prepares decision-support material. It does not issue a legally binding judgment or determine an outcome.
          </p>
          <ol className="mt-8 divide-y divide-[#d2dcd6] border-y border-[#d2dcd6]">
            {[
              ['01', 'Examine the record', 'Case materials and evidence remain the source of truth.'],
              ['02', 'Review the analysis', 'AI findings are advisory and carry visible limitations.'],
              ['03', 'Record the decision', 'An authorized judge independently authors the final order.'],
            ].map(([number, title, description]) => (
              <li key={number} className="grid grid-cols-[2.25rem_1fr] gap-3 py-4">
                <span className="pt-0.5 font-mono text-xs font-bold text-[#28766d]">{number}</span>
                <div>
                  <h3 className="text-sm font-bold text-[#19343d]">{title}</h3>
                  <p className="mt-1 text-xs leading-5 text-[#637178]">{description}</p>
                </div>
              </li>
            ))}
          </ol>
          <p className="mt-5 text-[11px] leading-5 text-[#6f7d82]">
            Prototype notice: live official-source retrieval, public case-specific guidance, and production court integrations are not yet available.
          </p>
        </aside>
      </section>

      <section className="border-y border-[#dedfd9] bg-[#fffefa]">
        <div className="mx-auto max-w-[1440px] px-5 py-14 sm:px-8 lg:px-12 lg:py-16">
          <div className="mb-8 max-w-2xl">
            <p className="nf-kicker">The product, in six parts</p>
            <h2 className="mt-2 font-editorial text-3xl tracking-[-0.02em] text-[#19343d] sm:text-4xl">One legal ecosystem. Clear boundaries.</h2>
          </div>
          <div className="grid gap-x-12 md:grid-cols-2">
            {components.map((component) => (
              <article key={component.number} className="grid grid-cols-[2.75rem_1fr] gap-3 border-t border-[#dedfd9] py-5">
                <span className="pt-1 font-mono text-xs text-[#28766d]">{component.number}</span>
                <div>
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="font-editorial text-xl text-[#19343d]">{component.title}</h3>
                    <span className="text-[10px] font-bold uppercase tracking-[0.08em] text-[#718087]">{component.status}</span>
                  </div>
                  <p className="mt-1.5 max-w-xl text-sm leading-6 text-[#637178]">{component.description}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-[1440px] gap-6 px-5 py-14 sm:px-8 md:grid-cols-[1fr_340px] md:items-center lg:px-12 lg:py-16">
        <div>
          <p className="nf-kicker">Explore a prototype workspace</p>
          <h2 className="mt-2 font-editorial text-3xl tracking-[-0.02em] text-[#19343d]">See the workflow from a role’s perspective.</h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#637178]">
            Demo access uses fictional records. It is separate from a personal account and is available only when the demo service is enabled.
          </p>
          {demoError && <p role="alert" className="mt-3 text-sm text-rose-700">{demoError}</p>}
        </div>
        <div className="flex flex-col gap-2 sm:flex-row md:flex-col">
          <label htmlFor="demo-role" className="sr-only">Choose a demo workspace</label>
          <select
            id="demo-role"
            value={selectedRole}
            onChange={(event) => setSelectedRole(event.target.value as UserRole)}
            className="min-h-[42px] min-w-0 flex-1 rounded-md border border-[#cfd5d0] bg-[#fffefa] px-3 text-sm text-[#354c54]"
          >
            {personas.map((persona) => <option key={persona.role} value={persona.role}>{persona.label}</option>)}
          </select>
          <button type="button" onClick={() => { void openDemo(); }} disabled={demoLoading} className="nf-button-secondary disabled:cursor-wait disabled:opacity-60">
            {demoLoading ? 'Opening demo…' : 'Open demo workspace'} <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>
    </div>
  );
};
