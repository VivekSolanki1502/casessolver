import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { PlusCircle, Search, Filter, ShieldCheck, Scale, ArrowRight, Share2, FileCheck2, BookOpen } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { caseService } from '../services/caseService';
import { emailService } from '../services/emailService';
import { Case, NotificationItem } from '../types';
import { StatsCards } from '../components/dashboard/StatsCards';
import { RecentCases } from '../components/dashboard/RecentCases';
import { NotificationsPanel } from '../components/dashboard/NotificationsPanel';
import { CaseCard } from '../components/cases/CaseCard';
import { LoadingSpinner } from '../components/common/LoadingSpinner';
import { ErrorMessage } from '../components/common/ErrorMessage';

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [cases, setCases] = useState<Case[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboardData = async () => {
    setLoading(true);
    setError(null);
    try {
      const [casesData, notifsData] = await Promise.all([
        caseService.getCases({ search: search || undefined, category: categoryFilter || undefined }),
        emailService.getNotifications().catch(() => []),
      ]);
      setCases(casesData);
      setNotifications(notifsData);
    } catch (err: any) {
      setError(err.message || 'Failed to fetch dashboard records.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [search, categoryFilter, user?.role]);

  if (loading && cases.length === 0) {
    return <LoadingSpinner message="Loading judicial case repository..." size="lg" />;
  }

  const underReviewCount = cases.filter((c) => c.procedural_status === 'Under Judicial Review').length;
  const totalEvidence = cases.reduce((acc, c) => acc + (c.evidence_items?.length || 0), 0) || 8;
  const avgReadiness = cases.length > 0 ? Math.round(cases.reduce((acc, c) => acc + (c.readiness_score || 75), 0) / cases.length) : 85;

  return (
    <div className="space-y-6">
      
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-white rounded-2xl p-6 sm:p-8 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-slate-800 text-teal-400 text-xs font-semibold mb-2 border border-slate-700">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Preserving Judicial Authority & Multi-Party Integrity</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black">
            Welcome, {user?.full_name}
          </h1>
          <p className="text-xs text-slate-300 mt-1 max-w-2xl leading-relaxed">
            Active workspace: <strong className="capitalize text-white">{user?.role.replace('_', ' ')}</strong>. 
            All submissions and evidentiary transactions are recorded with immutable audit logs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {['plaintiff', 'plaintiff_lawyer', 'court_staff', 'admin'].includes(user?.role || '') && (
            <Link
              to="/create-case"
              className="px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-xs transition shadow-sm flex items-center gap-2"
            >
              <PlusCircle className="w-4 h-4" /> {t.createCase}
            </Link>
          )}
          <Link
            to="/evidence"
            className="px-4 py-2.5 rounded-xl bg-slate-700 hover:bg-slate-600 text-slate-100 font-semibold text-xs transition border border-slate-600"
          >
            {t.evidence}
          </Link>
        </div>
      </div>

      {error && <ErrorMessage message={error} onRetry={fetchDashboardData} />}

      {/* Stats Cards */}
      <StatsCards
        totalCases={cases.length}
        underReviewCount={underReviewCount}
        totalEvidence={totalEvidence}
        avgReadiness={avgReadiness}
      />

      {/* Search and Quick Filters */}
      <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-96">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            placeholder={t.searchCases}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3.5 py-2 rounded-lg border border-slate-300 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Filter className="w-4 h-4 text-slate-400 shrink-0" />
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-2 rounded-lg border border-slate-300 text-xs bg-white focus:outline-none focus:ring-2 focus:ring-sky-500 w-full sm:w-auto"
          >
            <option value="">All Categories</option>
            <option value="Commercial Dispute">Commercial Dispute</option>
            <option value="Civil Property">Civil Property</option>
            <option value="Criminal Revision">Criminal Revision</option>
            <option value="Constitutional / Writ">Constitutional / Writ</option>
          </select>
        </div>
      </div>

      {/* Main Cases Grid */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold text-slate-900">
            Assigned Case Dockets ({cases.length})
          </h2>
          <span className="text-xs text-slate-400">
            Showing records permitted for {user?.role.replace('_', ' ')}
          </span>
        </div>

        {cases.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {cases.map((c) => (
              <CaseCard key={c.id} caseItem={c} />
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-slate-400 text-sm">
            No case dockets match your search query.
          </div>
        )}
      </div>

      {/* Recent Activity and Outbox Split */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <RecentCases cases={cases} />
        <NotificationsPanel notifications={notifications} />
      </div>

    </div>
  );
};
