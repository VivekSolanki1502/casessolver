import React, { useEffect, useState } from 'react';
import { AlertTriangle, BookOpen, ExternalLink, Search, ShieldCheck } from 'lucide-react';
import { legalResearchService, LegalSourceVerification, LegalReferenceSource } from '../services/legalResearchService';
import { useLanguage } from '../context/LanguageContext';
import { LoadingSpinner } from '../components/common/LoadingSpinner';

type GlossaryData = Awaited<ReturnType<typeof legalResearchService.getGlossary>>;

export const LegalResearchPage: React.FC = () => {
  const { language } = useLanguage();
  const [query, setQuery] = useState('');
  const [verificationResult, setVerificationResult] = useState<LegalSourceVerification | null>(null);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [referenceSources, setReferenceSources] = useState<LegalReferenceSource[]>([]);
  const [referenceIndexError, setReferenceIndexError] = useState<string | null>(null);
  const [glossaryData, setGlossaryData] = useState<GlossaryData | null>(null);
  const [glossaryError, setGlossaryError] = useState<string | null>(null);

  useEffect(() => {
    const fetchGlossary = async () => {
      setGlossaryError(null);
      try {
        setGlossaryData(await legalResearchService.getGlossary(language));
      } catch (error) {
        setGlossaryError(error instanceof Error ? error.message : 'Failed to load the legal glossary.');
      }
    };
    const fetchReferenceIndex = async () => {
      setReferenceIndexError(null);
      try {
        const data = await legalResearchService.getReferenceIndex();
        setReferenceSources(data.sources);
      } catch (error) {
        setReferenceIndexError(error instanceof Error ? error.message : 'Failed to load the legal reference index.');
      }
    };
    void fetchGlossary();
    void fetchReferenceIndex();
  }, [language]);

  const handleSearch = async (event: React.FormEvent) => {
    event.preventDefault();
    const searchTerm = query.trim();
    if (!searchTerm) return;
    setSearching(true);
    setSearchError(null);
    try {
      setVerificationResult(await legalResearchService.verifyCitation(searchTerm));
    } catch (error) {
      setSearchError(error instanceof Error ? error.message : 'Citation verification request failed.');
      setVerificationResult(null);
    } finally {
      setSearching(false);
    }
  };

  return (
    <div className="space-y-9">
      <header className="border-b border-[#dedfd9] pb-6">
        <p className="nf-kicker inline-flex items-center gap-2"><BookOpen className="h-4 w-4" /> Legal research</p>
        <h1 className="nf-page-title mt-2">Authorities & citation check</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-[#637178]">
          Search a local reference index, review its source and verification status, or check a citation against the records currently available to NyayaFlow.
        </p>
        <p className="mt-3 max-w-3xl border-l-2 border-[#c28a3a] bg-[#f7f0e5] px-4 py-3 text-xs leading-5 text-[#76552b]">
          Live retrieval from India Code, Supreme Court, High Court, and e-Gazette repositories is not configured. Local matches are not verified legal advice; check primary sources and current law independently.
        </p>
      </header>

      <section aria-labelledby="citation-search-heading" className="max-w-4xl">
        <div className="mb-3">
          <p className="nf-kicker">Citation tool</p>
          <h2 id="citation-search-heading" className="mt-1 font-editorial text-2xl text-[#19343d]">Check a citation or provision</h2>
        </div>
        <form onSubmit={(event) => { void handleSearch(event); }} className="flex flex-col gap-2 sm:flex-row">
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">Citation or statute to verify</span>
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#879198]" />
            <input
              type="search"
              placeholder="e.g. (2022) 10 SCC 1 or Section 12A"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="min-h-11 w-full rounded-md border border-[#cfd5d0] bg-[#fffefa] py-2 pl-10 pr-3 text-sm"
            />
          </label>
          <button type="submit" disabled={searching || !query.trim()} className="nf-button-primary shrink-0 disabled:cursor-wait disabled:opacity-60">
            {searching ? <LoadingSpinner size="sm" message="Checking…" /> : 'Check citation'}
          </button>
        </form>
        {searchError && <p role="alert" className="mt-3 text-sm text-rose-700">{searchError}</p>}

        {verificationResult && (
          <div className="mt-5 border-y border-[#dedfd9] bg-[#fffefa] px-5 py-5 sm:px-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="nf-kicker">Match result · {verificationResult.match_type}</p>
                <h3 className="mt-1 font-editorial text-2xl text-[#19343d]">{verificationResult.source.title}</h3>
                <p className="mt-1 font-mono text-xs text-[#637178]">{verificationResult.source.citation}</p>
              </div>
              <span className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1 text-xs font-semibold ${
                verificationResult.source.verification_status === 'Verified'
                  ? 'border-[#c6d6cc] bg-[#f1f6f2] text-[#456c56]'
                  : 'border-[#e7d2b4] bg-[#fbf5e9] text-[#875f28]'
              }`}>
                <ShieldCheck className="h-3.5 w-3.5" /> {verificationResult.source.verification_status}
              </span>
            </div>
            {verificationResult.source.relevant_passage && (
              <blockquote className="mt-4 border-l-2 border-[#28766d] pl-4 font-editorial text-lg leading-7 text-[#354c54]">
                {verificationResult.source.relevant_passage}
              </blockquote>
            )}
            {verificationResult.warning && <p className="mt-3 flex gap-2 text-sm leading-5 text-[#934a45]"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />{verificationResult.warning}</p>}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#e5e6e0] pt-3 text-xs text-[#718087]">
              <span>{verificationResult.source.court || verificationResult.source.authority_type}</span>
              {verificationResult.source.source_url && (
                <a href={verificationResult.source.source_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-[#1d5c55] hover:underline">
                  Open linked source <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          </div>
        )}
      </section>

      <section aria-labelledby="reference-index-heading">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="nf-kicker">Local index</p>
            <h2 id="reference-index-heading" className="mt-1 font-editorial text-2xl text-[#19343d]">Legal references</h2>
          </div>
          <span className="text-xs text-[#718087]">{referenceSources.length} indexed entries</span>
        </div>
        {referenceIndexError ? (
          <p role="alert" className="border-y border-[#e7c8c5] bg-[#fcf3f2] px-4 py-3 text-sm text-[#8e423e]">{referenceIndexError}</p>
        ) : referenceSources.length > 0 ? (
          <div className="overflow-hidden rounded-md border border-[#dedfd9] bg-[#fffefa]">
            <div className="overflow-x-auto">
              <table className="nf-table">
                <thead><tr><th scope="col">Citation / authority</th><th scope="col">Court</th><th scope="col">Verification</th><th scope="col"><span className="sr-only">Source</span></th></tr></thead>
                <tbody>
                  {referenceSources.map((source) => (
                    <tr key={source.citation}>
                      <td>
                        <span className="font-mono text-xs text-[#718087]">{source.citation}</span>
                        <span className="mt-1 block font-semibold text-[#19343d]">{source.title}</span>
                        <span className="mt-1 block max-w-lg whitespace-normal text-xs leading-5 text-[#637178]">{source.relevant_passage}</span>
                      </td>
                      <td>{source.court}<span className="mt-1 block text-xs text-[#718087]">{source.year}</span></td>
                      <td>
                        <span className={`inline-block rounded border px-2 py-1 text-xs font-semibold ${
                          source.is_verified ? 'border-[#c6d6cc] bg-[#f1f6f2] text-[#456c56]' : 'border-[#e7d2b4] bg-[#fbf5e9] text-[#875f28]'
                        }`}>{source.verification_status}</span>
                      </td>
                      <td>
                        <a href={source.source_url} target="_blank" rel="noreferrer" className="inline-flex min-h-9 items-center gap-1.5 text-xs font-semibold text-[#1d5c55] hover:underline">
                          Source <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : <p className="border-y border-[#dedfd9] py-6 text-sm text-[#718087]">No legal references are currently indexed.</p>}
      </section>

      <section aria-labelledby="glossary-heading" className="max-w-4xl border-t border-[#dedfd9] pt-6">
        <div className="mb-3">
          <p className="nf-kicker">Language support</p>
          <h2 id="glossary-heading" className="mt-1 font-editorial text-2xl text-[#19343d]">Legal concept glossary</h2>
        </div>
        {glossaryError && <p role="alert" className="text-sm text-rose-700">{glossaryError}</p>}
        {glossaryData && (
          <>
            <p className="mb-3 text-xs text-[#718087]">Language: {glossaryData.language.toUpperCase()} · Plain-language reference, not legal advice.</p>
            <dl className="divide-y divide-[#dedfd9] border-y border-[#dedfd9]">
              {Object.entries(glossaryData.glossary).map(([term, meaning]) => (
                <div key={term} className="grid gap-1 py-3 sm:grid-cols-[180px_1fr] sm:gap-5">
                  <dt className="text-sm font-semibold text-[#354c54]">{term}</dt>
                  <dd className="text-sm leading-6 text-[#637178]">{meaning}</dd>
                </div>
              ))}
            </dl>
            {glossaryData.legal_aid_resources.length > 0 && (
              <div className="mt-5">
                <h3 className="text-sm font-bold text-[#354c54]">Legal aid resources</h3>
                <ul className="mt-2 flex flex-wrap gap-x-6 gap-y-2">
                  {glossaryData.legal_aid_resources.map((resource) => (
                    <li key={resource.url}>
                      <a href={resource.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm font-semibold text-[#1d5c55] hover:underline">
                        {resource.name} <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <p className="mt-4 text-xs leading-5 text-[#718087]">{glossaryData.disclaimer}</p>
          </>
        )}
      </section>
    </div>
  );
};
