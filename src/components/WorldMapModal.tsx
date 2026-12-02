import React, { useEffect, useRef, useState } from 'react';
import { Minus, Plus, RotateCcw, X } from 'lucide-react';
import { REGION_LIST, WORLD_BOUNDARY } from '../game/data/locations';
import { TerraSaveData } from '../game/types/game';
import { groundHeightAt, WATER_LEVEL } from '../game/world/terrain';

interface Props {
  save: TerraSaveData;
  playerPos: { x: number; z: number; yaw: number };
  onClose: () => void;
}

export const WorldMapModal: React.FC<Props> = ({ save, playerPos, onClose }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ active: boolean; lx: number; ly: number }>({
    active: false,
    lx: 0,
    ly: 0,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 540;
    const img = ctx.createImageData(size, size);
    const data = img.data;

    for (let py = 0; py < size; py++) {
      const wz = ((py / size) - 0.5) * (WORLD_BOUNDARY * 2.1);
      for (let px = 0; px < size; px++) {
        const wx = ((px / size) - 0.5) * (WORLD_BOUNDARY * 2.1);
        const h = groundHeightAt(wx, wz);

        // Check if inside any discovered region or near player
        let discovered = Math.hypot(wx - playerPos.x, wz - playerPos.z) < 28;
        if (!discovered) {
          for (const reg of REGION_LIST) {
            if (
              save.discoveredLocations.includes(reg.id) &&
              Math.hypot(wx - reg.center[0], wz - reg.center[1]) < reg.radius + 14
            ) {
              discovered = true;
              break;
            }
          }
        }

        let r = 18;
        let g = 24;
        let b = 32;
        if (h < WATER_LEVEL) {
          r = 22;
          g = 112;
          b = 175;
        } else if (h > 11) {
          r = 104;
          g = 115;
          b = 128;
        } else if (h > 5.5) {
          r = 72;
          g = 102;
          b = 76;
        } else {
          r = 52;
          g = 104;
          b = 64;
        }

        if (!discovered) {
          r = Math.round(r * 0.35 + 10);
          g = Math.round(g * 0.35 + 14);
          b = Math.round(b * 0.35 + 20);
        }

        const idx = (py * size + px) * 4;
        data[idx] = r;
        data[idx + 1] = g;
        data[idx + 2] = b;
        data[idx + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
  }, [save.discoveredLocations, playerPos.x, playerPos.z]);

  const toMapPct = (wx: number, wz: number) => ({
    left: `${((wx / (WORLD_BOUNDARY * 2.1)) + 0.5) * 100}%`,
    top: `${((wz / (WORLD_BOUNDARY * 2.1)) + 0.5) * 100}%`,
  });

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-3 sm:p-6 bg-black/75">
      <div className="w-full max-w-4xl bg-[#11171E] border border-white/15 rounded-2xl shadow-2xl flex flex-col max-h-[92vh]">
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 border-b border-white/10">
          <div>
            <h2 className="font-display font-bold text-xl text-white">
              The Green Valley — Survey Map
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Discovered {save.discoveredLocations.length} / {REGION_LIST.length} Regions · Drag to pan, zoom to inspect landmarks
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setZoom((z) => Math.min(2.6, +(z + 0.3).toFixed(1)))}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
              title="Zoom In"
            >
              <Plus className="w-4 h-4" />
            </button>
            <button
              onClick={() => setZoom((z) => Math.max(0.8, +(z - 0.3).toFixed(1)))}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
              title="Zoom Out"
            >
              <Minus className="w-4 h-4" />
            </button>
            <button
              onClick={() => {
                setZoom(1);
                setPan({ x: 0, y: 0 });
              }}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
              title="Reset View"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
              title="Close Map"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 flex-1 overflow-hidden">
          <div
            className="lg:col-span-3 relative bg-[#090D12] overflow-hidden flex items-center justify-center cursor-grab active:cursor-grabbing min-h-[340px]"
            onMouseDown={(e) => {
              dragRef.current = { active: true, lx: e.clientX, ly: e.clientY };
            }}
            onMouseMove={(e) => {
              if (!dragRef.current.active) return;
              const dx = e.clientX - dragRef.current.lx;
              const dy = e.clientY - dragRef.current.ly;
              dragRef.current.lx = e.clientX;
              dragRef.current.ly = e.clientY;
              setPan((p) => ({
                x: Math.max(-240, Math.min(240, p.x + dx)),
                y: Math.max(-240, Math.min(240, p.y + dy)),
              }));
            }}
            onMouseUp={() => {
              dragRef.current.active = false;
            }}
            onMouseLeave={() => {
              dragRef.current.active = false;
            }}
          >
            <div
              className="relative w-[480px] h-[480px] max-w-full aspect-square shrink-0"
              style={{
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                transition: dragRef.current.active ? 'none' : 'transform 120ms ease-out',
              }}
            >
              <canvas
                ref={canvasRef}
                width={540}
                height={540}
                className="w-full h-full rounded-xl border border-white/15"
              />

              {/* Region Markers */}
              {REGION_LIST.map((reg) => {
                const known = save.discoveredLocations.includes(reg.id);
                const pos = toMapPct(reg.center[0], reg.center[1]);
                return (
                  <div
                    key={reg.id}
                    className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none text-center"
                    style={pos}
                  >
                    <div
                      className="text-[11px] font-semibold px-2 py-0.5 rounded bg-[#0B1015]/85 border whitespace-nowrap"
                      style={{
                        borderColor: known ? reg.color : 'rgba(148,163,184,0.3)',
                        color: known ? '#F8FAFC' : '#94A3B8',
                      }}
                    >
                      {known ? reg.name : 'Uncharted Sector'}
                    </div>
                  </div>
                );
              })}

              {/* Placed Buildings */}
              {save.buildings.map((b) => {
                const pos = toMapPct(b.position[0], b.position[2]);
                return (
                  <div
                    key={b.id}
                    title={b.type}
                    className="absolute -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 bg-teal-400 border border-slate-950 rotate-45"
                    style={pos}
                  />
                );
              })}

              {/* Player Position Marker */}
              <div
                className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none"
                style={toMapPct(playerPos.x, playerPos.z)}
              >
                <div
                  className="w-4 h-4 bg-amber-400 border-2 border-slate-950 rounded-full shadow-md"
                  title="You"
                />
              </div>
            </div>
          </div>

          {/* Map Legend */}
          <div className="border-t lg:border-t-0 lg:border-l border-white/10 p-4 bg-[#0D1218] overflow-y-auto terra-scroll space-y-4 text-xs">
            <div>
              <h3 className="font-display font-semibold text-sm text-white mb-2">Legend</h3>
              <div className="space-y-1.5 text-slate-300">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-amber-400 inline-block" />
                  <span>Your Position ({Math.round(playerPos.x)}, {Math.round(playerPos.z)})</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 bg-teal-400 rotate-45 inline-block" />
                  <span>Placed Structures ({save.buildings.length})</span>
                </div>
              </div>
            </div>

            <div>
              <h3 className="font-display font-semibold text-sm text-white mb-2">Valley Regions</h3>
              <div className="space-y-2">
                {REGION_LIST.map((reg) => {
                  const known = save.discoveredLocations.includes(reg.id);
                  return (
                    <div
                      key={reg.id}
                      className="p-2.5 rounded-lg bg-slate-900/80 border border-white/8"
                    >
                      <div className="font-semibold" style={{ color: known ? reg.color : '#64748B' }}>
                        {known ? reg.name : 'Undiscovered Region'}
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        {known ? reg.subtitle : 'Explore the valley to chart this sector.'}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
