import React, { useState, useEffect, useRef } from 'react';
import {
  Clock,
  Minus,
  Copy,
  AlertCircle,
  MoreVertical,
  ArrowLeft,
  Maximize2,
} from 'lucide-react';
import type { BoxSize, CalculationResult } from '../types';

export const HoursCalculator: React.FC = () => {
  // Extension window state: minimized or expanded
  const [isMinimized, setIsMinimized] = useState(false);

  // Box size state: small | medium | large
  const [boxSize, setBoxSize] = useState<BoxSize>('small');

  // Toggle view state: false = Calculator View, true = Settings View inside box
  const [isSettingsView, setIsSettingsView] = useState(false);

  // Initial position centered or near top-left
  const [position, setPosition] = useState<{ x: number; y: number }>({ x: 30, y: 30 });
  const [isDragging, setIsDragging] = useState(false);

  const dragRef = useRef<{
    startX: number;
    startY: number;
    posX: number;
    posY: number;
    hasMoved: boolean;
  }>({
    startX: 0,
    startY: 0,
    posX: 30,
    posY: 30,
    hasMoved: false,
  });

  const rafRef = useRef<number | null>(null);

  // Input & automatic live calculation state
  const [rawInput, setRawInput] = useState('51');
  const [errorMsg, setErrorMsg] = useState<'none' | 'invalid' | 'negative'>('none');
  const [currentResult, setCurrentResult] = useState<CalculationResult | null>(null);

  // Copy toast state
  const [copiedStatus, setCopiedStatus] = useState(false);

  // Size Configuration Mapping for Responsive Scaling
  const cfg = {
    small: {
      width: 'w-[230px]',
      headerH: 'h-9',
      headerPx: 'px-2.5',
      titleText: 'text-xs',
      dotsIcon: 'w-3.5 h-3.5',
      clockIcon: 'w-3.5 h-3.5',
      minBtn: 'w-5 h-5',
      minIcon: 'w-3 h-3',
      mainP: 'p-2.5 space-y-2',
      label: 'text-[10px]',
      inputH: 'h-8 text-xs px-2',
      resultP: 'p-2',
      resultTag: 'text-[8px]',
      resultVal: 'text-xs',
      copyIcon: 'w-3 h-3',
      toastTag: 'text-[8px] top-1 right-1 px-1',
      emptyP: 'py-3 text-[10px]',
    },
    medium: {
      width: 'w-[300px]',
      headerH: 'h-10',
      headerPx: 'px-3.5',
      titleText: 'text-sm',
      dotsIcon: 'w-4 h-4',
      clockIcon: 'w-4 h-4',
      minBtn: 'w-6 h-6',
      minIcon: 'w-3.5 h-3.5',
      mainP: 'p-3.5 space-y-3',
      label: 'text-[11px]',
      inputH: 'h-9 text-xs px-2.5',
      resultP: 'p-3',
      resultTag: 'text-[9px]',
      resultVal: 'text-sm',
      copyIcon: 'w-3.5 h-3.5',
      toastTag: 'text-[9px] top-1.5 right-2 px-1',
      emptyP: 'py-4 text-[11px]',
    },
    large: {
      width: 'w-[380px]',
      headerH: 'h-11',
      headerPx: 'px-4',
      titleText: 'text-base',
      dotsIcon: 'w-4 h-4',
      clockIcon: 'w-5 h-5',
      minBtn: 'w-7 h-7',
      minIcon: 'w-4 h-4',
      mainP: 'p-5 space-y-4',
      label: 'text-xs',
      inputH: 'h-11 text-sm px-3',
      resultP: 'p-4',
      resultTag: 'text-[10px]',
      resultVal: 'text-lg',
      copyIcon: 'w-4 h-4',
      toastTag: 'text-[10px] top-2 right-2.5 px-1.5 py-0.5',
      emptyP: 'py-6 text-xs',
    },
  }[boxSize];

  // Keep window inside visible bounds on resize
  useEffect(() => {
    const handleResize = () => {
      setPosition((prev) => ({
        x: Math.min(prev.x, Math.max(10, window.innerWidth - 80)),
        y: Math.min(prev.y, Math.max(10, window.innerHeight - 80)),
      }));
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Live Automatic Calculation whenever rawInput changes
  useEffect(() => {
    const trimmed = rawInput.trim();

    if (trimmed === '') {
      setErrorMsg('none');
      setCurrentResult(null);
      return;
    }

    const hoursVal = Number(trimmed);

    if (isNaN(hoursVal)) {
      setErrorMsg('invalid');
      setCurrentResult(null);
      return;
    }

    if (hoursVal < 0) {
      setErrorMsg('negative');
      setCurrentResult(null);
      return;
    }

    setErrorMsg('none');

    const totalMinutes = Math.round(hoursVal * 60);
    const days = Math.floor(totalMinutes / (24 * 60));
    const remainingMinutesTotal = totalMinutes % (24 * 60);
    const hours = Math.floor(remainingMinutesTotal / 60);
    const minutes = remainingMinutesTotal % 60;

    const formattedHours = hours.toString().padStart(2, '0');
    let resStr = `${days} Day${days !== 1 ? 's' : ''} + ${formattedHours} Hour${hours !== 1 ? 's' : ''}`;

    if (minutes > 0) {
      const formattedMins = minutes.toString().padStart(2, '0');
      resStr += ` + ${formattedMins} Min${minutes !== 1 ? 's' : ''}`;
    }

    setCurrentResult({ days, hours, minutes, formatted: resStr });
  }, [rawInput]);

  const handleCopyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopiedStatus(true);
      setTimeout(() => setCopiedStatus(false), 2000);
    });
  };

  // High-performance RAF drag handlers for smooth movement
  const handlePointerDown = (e: React.PointerEvent) => {
    setIsDragging(true);
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      posX: position.x,
      posY: position.y,
      hasMoved: false,
    };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDragging) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;

    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
      dragRef.current.hasMoved = true;
    }

    const newX = Math.max(10, Math.min(window.innerWidth - 50, dragRef.current.posX + dx));
    const newY = Math.max(10, Math.min(window.innerHeight - 50, dragRef.current.posY + dy));

    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
    }

    rafRef.current = requestAnimationFrame(() => {
      setPosition({ x: newX, y: newY });
    });
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    setIsDragging(false);
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
    }
    try {
      (e.target as HTMLElement).releasePointerCapture(e.pointerId);
    } catch (err) {
      // Ignore
    }
  };

  return (
    <div className="relative min-h-screen w-full bg-slate-100 text-slate-800 font-sans overflow-hidden select-none">
      {/* MINIMIZED FLOATING EXTENSION ICON */}
      {isMinimized ? (
        <div
          style={{
            transform: `translate3d(${position.x}px, ${position.y}px, 0)`,
          }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          className="fixed top-0 left-0 z-[10000] cursor-grab active:cursor-grabbing touch-none group"
        >
          <div
            onClick={() => {
              if (!dragRef.current.hasMoved) {
                setIsMinimized(false);
              }
            }}
            className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#0052CC] hover:bg-[#0040A2] text-white flex items-center justify-center shadow-lg border border-white/80 transition-transform hover:scale-110 active:scale-95 cursor-pointer"
            title="Click to open sbandapa"
          >
            <Clock className="w-5 h-5 sm:w-6 sm:h-6 text-white" />

            {/* Hover Tooltip */}
            <div className="absolute top-12 left-1/2 -translate-x-1/2 whitespace-nowrap bg-slate-900 text-white text-[10px] sm:text-xs font-['Space_Grotesk'] font-bold px-2 py-0.5 rounded shadow-xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
              sbandapa
            </div>
          </div>
        </div>
      ) : (
        /* EXPANDED DRAGGABLE DIALOGUE BOX */
        <div
          style={{
            transform: `translate3d(${position.x}px, ${position.y}px, 0)`,
          }}
          className={`fixed top-0 left-0 z-[10000] ${cfg.width} bg-[#F9F9F9] border border-[#C3C6D6] rounded-xl shadow-2xl overflow-hidden flex flex-col ${
            isDragging ? 'shadow-2xl scale-[1.01]' : 'transition-all duration-200'
          }`}
        >
          {/* Header Bar */}
          <header
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            className={`bg-[#0052CC] flex justify-between items-center ${cfg.headerH} ${cfg.headerPx} w-full shrink-0 select-none cursor-grab active:cursor-grabbing border-b border-blue-600/50 touch-none rounded-t-xl`}
          >
            {/* Dots Icon + Clock + Name 'sbandapa' */}
            <div className="flex items-center gap-1.5 min-w-0 shrink">
              {/* 3 DOTS MENU BUTTON BEFORE NAME - REPLACES CONTENT INSIDE BOX */}
              <button
                type="button"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  setIsSettingsView(!isSettingsView);
                }}
                className={`p-1 rounded-md text-white/80 hover:text-white hover:bg-white/20 transition-all focus:outline-none flex items-center justify-center ${
                  isSettingsView ? 'bg-white/30 text-white ring-1 ring-white/50' : ''
                }`}
                title={isSettingsView ? 'Back to Calculator' : 'Click to change Box Size'}
              >
                <MoreVertical className={cfg.dotsIcon} />
              </button>

              <Clock className={`text-white ${cfg.clockIcon} fill-white shrink-0`} />

              {/* Header Name: sbandapa */}
              <h1 className={`font-['Space_Grotesk'] font-bold ${cfg.titleText} text-white tracking-wider lowercase truncate`}>
                sbandapa
              </h1>
            </div>

            {/* Minimize Button */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsMinimized(true);
              }}
              className={`${cfg.minBtn} flex items-center justify-center rounded-full text-white hover:bg-white/15 transition-colors focus:outline-none shrink-0`}
              title="Minimize into icon"
            >
              <Minus className={cfg.minIcon} />
            </button>
          </header>

          {/* Dialogue Box Main Body */}
          <main className={`${cfg.mainP} bg-[#F9F9F9] text-slate-900 rounded-b-xl`}>
            {isSettingsView ? (
              /* SIZE SETTINGS VIEW - S M L BUTTONS ONLY */
              <div className="space-y-3 py-1 animate-in fade-in duration-200">
                <div className="flex items-center justify-between pb-1.5 border-b border-slate-200">
                  <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1">
                    <Maximize2 className="w-3.5 h-3.5 text-[#0052CC]" /> Select Size
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsSettingsView(false)}
                    className="text-[10px] text-[#0052CC] hover:underline font-semibold flex items-center gap-0.5"
                  >
                    <ArrowLeft className="w-3 h-3" /> Back
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { id: 'small', label: 'S' },
                      { id: 'medium', label: 'M' },
                      { id: 'large', label: 'L' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setBoxSize(opt.id);
                        setIsSettingsView(false);
                      }}
                      className={`h-11 rounded-lg border text-sm font-bold flex items-center justify-center transition-all ${
                        boxSize === opt.id
                          ? 'border-[#0052CC] bg-[#0052CC] text-white shadow-xs'
                          : 'border-slate-300 bg-white text-slate-700 hover:border-[#0052CC] hover:bg-blue-50'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              /* CALCULATOR VIEW */
              <div className="space-y-2.5">
                {/* Hours Input Field */}
                <div className="space-y-1">
                  <label
                    htmlFor="hours-input"
                    className={`block ${cfg.label} font-semibold text-[#434654]`}
                  >
                    Hours
                  </label>

                  <div className="relative w-full">
                    <input
                      id="hours-input"
                      type="text"
                      value={rawInput}
                      onChange={(e) => setRawInput(e.target.value)}
                      placeholder="e.g., 51"
                      className={`w-full ${cfg.inputH} rounded-lg border ${
                        errorMsg !== 'none'
                          ? 'border-red-500 focus:ring-1 focus:ring-red-500'
                          : 'border-[#C3C6D6] focus:border-[#0052CC] focus:ring-1 focus:ring-[#0052CC]'
                      } font-normal outline-none bg-white text-slate-900 transition-all`}
                    />
                  </div>

                  {/* Validation Feedback */}
                  {errorMsg === 'invalid' && (
                    <div className="mt-1 text-[10px] text-red-600 font-semibold flex items-center gap-1">
                      <AlertCircle className="w-3 h-3 shrink-0" />
                      Invalid Hours
                    </div>
                  )}
                  {errorMsg === 'negative' && (
                    <div className="mt-1 text-[10px] text-red-600 font-semibold flex items-center gap-1">
                      <AlertCircle className="w-3 h-3 shrink-0" />
                      Hours cannot be negative
                    </div>
                  )}
                </div>

                {/* Calculation Result */}
                {currentResult ? (
                  <div className="animate-in fade-in slide-in-from-bottom-2 duration-200 pt-0.5">
                    <div className={`bg-[#E8E8E8] rounded-lg ${cfg.resultP} border border-[#C3C6D6] flex flex-col items-center relative`}>
                      <span className={`${cfg.resultTag} font-bold text-[#434654] uppercase tracking-widest mb-0.5`}>
                        Result
                      </span>
                      <div className="flex items-center justify-center gap-1.5 w-full">
                        <div className={`${cfg.resultVal} font-bold text-[#0052CC] text-center leading-tight truncate`}>
                          {currentResult.formatted}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCopyToClipboard(currentResult.formatted)}
                          className="p-1 rounded-full hover:bg-white/60 text-[#434654] transition-colors shrink-0"
                          title="Copy result"
                        >
                          <Copy className={cfg.copyIcon} />
                        </button>
                      </div>

                      {/* Copy Toast Notification */}
                      {copiedStatus && (
                        <div className={`absolute ${cfg.toastTag} text-[#0052CC] font-bold tracking-wider bg-blue-100 rounded shadow-xs`}>
                          COPIED!
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className={`${cfg.emptyP} text-center text-[#737685] italic`}>
                    Type hours above to calculate automatically
                  </div>
                )}
              </div>
            )}
          </main>
        </div>
      )}
    </div>
  );
};
