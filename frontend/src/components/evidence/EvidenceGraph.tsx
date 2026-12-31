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

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      {/* Header and stats */}
      <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50">
        <div>
          <div className="flex items-center gap-2">
            <Share2 className="w-4 h-4 text-sky-600" />
            <h3 className="font-bold text-sm text-slate-900">Interactive Evidence Relationship Graph</h3>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Cross-verifiable semantic links connecting claims, documentary exhibits, witnesses, and identified contradictions.
          </p>
        </div>

        {/* Node Filter */}
        <div className="flex items-center gap-1.5 bg-slate-200 p-1 rounded-lg text-xs font-medium">
          <button
            onClick={() => setFilterType('all')}
            className={`px-2.5 py-1 rounded transition ${filterType === 'all' ? 'bg-white text-slate-900 shadow-xs font-semibold' : 'text-slate-600'}`}
          >
            All Entities ({nodes.length})
          </button>
          <button
            onClick={() => setFilterType('claim')}
            className={`px-2.5 py-1 rounded transition ${filterType === 'claim' ? 'bg-sky-600 text-white shadow-xs font-semibold' : 'text-slate-600'}`}
          >
            Claims
          </button>
          <button
            onClick={() => setFilterType('evidence')}
            className={`px-2.5 py-1 rounded transition ${filterType === 'evidence' ? 'bg-emerald-600 text-white shadow-xs font-semibold' : 'text-slate-600'}`}
          >
            Exhibits
          </button>
          <button
            onClick={() => setFilterType('witness')}
            className={`px-2.5 py-1 rounded transition ${filterType === 'witness' ? 'bg-purple-600 text-white shadow-xs font-semibold' : 'text-slate-600'}`}
          >
            Witnesses
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3">
        {/* SVG Interactive Canvas */}
        <div className="lg:col-span-2 p-4 flex items-center justify-center bg-slate-950 relative min-h-[460px]">
          <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full max-h-[460px]">
            {/* Draw Links */}
            {links.map((link, idx) => {
              const src = nodeCoords[link.source];
              const tgt = nodeCoords[link.target];
              if (!src || !tgt) return null;

              const isContradiction = link.type === 'contradicts';
              const strokeColor = isContradiction ? '#ef4444' : link.type === 'supports' ? '#10b981' : '#64748b';

              return (
                <g key={`link-${idx}`}>
                  <line
                    x1={src.x}
                    y1={src.y}
                    x2={tgt.x}
                    y2={tgt.y}
                    stroke={strokeColor}
                    strokeWidth={isContradiction ? 2.5 : 1.5}
                    strokeDasharray={isContradiction ? '4 3' : undefined}
                    opacity={0.8}
                  />
                  {/* Link Label Midpoint */}
                  <text
                    x={(src.x + tgt.x) / 2}
                    y={(src.y + tgt.y) / 2 - 4}
                    fill={isContradiction ? '#f87171' : '#94a3b8'}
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
                  className="cursor-pointer transition-transform hover:scale-105"
                >
                  {/* Selection Ring */}
                  {isSelected && (
                    <circle
                      cx={coords.x}
                      cy={coords.y}
                      r={radius + 6}
                      fill="none"
                      stroke="#38bdf8"
                      strokeWidth="2.5"
                      strokeDasharray="4 2"
                      className="animate-spin"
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
                    fill="#e2e8f0"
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

          {/* Graph Legend Overlay */}
          <div className="absolute bottom-3 left-3 bg-slate-900/90 backdrop-blur-xs border border-slate-700 p-2.5 rounded-lg text-[10px] text-slate-300 space-y-1">
            <div className="font-semibold text-slate-100 uppercase tracking-wider mb-1">Graph Legend</div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-0.5 bg-emerald-400"></span>
              <span>Supports / Corroborates</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-0.5 bg-red-400 border-t border-dashed border-red-400"></span>
              <span>Direct Factual Contradiction</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-0.5 bg-slate-400"></span>
              <span>Procedural Relation</span>
            </div>
          </div>
        </div>

        {/* Selected Node Details Panel */}
        <div className="p-5 border-t lg:border-t-0 lg:border-l border-slate-200 bg-slate-50 flex flex-col justify-between">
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

                <div className="p-3 bg-white rounded-lg border border-slate-200 text-xs space-y-2">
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
