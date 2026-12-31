import React from 'react';
import { ShieldCheck, ExternalLink } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-slate-900 border-t border-slate-800 text-slate-400 py-6 text-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-4">
        
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-sky-400" />
          <span>
            <strong className="text-white">NyayaFlow</strong> &bull; AI-Powered Judicial Case Management & Decision Support Platform.
          </span>
        </div>

        <div className="flex items-center gap-6">
          <a
            href="https://nalsa.gov.in"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-white flex items-center gap-1 transition"
          >
            NALSA Legal Aid <ExternalLink className="w-3 h-3" />
          </a>
          <a
            href="https://ecourts.gov.in"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-white flex items-center gap-1 transition"
          >
            eCourts Portal <ExternalLink className="w-3 h-3" />
          </a>
          <span className="text-slate-500">v1.0.0 (Secure Judicial Edition)</span>
        </div>

      </div>
    </footer>
  );
};
