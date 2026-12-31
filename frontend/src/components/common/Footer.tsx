import React from 'react';
import { ExternalLink, Scale } from 'lucide-react';

export const Footer: React.FC = () => (
  <footer className="border-t border-[#dedfd9] bg-[#fafaf6] py-5 text-xs text-[#637178]">
    <div className="mx-auto flex max-w-[1600px] flex-col gap-3 px-4 sm:px-6 md:flex-row md:items-center md:justify-between">
      <div className="flex items-center gap-2">
        <Scale className="h-4 w-4 shrink-0 text-[#28766d]" />
        <span><strong className="text-[#19343d]">NyayaFlow</strong> · Legal intelligence with human judicial authority.</span>
      </div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <a href="https://nalsa.gov.in" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:text-[#1d5c55]">
          NALSA legal aid <ExternalLink className="h-3 w-3" />
        </a>
        <a href="https://ecourts.gov.in" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:text-[#1d5c55]">
          eCourts portal <ExternalLink className="h-3 w-3" />
        </a>
        <span>AI assists; judges decide.</span>
      </div>
    </div>
  </footer>
);
