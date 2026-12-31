import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, FilePlus2, Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { caseService } from '../services/caseService';
import { emailService } from '../services/emailService';
import { Case, NotificationItem } from '../types';
import { CaseStatusBadge } from '../components/cases/CaseStatusBadge';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ErrorMessage } from '../components/common/ErrorMessage';
import { JudgeDashboardPage } from './JudgeDashboardPage';
import { LawyerDashboardPage } from './LawyerDashboardPage';
import { CourtStaffDashboardPage } from './CourtStaffDashboardPage';

const roleHeadings: Record<string, string> = {
  judge: 'Judicial docket',
  plaintiff: 'Your casework',
  defendant: 'Your casework',
  plaintiff_lawyer: 'Counsel matters',
  defendant_lawyer: 'Counsel matters',
  court_staff: 'Registry workspace',
  admin: 'Case repository',
};

const CaseworkDashboardPage: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [cases, setCases] = useState<Case[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notificationError, setNotificationError] = useState<string | null>(null);

  const fetchDashboardData = useCallback(async () => {
    setLoading(true);
    setError(null);
    setNotificationError(null);
    const [caseResult, notificationResult] = await Promise.allSettled([
      caseService.getCases({ search: search || undefined, category: categoryFilter || undefined }),
      emailService.getNotifications(),
    ]);

    if (caseResult.status === 'fulfilled') {
      setCases(caseResult.value);
    } else {
      setCases([]);
      setError(caseResult.reason instanceof Error ? caseResult.reason.message : 'Failed to load case records.');
    }

    if (notificationResult.status === 'fulfilled') {
      setNotifications(notificationResult.value);
    } else {
      setNotifications([]);
      setNotificationError(notificationResult.reason instanceof Error ? notificationResult.reason.message : 'Failed to load notifications.');
    }
    setLoading(false);
  }, [categoryFilter, search]);

  useEffect(() => {
    void fetchDashboardData();
  }, [fetchDashboardData, user?.role]);

  const roleLabel = user?.role.replaceAll('_', ' ') || 'workspace';
  const canCreateCase = ['plaintiff', 'plaintiff_lawyer', 'court_staff', 'admin'].includes(user?.role || '');
  const underReviewCount = cases.filter((item) => item.procedural_status === 'Under Judicial Review').length;

  return (
    <div className="nf-page space-y-7">
      <header className="flex flex-col gap-5 border-b border-[#dedfd9] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="nf-kicker">{roleLabel} workspace</p>
          <h1 className="nf-page-title mt-2">{roleHeadings[user?.role || ''] || 'Case workspace'}</h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#637178]">
            Welcome, {user?.full_name}. Review matters and actions available to your account.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canCreateCase && (
            <Link to="/create-case" className="nf-button-primary">
              <FilePlus2 className="h-4 w-4" /> {t.createCase}
            </Link>
          )}
          <Link to="/legal-research" className="nf-button-secondary">
            <BookOpen className="h-4 w-4" /> Legal resources
          </Link>
        </div>
      </header>

      <div className="flex flex-wrap items-baseline gap-x-8 gap-y-2 border-b border-[#dedfd9] pb-5">
        <p className="text-sm text-[#52656c]"><strong className="text-lg text-[#19343d]">{cases.length}</strong> matters in this view</p>
        <p className="text-sm text-[#52656c]"><strong className="text-lg text-[#19343d]">{underReviewCount}</strong> under judicial review</p>
        <p className="text-xs text-[#718087]">AI analysis is advisory; judicial decisions remain with the authorized judge.</p>
      </div>

      {error && <ErrorMessage message={error} onRetry={() => { void fetchDashboardData(); }} />}

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
        <section aria-labelledby="casework-heading">
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="nf-kicker">Casework</p>
              <h2 id="casework-heading" className="mt-1 font-editorial text-2xl text-[#19343d]">Matters available to you</h2>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <label className="relative block">
                <span className="sr-only">Search cases</span>
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#879198]" />
                <input
                  type="search"
                  placeholder={t.searchCases}
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  className="min-h-[40px] w-full rounded-md border border-[#cfd5d0] bg-[#fffefa] py-2 pl-9 pr-3 text-sm sm:w-56"
                />
              </label>
              <label>
                <span className="sr-only">Filter by category</span>
                <select
                  value={categoryFilter}
                  onChange={(event) => setCategoryFilter(event.target.value)}
                  className="min-h-[40px] w-full rounded-md border border-[#cfd5d0] bg-[#fffefa] px-3 py-2 text-sm sm:w-52"
                >
                  <option value="">All categories</option>
                  <option value="Commercial Dispute">Commercial dispute</option>
                  <option value="Civil Property">Civil property</option>
                  <option value="Criminal Revision">Criminal revision</option>
                  <option value="Constitutional / Writ">Constitutional / writ</option>
                </select>
              </label>
            </div>
          </div>

          <div className="overflow-hidden rounded-md border border-[#dedfd9] bg-[#fffefa]">
            {loading ? (
              <div className="p-10"><LoadingSpinner message="Loading case records…" size="md" /></div>
            ) : cases.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="nf-table min-w-[700px]">
                  <thead>
                    <tr>
                      <th scope="col">Matter</th>
                      <th scope="col">Court</th>
                      <th scope="col">Filed</th>
                      <th scope="col">Status</th>
                      <th scope="col"><span className="sr-only">Open</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {cases.map((caseItem) => (
                      <tr key={caseItem.id}>
                        <td>
                          <Link to={`/cases/${caseItem.id}`} className="font-semibold text-[#19343d] hover:text-[#1d5c55]">
                            {caseItem.title}
                          </Link>
                          <span className="mt-1 block font-mono text-xs text-[#718087]">{caseItem.case_number}</span>
                        </td>
                        <td>
                          <span className="block">{caseItem.court_name}</span>
                          <span className="mt-1 block text-xs text-[#718087]">{caseItem.category}</span>
                        </td>
                        <td>{new Date(caseItem.filing_date).toLocaleDateString()}</td>
                        <td><CaseStatusBadge status={caseItem.procedural_status} /></td>
                        <td>
                          <Link to={`/cases/${caseItem.id}`} aria-label={`Open ${caseItem.case_number}`} className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-md text-[#28766d] hover:bg-[#e8efeb]">
                            <ArrowRight className="h-4 w-4" />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="px-6 py-12 text-center">
                <h3 className="font-editorial text-xl text-[#19343d]">No matching matters</h3>
                <p className="mt-1 text-sm text-[#637178]">Try a different search or category filter.</p>
                {canCreateCase && (
                  <Link to="/create-case" className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[#1d5c55] hover:underline">
                    Start a case filing <ArrowRight className="h-4 w-4" />
                  </Link>
                )}
              </div>
            )}
          </div>
          <p className="mt-2 text-xs text-[#718087]">Showing records permitted for {roleLabel}. Case access is controlled by role and case assignment.</p>
        </section>

        <aside className="border-t border-[#dedfd9] pt-5 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
          <div className="flex items-baseline justify-between gap-3">
            <div>
              <p className="nf-kicker">Updates</p>
              <h2 className="mt-1 font-editorial text-2xl text-[#19343d]">Recent notices</h2>
            </div>
            <Link to="/notifications" className="text-xs font-semibold text-[#1d5c55] hover:underline">View all</Link>
          </div>
          {notificationError ? (
            <p role="alert" className="mt-4 text-sm leading-6 text-rose-700">{notificationError}</p>
          ) : notifications.length > 0 ? (
            <ul className="mt-4 divide-y divide-[#e5e6e0] border-y border-[#e5e6e0]">
              {notifications.slice(0, 5).map((item) => (
                <li key={item.id} className="py-3.5">
                  <p className="text-sm font-semibold leading-5 text-[#354c54]">{item.subject}</p>
                  <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#718087]">
                    <span className="capitalize">{item.delivery_status.replaceAll('_', ' ')}</span>
                    <time dateTime={item.created_at}>{new Date(item.created_at).toLocaleDateString()}</time>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 border-y border-[#e5e6e0] py-5 text-sm leading-6 text-[#718087]">No recent notices are available.</p>
          )}
          <p className="mt-3 text-xs leading-5 text-[#879198]">Notification records reflect the current workspace account.</p>
        </aside>
      </div>
    </div>
  );
};

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  if (user?.role === 'judge') return <JudgeDashboardPage />;
  if (user?.role === 'plaintiff_lawyer' || user?.role === 'defendant_lawyer') return <LawyerDashboardPage />;
  if (user?.role === 'court_staff') return <CourtStaffDashboardPage />;
  return <CaseworkDashboardPage />;
};
