import React from 'react';
import { X, FileText, Download, ShieldCheck, Copy, Check } from 'lucide-react';
import { DocumentItem } from '../../types';

interface Props {
  document: DocumentItem | null;
  onClose: () => void;
}

export const DocumentViewer: React.FC<Props> = ({ document, onClose }) => {
  const [copied, setCopied] = React.useState(false);

  if (!document) return null;

  const copyHash = () => {
    navigator.clipboard.writeText(document.file_hash);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-3xl w-full max-h-[85vh] flex flex-col overflow-hidden border border-slate-200">
        
        {/* Modal Header */}
        <div className="p-4 border-b border-slate-200 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-sky-100 text-sky-700 rounded-lg">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-slate-900 truncate max-w-md">{document.title}</h3>
              <p className="text-xs text-slate-500">{document.file_name} &bull; {document.classification}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-4">
          
          {/* Metadata Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
              <span className="text-slate-500 block">File Size</span>
              <span className="font-semibold text-slate-800">{(document.file_size / 1024).toFixed(1)} KB</span>
            </div>
            <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
              <span className="text-slate-500 block">File Format</span>
              <span className="font-semibold text-slate-800 uppercase">{document.file_type.split('/')[1] || 'PDF'}</span>
            </div>
            <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
              <span className="text-slate-500 block">Page Count</span>
              <span className="font-semibold text-slate-800">{document.page_count} Pages</span>
            </div>
            <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
              <span className="text-slate-500 block">OCR Processed</span>
              <span className="font-semibold text-slate-800">{document.is_ocr ? 'Yes (Scanned)' : 'Direct Vector Text'}</span>
            </div>
          </div>

          {/* Cryptographic SHA-256 Digest */}
          <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 truncate pr-2">
              <ShieldCheck className="w-4 h-4 text-teal-600 shrink-0" />
              <span className="text-slate-500 shrink-0">SHA-256 Digest:</span>
              <span className="font-mono text-slate-700 truncate">{document.file_hash}</span>
            </div>
            <button
              onClick={copyHash}
              className="text-slate-500 hover:text-slate-800 p-1 rounded hover:bg-slate-200 transition shrink-0"
              title="Copy cryptographic hash"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
            </button>
          </div>

          {/* Extracted Text Content */}
          <div>
            <h4 className="font-bold text-xs text-slate-700 uppercase tracking-wider mb-2">
              Extracted Legal Text & Pleadings
            </h4>
            <div className="bg-slate-900 text-slate-200 p-4 rounded-lg font-mono text-xs leading-relaxed max-h-60 overflow-y-auto whitespace-pre-wrap selection:bg-sky-700">
              {document.extracted_text || 'No machine-readable text stream extracted from this document.'}
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
          <span className="text-xs text-slate-500">
            Uploaded on {new Date(document.created_at).toLocaleString()}
          </span>
          <div className="flex items-center gap-2">
            <a
              href={`/api/documents/${document.id}/download`}
              target="_blank"
              rel="noreferrer"
              className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white font-semibold text-xs flex items-center gap-1.5 transition shadow-sm"
            >
              <Download className="w-3.5 h-3.5" /> Download Certified File
            </a>
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-200 font-semibold text-xs transition"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
