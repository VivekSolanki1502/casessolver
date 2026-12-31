import React, { useState } from 'react';
import { Share2, AlertTriangle, CheckCircle, Info, Filter, ArrowUpRight } from 'lucide-react';
import { EvidenceGraphData, GraphNode } from '../../types';

interface Props {
  graphData: EvidenceGraphData;
}

export const EvidenceGraph: React.FC<Props> = ({ graphData }) => {
  const [selectedNode, setSelectedNode] = useState<GraphNode | null>(
    graphData.nodes.length > 0 ? graphData.nodes[0] : null
  );
  const [filterType, setFilterType] = useState<string>('all');

  const nodes = graphData.nodes || [];
  const links = graphData.links || [];

  const filteredNodes = nodes.filter((n) => {
    if (filterType === 'all') return true;
    return n.type === filterType;
  });

  // Calculate coordinates in a circular/radial layout for interactive SVG visualization
  const width = 640;
  const height = 480;
  const centerX = width / 2;
  const centerY = height / 2;

  const nodeCoords: Record<string, { x: number; y: number }> = {};
  filteredNodes.forEach((node, idx) => {
    if (node.type === 'case_root') {
      nodeCoords[node.id] = { x: centerX, y: centerY };
    } else {
      const angle = (idx / (filteredNodes.length || 1)) * 2 * Math.PI;
      const radius = node.type === 'claim' ? 120 : 180;
      nodeCoords[node.id] = {
        x: centerX + radius * Math.cos(angle),
        y: centerY + radius * Math.sin(angle),
      };
    }
  });

  const filterOptions = [
    { value: 'all', label: `All (${nodes.length})` },
    { value: 'claim', label: 'Claims' },
    { value: 'party', label: 'Parties' },
    { value: 'document', label: 'Documents' },
    { value: 'evidence', label: 'Evidence' },
    { value: 'event', label: 'Events' },
    { value: 'legal_source', label: 'Legal sources' },
    { value: 'ai_finding', label: 'AI findings' },
    { value: 'judgment', label: 'Judgments' },
  ];

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Header and stats */}
      <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-[#fafaf6]">
        <div>
          <div className="flex items-center gap-2">
            <Share2 className="w-4 h-4 text-sky-600" />
            <h3 className="font-bold text-sm text-slate-900">Case Intelligence Relationship Graph</h3>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Case records, parties, claims, documents, evidence, legal sources, court events, judgments, and unverified AI findings.
          </p>
        </div>

        {/* Node Filter */}
        <div className="flex flex-wrap items-center gap-1.5 bg-slate-200 p-1 rounded-lg text-xs font-medium">
          {filterOptions.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={filterType === option.value}
              onClick={() => setFilterType(option.value)}
              className={`px-2.5 py-1 rounded transition ${filterType === option.value ? 'bg-sky-700 text-white shadow-xs font-semibold' : 'text-slate-600'}`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3">
        {/* SVG Interactive Canvas */}
        <div className="lg:col-span-2 flex min-w-0 flex-col items-center justify-center bg-[#eef0ec] p-3 sm:p-4">
          <svg role="group" aria-label="Interactive evidence relationship diagram" viewBox={`0 0 ${width} ${height}`} className="block h-auto max-h-[480px] w-full">
            {/* Draw Links */}
            {links.map((link, idx) => {
              const src = nodeCoords[link.source];
              const tgt = nodeCoords[link.target];
              if (!src || !tgt) return null;

              const isContradiction = link.type === 'contradicts';
              const isReassessment = link.type === 'needs_reassessment';
              const strokeColor = isContradiction ? '#a14e49' : isReassessment ? '#a06f32' : link.type === 'supports' ? '#4d7259' : '#74838b';

              return (
                <g key={`link-${idx}`}>
                  <line
                    x1={src.x}
                    y1={src.y}
                    x2={tgt.x}
                    y2={tgt.y}
                    stroke={strokeColor}
                    strokeWidth={isContradiction ? 2.5 : 1.5}
                    strokeDasharray={isContradiction || isReassessment ? '4 3' : undefined}
                    opacity={0.8}
                  />
                  {/* Link Label Midpoint */}
                  <text
                    x={(src.x + tgt.x) / 2}
                    y={(src.y + tgt.y) / 2 - 4}
                    fill={isContradiction ? '#934a45' : isReassessment ? '#875f28' : '#637178'}
                    fontSize="9"
                    textAnchor="middle"
                    className="font-medium select-none"
                  >
                    {link.label}
                  </text>
                </g>
              );
            })}

            {/* Draw Nodes */}
            {filteredNodes.map((node) => {
              const coords = nodeCoords[node.id];
              if (!coords) return null;

              const isSelected = selectedNode?.id === node.id;
              const radius = node.type === 'case_root' ? 24 : node.type === 'claim' ? 18 : 14;

              return (
                <g
                  key={node.id}
                  onClick={() => setSelectedNode(node)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault();
                      setSelectedNode(node);
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  aria-label={`Inspect ${node.type.replace('_', ' ')}: ${node.label}`}
                  className="cursor-pointer"
                >
                  {/* Selection Ring */}
                  {isSelected && (
                    <circle
                      cx={coords.x}
                      cy={coords.y}
                      r={radius + 6}
                      fill="none"
                      stroke="#19343d"
                      strokeWidth="2"
                    />
                  )}

                  {/* Node Circle */}
                  <circle
                    cx={coords.x}
                    cy={coords.y}
                    r={radius}
                    fill={node.color || '#0284c7'}
                    stroke="#ffffff"
                    strokeWidth="2"
                    opacity={0.95}
                  />

                  {/* Node Label Text */}
                  <text
                    x={coords.x}
                    y={coords.y + radius + 12}
                    fill="#354c54"
                    fontSize="10"
                    fontWeight="600"
                    textAnchor="middle"
                    className="select-none pointer-events-none drop-shadow"
                  >
                    {node.label}
                  </text>
                </g>
              );
            })}
          </svg>

          <div className="flex w-full flex-wrap gap-x-5 gap-y-2 border-t border-[#d9ddd7] pt-3 text-[11px] text-[#52656c]">
            <strong className="text-[#354c54]">Relationship key</strong>
            <span className="inline-flex items-center gap-1.5"><span className="h-0.5 w-3 bg-[#4d7259]" />Supports</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-0.5 w-3 border-t border-dashed border-[#a14e49]" />Contradicts</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-0.5 w-3 border-t border-dashed border-[#a06f32]" />Needs reassessment</span>
            <span className="inline-flex items-center gap-1.5"><span className="h-0.5 w-3 bg-[#74838b]" />Related</span>
          </div>
        </div>

        {/* Selected Node Details Panel */}
        <div className="flex flex-col justify-between border-t border-slate-200 bg-[#fafaf6] p-5 lg:border-l lg:border-t-0">
          <div>
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">
              Selected Node Inspector
            </div>

            {selectedNode ? (
              <div className="space-y-4 mt-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className="w-3 h-3 rounded-full"
                      style={{ backgroundColor: selectedNode.color }}
                    ></span>
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                      {selectedNode.type.replace('_', ' ')}
                    </span>
                    {selectedNode.party && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-200 font-semibold text-slate-700 capitalize">
                        {selectedNode.party}
                      </span>
                    )}
                  </div>
                  <h4 className="font-bold text-base text-slate-900 mt-1">{selectedNode.label}</h4>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{selectedNode.title}</p>
                </div>

                <div className="space-y-2 border-y border-slate-200 py-3 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-500">Node Identifier:</span>
                    <span className="font-mono font-semibold text-slate-800">{selectedNode.id}</span>
                  </div>
                  {selectedNode.category && (
                    <div className="flex justify-between">
                      <span className="text-slate-500">Evidence Class:</span>
                      <span className="font-semibold text-slate-800">{selectedNode.category}</span>
                    </div>
                  )}
                  {selectedNode.status && (
                    <div className="flex justify-between gap-3">
                      <span className="text-slate-500">Record status:</span>
                      <span className="text-right font-semibold text-slate-800">{selectedNode.status}</span>
                    </div>
                  )}
                  {selectedNode.verification_status && (
                    <div className="flex justify-between gap-3">
                      <span className="text-slate-500">Source verification:</span>
                      <span className="text-right font-semibold text-amber-700">{selectedNode.verification_status}</span>
                    </div>
                  )}
                  {selectedNode.model_version && (
                    <div className="flex justify-between gap-3">
                      <span className="text-slate-500">Analysis provenance:</span>
                      <span className="text-right font-semibold text-slate-800">{selectedNode.model_version}</span>
                    </div>
                  )}
                  {selectedNode.source_url && (
                    <a
                      href={selectedNode.source_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-sky-700 hover:underline"
                    >
                      Open linked source
                    </a>
                  )}
                  {selectedNode.hash_verified && (
                    <div className="flex justify-between text-teal-700">
                      <span>Cryptographic Integrity:</span>
                      <span className="font-semibold">SHA-256 Passed &check;</span>
                    </div>
                  )}
                </div>

                {/* Direct relationships connected to this node */}
                <div>
                  <h5 className="font-semibold text-xs text-slate-800 mb-2">Connected Edges</h5>
                  <div className="space-y-1.5">
                    {links
                      .filter((l) => l.source === selectedNode.id || l.target === selectedNode.id)
                      .map((l, i) => (
                        <div
                          key={i}
                          className={`p-2 rounded text-xs flex items-center justify-between border ${
                            l.type === 'contradicts'
                              ? 'bg-rose-50 border-rose-200 text-rose-800'
                              : l.type === 'supports'
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                              : 'bg-white border-slate-200 text-slate-700'
                          }`}
                        >
                          <span className="font-medium">{l.label}</span>
                          <span className="text-[10px] uppercase font-bold px-1.5 py-0.5 rounded bg-white/70">
                            {l.type}
                          </span>
                        </div>
                      ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-12 text-slate-400 text-xs">
                Click any graph node to inspect evidentiary connections.
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-slate-200 text-[11px] text-slate-500 leading-normal">
            <strong>Advisory Note:</strong> AI inferred connections are probabilistic suggestions. Presiding judges retain full authority to evaluate evidentiary admissibility and weight.
          </div>
        </div>
      </div>
    </div>
  );
};
