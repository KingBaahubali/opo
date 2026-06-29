import React, { useState, useEffect, useMemo } from 'react';
import { Plus, History, Pill, LayoutDashboard, Edit2, X, Check, AlertCircle, TrendingUp, TrendingDown, Calendar, Timer, Trash2, Download, User, LogOut, Loader2 } from 'lucide-react';
import { AuthProvider, useAuth } from './AuthContext';
// import { db } from './firebase';
// import { doc, getDoc, setDoc, onSnapshot } from 'firebase/firestore';
import { BarChart, Bar, XAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { haptics } from './haptics';

const STORAGE_KEY_LOGS = 'opioid_tracker_logs';
const STORAGE_KEY_INVENTORY = 'opioid_tracker_inventory';

const THEME = {
  bg: 'bg-zinc-950', card: 'bg-zinc-900', text: 'text-zinc-100', textDim: 'text-zinc-400',
  accent: 'bg-emerald-800', accentHover: 'hover:bg-emerald-700', accentText: 'text-emerald-500',
  danger: 'text-red-500', success: 'text-emerald-400', border: 'border-zinc-800'
};

const formatDate = (dateString) => {
  const date = new Date(dateString);
  return new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: 'numeric', hour12: true }).format(date);
};

const getDayName = (dateString) => {
  const date = new Date(dateString);
  return new Intl.DateTimeFormat('en-US', { weekday: 'short' }).format(date);
};

const toDateTimeLocal = (date) => {
  const d = new Date(date);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
};

const Navbar = ({ activeTab, setActiveTab, showInstall, onInstall }) => {
  const navItems = [
    { id: 'track', icon: Plus, label: 'Track' },
    { id: 'inventory', icon: Pill, label: 'Inventory' },
    { id: 'stats', icon: LayoutDashboard, label: 'Stats' },
  ];
  return (
    <div className="fixed bottom-0 left-0 right-0 bg-zinc-950/90 backdrop-blur-md pb-6 pt-2 px-6 flex justify-between items-center z-50 border-t border-emerald-900/30" style={{ boxShadow: '0 -10px 30px rgba(0,0,0,0.8)' }}>
      {navItems.map((item) => {
        const isActive = activeTab === item.id;
        return (
          <button key={item.id} onClick={() => setActiveTab(item.id)} className={`relative flex flex-col items-center justify-center w-16 h-14 rounded-xl transition-all duration-300 ${isActive ? 'text-emerald-400' : 'text-zinc-500 hover:text-zinc-400'}`}>
            {isActive && (
              <div className="absolute inset-0 bg-emerald-500/10 rounded-xl" style={{ boxShadow: 'inset 0 0 10px rgba(0,255,170,0.1)' }} />
            )}
            <item.icon size={isActive ? 26 : 24} strokeWidth={isActive ? 2.5 : 2} className={isActive ? 'led-glow-primary' : ''} style={{ filter: isActive ? 'drop-shadow(0 0 5px rgba(16,185,129,0.5))' : 'none' }} />
            <span className={`text-[10px] mt-1 font-bold uppercase tracking-wider ${isActive ? 'led-glow-primary' : ''}`}>{item.label}</span>
          </button>
        );
      })}
      {showInstall && (
        <button onClick={onInstall} className={`flex flex-col items-center justify-center w-16 h-14 rounded-xl transition-all duration-200 text-zinc-500 hover:text-zinc-400 animate-pulse`}>
          <Download size={24} strokeWidth={2} />
          <span className="text-[10px] mt-1 font-bold uppercase tracking-wider">Install</span>
        </button>
      )}
    </div>
  );
};

const TrackView = ({ inventory, onLogDose, lastLogDate }) => {
  const [dose, setDose] = useState('');
  const [logTime, setLogTime] = useState('');
  const [isConfirming, setIsConfirming] = useState(false);
  const [error, setError] = useState(null);
  const [timeSince, setTimeSince] = useState('');
  const [isSlammed, setIsSlammed] = useState(false);

  // ── Timer logic (LCD Format) ──
  useEffect(() => {
    if (!lastLogDate) { setTimeSince('NO DATA'); return; }
    const updateTimer = () => {
      const now = new Date();
      const last = new Date(lastLogDate);
      const diffMs = now - last;
      if (diffMs < 0) { setTimeSince('00:00'); return; }
      const hours = Math.floor(diffMs / (1000 * 60 * 60));
      const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
      
      const hh = hours.toString().padStart(2, '0');
      const mm = minutes.toString().padStart(2, '0');
      setTimeSince(`${hh}:${mm}`);
    };
    updateTimer();
    const interval = setInterval(updateTimer, 60000);
    return () => clearInterval(interval);
  }, [lastLogDate]);

  const handleInitialClick = () => {
    setIsConfirming(true);
    setError(null);
    setLogTime(toDateTimeLocal(new Date()));
  };

  const handleConfirm = () => {
    const amount = parseInt(dose);
    if (!amount || amount <= 0) { setError("Please enter a valid amount"); return; }
    if (amount > inventory) { setError(`Insufficient inventory. You only have ${inventory}mg.`); return; }
    const dateObj = new Date(logTime);
    onLogDose(amount, dateObj.toISOString());
    setDose('');
    setIsConfirming(false);
  };

  // ── Arcade button press ──
  const handleArcadePress = () => {
    haptics.tick();
    setIsSlammed(true);
    setTimeout(() => {
      setIsSlammed(false);
      handleInitialClick();
    }, 450);
  };

  const inventoryDanger = inventory < 100;

  return (
    <div className="relative flex flex-col items-center justify-center h-full overflow-hidden">

      {/* ── Layer 1: Ambient Background Orbs ── */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none" aria-hidden="true">
        <div
          className="track-ambient-orb absolute w-[500px] h-[500px] rounded-full opacity-[0.12]"
          style={{
            background: 'radial-gradient(circle, #10b981 0%, transparent 70%)',
            top: '-15%', left: '-20%',
            animation: 'ambient-drift 60s ease-in-out infinite',
          }}
        />
        <div
          className="track-ambient-orb absolute w-[400px] h-[400px] rounded-full opacity-[0.08]"
          style={{
            background: 'radial-gradient(circle, #0d9488 0%, transparent 70%)',
            bottom: '-10%', right: '-15%',
            animation: 'ambient-drift 50s ease-in-out infinite reverse',
          }}
        />
        <div
          className="track-ambient-orb absolute w-[300px] h-[300px] rounded-full opacity-[0.06]"
          style={{
            background: 'radial-gradient(circle, #6d28d9 0%, transparent 70%)',
            top: '40%', left: '50%',
            animation: 'ambient-drift 45s ease-in-out infinite 5s',
          }}
        />
      </div>

      {/* ── Layer 2: LED Scoreboard (Timer + Inventory) ── */}
      <div className="absolute top-8 w-[calc(100%-2rem)] max-w-sm z-10 flex flex-col items-center">
        
        {/* Scoreboard Bezel */}
        <div className="w-full bg-[#0a0a0c] border-2 border-zinc-800 rounded-xl p-4 shadow-[0_10px_30px_rgba(0,0,0,0.8),inset_0_2px_10px_rgba(0,0,0,1)] relative overflow-hidden">
          
          <div className="flex justify-between items-center relative z-10">
            {/* Left: Time Elapsed */}
            <div className="flex flex-col items-center flex-1 border-r border-zinc-800/50 pr-2">
              <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-[0.2em] mb-1">Time Elapsed</span>
              <span className="font-lcd text-4xl led-glow-primary text-emerald-400 tracking-wider">
                {timeSince}
              </span>
            </div>

            {/* Right: Current Inventory */}
            <div className="flex flex-col items-center flex-1 pl-2">
              <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-[0.2em] mb-1">Stock (mg)</span>
              <span className={`font-lcd text-4xl tracking-wider ${inventoryDanger ? 'led-glow-danger text-red-400' : 'led-glow-primary text-emerald-400'}`}>
                {inventory}
              </span>
            </div>
          </div>
          
          {/* Inner glass reflection */}
          <div className="absolute top-0 left-0 right-0 h-1/2 bg-gradient-to-b from-white/5 to-transparent pointer-events-none rounded-t-xl" />
        </div>

        {/* ── Marquee Ticker ── */}
        <div className="mt-8 w-[85%] bg-[#050505] border border-zinc-800/80 rounded-md py-1.5 px-3 flex items-center overflow-hidden shadow-[inset_0_0_10px_rgba(0,0,0,0.8)]">
          <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse mr-3 shadow-[0_0_5px_#ff4444]" />
          <div className="flex-1 whitespace-nowrap overflow-hidden relative">
             <div className="inline-block animate-[shimmer_12s_linear_infinite] font-led text-[11px] text-emerald-500 tracking-widest uppercase" style={{ textShadow: '0 0 5px rgba(16, 185, 129, 0.8)' }}>
               SYSTEM READY &nbsp;&bull;&nbsp; LAST DOSE: {lastLogDate ? formatDate(lastLogDate).toUpperCase() : 'NONE'} &nbsp;&bull;&nbsp; STANDBY
             </div>
          </div>
        </div>
      </div>

      {/* ── Layer 3: Arcade Button / Confirm Modal ── */}
      <div className="relative w-full max-w-xs flex flex-col items-center justify-center flex-1 min-h-[300px] z-10">
        {!isConfirming ? (
          <div className="relative flex justify-center items-center mt-10">

            {/* Outer Casino Base */}
            <div 
              className="absolute w-64 h-64 rounded-full"
              style={{
                background: 'linear-gradient(145deg, #1a1a1a, #0d0d0d)',
                boxShadow: '20px 20px 60px #030305, -20px -20px 60px #07070b, inset 0 4px 10px rgba(255,255,255,0.1), inset 0 -4px 10px rgba(0,0,0,0.8)',
                border: '2px solid #2a2a2a'
              }}
              aria-hidden="true"
            />

            {/* Inner Bezel (Deep recess) */}
            <div 
              className="absolute w-56 h-56 rounded-full"
              style={{
                background: '#050505',
                boxShadow: 'inset 0 10px 20px rgba(0,0,0,0.9), inset 0 -2px 5px rgba(255,255,255,0.05)',
                border: '4px solid #151515'
              }}
              aria-hidden="true"
            />

            {/* The actual glossy plastic dome button */}
            <button
              onClick={handleArcadePress}
              disabled={isSlammed}
              className="relative w-48 h-48 rounded-full text-white flex flex-col items-center justify-center select-none z-10 cursor-pointer overflow-hidden transition-all duration-75"
              style={{
                background: 'radial-gradient(circle at 50% 20%, #4affc2, #00d285 40%, #008a55 80%, #004d2f)',
                boxShadow: isSlammed 
                  ? 'inset 0 5px 15px rgba(0,0,0,0.6), 0 0 20px rgba(0, 255, 170, 0.8), inset 0 0 30px rgba(255,255,255,0.5)' 
                  : 'inset 0 -15px 25px rgba(0,0,0,0.5), inset 0 15px 25px rgba(255,255,255,0.4), 0 15px 25px rgba(0,0,0,0.6)',
                transform: isSlammed ? 'translateY(8px) scale(0.96)' : 'translateY(-4px) scale(1)',
                animation: !isSlammed ? 'casino-idle-pulse 2s infinite' : 'casino-flash 0.15s 3',
              }}
              aria-label="Log dose"
            >
              {/* Ultra glossy plastic reflection */}
              <div 
                className="absolute top-2 left-1/2 -translate-x-1/2 w-32 h-16 rounded-full pointer-events-none"
                style={{
                  background: 'linear-gradient(to bottom, rgba(255,255,255,0.8) 0%, rgba(255,255,255,0) 100%)',
                  filter: 'blur(2px)'
                }}
                aria-hidden="true"
              />

              {/* Second lower reflection */}
              <div 
                className="absolute bottom-4 left-1/2 -translate-x-1/2 w-40 h-6 rounded-[100%] pointer-events-none"
                style={{
                  background: 'radial-gradient(ellipse at center, rgba(255,255,255,0.3) 0%, transparent 70%)',
                }}
                aria-hidden="true"
              />
              
              {/* Text */}
              <div className="relative z-10 flex flex-col items-center mt-2 pointer-events-none">
                <span className="font-black text-2xl tracking-[0.1em] uppercase text-emerald-950" style={{
                  textShadow: '0 1px 1px rgba(255,255,255,0.6)',
                }}>LOG</span>
                <span className="font-black text-3xl tracking-[0.1em] uppercase text-emerald-950" style={{
                  textShadow: '0 1px 1px rgba(255,255,255,0.6)',
                  lineHeight: '1'
                }}>DOSE</span>
              </div>
            </button>
          </div>
        ) : (
          /* ── Confirm Modal (glass-upgraded, logic unchanged) ── */
          <div className="relative w-full max-w-xs track-glass p-6 rounded-3xl shadow-2xl flex flex-col items-center space-y-4 z-10" style={{ borderTop: '1px solid rgba(0,255,170,0.1)' }}>
            <h3 className="text-lg font-semibold text-white tracking-wide">Log Dose</h3>
            <div className="space-y-1 w-full">
              <label className="text-[10px] text-zinc-500 ml-1 uppercase tracking-wider">Amount</label>
              <div className="flex items-center space-x-2 w-full">
                <input
                  type="number"
                  value={dose}
                  onChange={(e) => { setDose(e.target.value); setError(null); }}
                  placeholder="mg"
                  autoFocus
                  className={`w-full bg-zinc-950/60 border ${
                    error ? 'border-red-500/60' : 'border-zinc-800'
                  } rounded-xl px-4 py-3 text-2xl text-center font-bold font-mono text-white focus:outline-none focus:border-emerald-600/50 focus:shadow-[0_2px_12px_rgba(0,255,170,0.1)] transition-all`}
                />
              </div>
            </div>
            <div className="space-y-1 w-full">
              <label className="text-[10px] text-zinc-500 ml-1 uppercase tracking-wider">Time</label>
              <input
                type="datetime-local"
                value={logTime}
                onChange={(e) => setLogTime(e.target.value)}
                className="w-full bg-zinc-950/60 border border-zinc-800 rounded-xl px-4 py-2 text-sm text-zinc-300 focus:outline-none focus:border-emerald-600/50 focus:shadow-[0_2px_12px_rgba(0,255,170,0.1)] transition-all [color-scheme:dark]"
              />
            </div>
            {error && (
              <div className="flex items-center text-red-400 text-xs space-x-1.5 bg-red-900/20 px-3 py-2 rounded-lg w-full">
                <AlertCircle size={12} /><span>{error}</span>
              </div>
            )}
            <div className="flex space-x-3 w-full pt-2">
              <button onClick={() => setIsConfirming(false)} className="flex-1 py-3 rounded-xl bg-zinc-800/60 text-zinc-400 font-medium hover:bg-zinc-700/60 transition-colors">Cancel</button>
              <button onClick={handleConfirm} className="flex-1 py-3 rounded-xl bg-emerald-800 text-white font-bold hover:bg-emerald-700 transition-colors">Confirm</button>
            </div>
            <div className="flex space-x-2 mt-2 w-full justify-center">
              {[50, 100, 200].map(amt => (
                <button
                  key={amt}
                  onClick={() => setDose(amt.toString())}
                  className="px-3 py-1 rounded-full bg-zinc-800/50 text-xs text-zinc-400 hover:bg-zinc-700/50 border border-zinc-700/50 font-mono transition-colors"
                >
                  {amt}mg
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

const InventoryView = ({ inventory, onUpdateInventory }) => {
  const [manualAmount, setManualAmount] = useState('');

  const handleAdd = (amount) => { onUpdateInventory(amount); };

  return (
    <div className="flex flex-col h-full p-6 space-y-6 overflow-y-auto pb-24 animate-in slide-in-from-right-10 duration-300">
      <h1 className="text-2xl font-bold text-white uppercase tracking-widest font-lcd led-glow-primary">Ammunition</h1>
      
      {/* Fuel Gauge */}
      <div className="bg-[#0a0a0c] border-2 border-zinc-800 p-6 rounded-2xl flex flex-col relative overflow-hidden shadow-[inset_0_2px_10px_rgba(0,0,0,1)]">
        <div className="flex justify-between items-end mb-4 z-10">
          <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-[0.2em]">Fuel Level</p>
          <div className="flex items-baseline space-x-1">
            <span className={`font-lcd text-4xl tracking-wider ${inventory > 500 ? 'led-glow-primary text-emerald-400' : 'led-glow-danger text-red-400'}`}>{inventory}</span>
            <span className="text-xs font-bold text-zinc-600 uppercase">mg</span>
          </div>
        </div>
        
        {/* Progress Bar Container */}
        <div className="h-4 w-full bg-zinc-950 rounded-full overflow-hidden border border-zinc-800 z-10 relative shadow-[inset_0_2px_5px_rgba(0,0,0,0.8)]">
          <div 
            className={`h-full transition-all duration-1000 ${inventory > 500 ? 'bg-emerald-500 shadow-[0_0_10px_#10b981]' : 'bg-red-500 shadow-[0_0_10px_#ef4444]'}`}
            style={{ width: `${Math.min((inventory / 2000) * 100, 100)}%` }} 
          />
          {/* Tick marks overlay */}
          <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0IiBoZWlnaHQ9IjE2Ij48cmVjdCB3aWR0aD0iMSIgaGVpZ2h0PSIxNiIgZmlsbD0icmdiYSgwLDAsMCwwLjUpIi8+PC9zdmc+')] opacity-50" />
        </div>
        {/* Inner glass reflection */}
        <div className="absolute top-0 left-0 right-0 h-1/2 bg-gradient-to-b from-white/5 to-transparent pointer-events-none rounded-t-2xl" />
      </div>

      <div className="space-y-4">
        <h3 className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">Insert Cartridge</h3>
        {[
          { mg: 750, label: "50mg Strip", desc: "Total 750mg" },
          { mg: 1000, label: "100mg Strip", desc: "Total 1000mg" }
        ].map((strip, idx) => (
          <div key={idx} className="w-full bg-[#050508] border border-zinc-800 p-4 rounded-xl flex items-center justify-between hover:border-emerald-700/50 transition-all group relative overflow-hidden">
            <div className="absolute top-0 bottom-0 left-0 w-1 bg-zinc-800 group-hover:bg-emerald-500 transition-colors shadow-[0_0_10px_#10b981_inset]" />
            <div className="flex items-center space-x-4 flex-1 pl-2">
              <button onClick={() => handleAdd(strip.mg)} className="bg-zinc-900 p-2 rounded-lg group-hover:bg-zinc-800 transition-colors border border-zinc-800 group-hover:border-emerald-500/30">
                <Plus size={20} className="text-emerald-500 group-hover:drop-shadow-[0_0_5px_rgba(16,185,129,0.8)]" />
              </button>
              <div className="text-left">
                <p className="font-bold text-white uppercase tracking-wider text-sm">{strip.label}</p>
                <p className="text-[10px] font-led text-zinc-500 uppercase">{strip.desc}</p>
              </div>
            </div>
            <div className="flex flex-col items-end">
              <span className="text-emerald-500 font-lcd text-xl led-glow-primary">+{strip.mg}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="space-y-4 pt-4 border-t border-zinc-800/50">
        <h3 className="text-[10px] font-bold uppercase tracking-wider text-zinc-500">Manual Override</h3>
        <div className="flex space-x-2">
          <button onClick={() => { if (manualAmount) { handleAdd(-parseInt(manualAmount)); setManualAmount(''); } }} className="bg-black text-red-500 px-5 rounded-xl font-bold uppercase tracking-wider text-xs hover:bg-red-950 transition-all border border-red-900/50">SUB</button>
          <div className="flex-1 space-y-1">
            <input type="number" value={manualAmount} onChange={(e) => setManualAmount(e.target.value)} placeholder="0" className="w-full bg-[#050508] border border-zinc-800 rounded-xl px-4 py-3 text-emerald-400 font-lcd text-xl focus:outline-none focus:border-emerald-700 shadow-[inset_0_2px_5px_rgba(0,0,0,0.5)] placeholder:text-zinc-700 text-center" />
          </div>
          <button onClick={() => { if (manualAmount) { handleAdd(parseInt(manualAmount)); setManualAmount(''); } }} className="bg-zinc-800 text-white px-5 rounded-xl font-bold uppercase tracking-wider text-xs hover:bg-emerald-700 hover:text-emerald-100 hover:shadow-[0_0_15px_#10b981] transition-all border border-zinc-700">ADD</button>
        </div>
      </div>
    </div>
  );
};

const StatsView = ({ logs, onEditLog, onDeleteLog }) => {
  const [editingId, setEditingId] = useState(null);
  const [editAmount, setEditAmount] = useState('');
  const [editDate, setEditDate] = useState('');
  const [timeRange, setTimeRange] = useState('daily'); // 'daily' or 'weekly'

  const { chartData, totalSum, dailyAverage, trend, todayUsage } = useMemo(() => {
    let groupedData = [];
    let totalMg = 0;
    
    if (timeRange === 'daily') {
      const last7Days = [...Array(7)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - i); return d.toISOString().split('T')[0]; }).reverse();
      groupedData = last7Days.map(dateStr => {
        const daysLogs = logs.filter(log => log.date && log.date.startsWith(dateStr));
        const dayTotal = daysLogs.reduce((sum, log) => sum + log.amount, 0);
        totalMg += dayTotal;
        return { name: getDayName(dateStr), fullDate: dateStr, amount: dayTotal };
      });
    } else {
      const today = new Date();
      // Start of current week (Monday)
      const day = today.getDay();
      const diff = today.getDate() - day + (day === 0 ? -6 : 1);
      const startOfWeek = new Date(today.setDate(diff));
      startOfWeek.setHours(0,0,0,0);
      
      const last4Weeks = [...Array(4)].map((_, i) => {
        const d = new Date(startOfWeek);
        d.setDate(d.getDate() - (i * 7));
        return d;
      }).reverse();

      groupedData = last4Weeks.map((weekStart, idx) => {
        const weekEnd = new Date(weekStart);
        weekEnd.setDate(weekEnd.getDate() + 6);
        weekEnd.setHours(23,59,59,999);
        
        const weekLogs = logs.filter(log => {
          const lDate = new Date(log.date);
          return lDate >= weekStart && lDate <= weekEnd;
        });
        const weekTotal = weekLogs.reduce((sum, log) => sum + log.amount, 0);
        totalMg += weekTotal;
        const shortFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });
        return { 
          name: `W${4-idx}`, 
          fullDate: `${shortFormat.format(weekStart)} - ${shortFormat.format(weekEnd)}`, 
          amount: weekTotal 
        };
      });
    }

    const daysDivisor = timeRange === 'daily' ? 7 : (4 * 7);
    const avg = logs.length > 0 ? (totalMg / daysDivisor) : 0;
    const todayStr = new Date().toISOString().split('T')[0];
    const todayUsage = logs.filter(l => l.date && l.date.startsWith(todayStr)).reduce((s, l) => s + l.amount, 0);
    const trendDirection = todayUsage <= avg ? 'down' : 'up';
    return { chartData: groupedData, totalSum: Math.round(totalMg), dailyAverage: Math.round(avg), trend: trendDirection, todayUsage };
  }, [logs, timeRange]);

  const sortedLogs = [...logs].sort((a, b) => new Date(b.date) - new Date(a.date));
  const startEdit = (log) => { setEditingId(log.id); setEditAmount(log.amount); setEditDate(toDateTimeLocal(log.date)); };
  const saveEdit = (log) => { const newDateObj = new Date(editDate); onEditLog(log.id, parseInt(editAmount), log.amount, newDateObj.toISOString()); setEditingId(null); };

  return (
    <div className="flex flex-col h-full p-6 space-y-6 overflow-y-auto pb-24 animate-in slide-in-from-right-10 duration-300">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-emerald-500 uppercase tracking-widest font-lcd led-glow-primary">Telemetry Data</h1>
        <div className="flex bg-[#050508] border border-zinc-800 p-1 rounded-lg">
          <button onClick={() => setTimeRange('daily')} className={`px-3 py-1 text-[10px] font-bold uppercase tracking-widest rounded transition-colors ${timeRange === 'daily' ? 'bg-emerald-900/50 text-emerald-400 border border-emerald-800' : 'text-zinc-500'}`}>Daily</button>
          <button onClick={() => setTimeRange('weekly')} className={`px-3 py-1 text-[10px] font-bold uppercase tracking-widest rounded transition-colors ${timeRange === 'weekly' ? 'bg-emerald-900/50 text-emerald-400 border border-emerald-800' : 'text-zinc-500'}`}>Weekly</button>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-[#050508] border-2 border-zinc-800 p-4 rounded-xl flex flex-col justify-between shadow-[inset_0_0_10px_rgba(0,255,170,0.05)]">
          <div className="flex items-start justify-between mb-2"><span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Today</span>{trend === 'down' ? (<TrendingDown size={16} className="text-emerald-500 led-glow-primary" />) : (<TrendingUp size={16} className="text-red-500 led-glow-danger" />)}</div>
          <div><div className="flex items-baseline space-x-1"><span className="text-3xl font-lcd tracking-wider text-emerald-400 led-glow-primary">{todayUsage}</span><span className="text-xs font-bold text-zinc-600 uppercase">mg</span></div><p className={`text-[9px] font-mono uppercase tracking-widest mt-1 ${trend === 'down' ? 'text-emerald-500' : 'text-red-500'}`}>{trend === 'down' ? 'Optimal' : 'Warning'}</p></div>
        </div>
        <div className="bg-[#050508] border-2 border-zinc-800 p-4 rounded-xl flex flex-col justify-between shadow-[inset_0_0_10px_rgba(0,255,170,0.05)]">
          <div className="flex items-start justify-between mb-2"><span className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">{timeRange === 'daily' ? '7-Day Sum' : '4-Week Sum'}</span><History size={16} className="text-zinc-500" /></div>
          <div><span className="text-3xl font-lcd tracking-wider text-white drop-shadow-[0_0_5px_rgba(255,255,255,0.5)]">{totalSum}</span><span className="text-xs font-bold text-zinc-600 uppercase ml-1">mg</span><p className="text-[9px] font-mono text-zinc-500 uppercase tracking-widest mt-1">Avg: {dailyAverage}mg/d</p></div>
        </div>
      </div>
      <div className="bg-[#0a0a0c] border border-zinc-800 p-4 rounded-2xl h-56 flex flex-col relative overflow-hidden shadow-[inset_0_0_20px_rgba(0,255,170,0.05)]">
        <div className="flex items-center space-x-2 mb-4 relative z-10"><TrendingUp size={16} className="text-emerald-500 led-glow-primary" /><span className="text-[10px] font-bold uppercase tracking-widest text-emerald-500 led-glow-primary">Usage Trend ({timeRange === 'daily' ? '7D' : '4W'})</span></div>
        <div className="flex-1 min-h-0 w-full relative z-10">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <XAxis dataKey="name" tick={{ fill: '#71717a', fontSize: 10, fontFamily: '"Share Tech Mono", monospace' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ backgroundColor: '#050508', borderColor: '#10b981', borderRadius: '4px', color: '#10b981', fontFamily: '"Share Tech Mono", monospace', boxShadow: '0 0 10px rgba(16,185,129,0.3)' }} itemStyle={{ color: '#10b981' }} cursor={{ fill: '#10b981', opacity: 0.1 }} />
              <Bar dataKey="amount" radius={[2, 2, 0, 0]}>
                {chartData.map((entry, index) => {
                   const threshold = timeRange === 'daily' ? dailyAverage : dailyAverage * 7;
                   const isHigh = entry.amount > threshold;
                   return <Cell key={`cell-${index}`} fill={isHigh ? '#ff4444' : '#00ffaa'} style={{ filter: `drop-shadow(0 0 5px ${isHigh ? '#ff4444' : '#00ffaa'})` }} />;
                })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        {/* Subtle scanline over chart */}
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0IiBoZWlnaHQ9IjE2Ij48cmVjdCB3aWR0aD0iMSIgaGVpZ2h0PSIxNiIgZmlsbD0icmdiYSgwLDAsMCwwLjMpIi8+PC9zdmc+')] pointer-events-none opacity-50 z-20" />
      </div>
      <div className="space-y-4">
        <h3 className="text-[10px] font-bold uppercase tracking-widest text-emerald-500 led-glow-primary flex items-center space-x-2"><History size={16} /><span>System Logs</span></h3>
        {sortedLogs.length === 0 ? (<div className="text-center py-10 font-led text-zinc-500 text-xs tracking-widest">NO LOGS FOUND.</div>) : (
          <div className="space-y-6">
            {Object.entries(sortedLogs.reduce((acc, log) => {
              const date = new Date(log.date);
              const today = new Date();
              const yesterday = new Date(today); yesterday.setDate(yesterday.getDate() - 1);
              let dateKey = date.toLocaleDateString();
              let displayDate = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(date);
              if (date.toDateString() === today.toDateString()) displayDate = 'TODAY';
              else if (date.toDateString() === yesterday.toDateString()) displayDate = 'YESTERDAY';
              displayDate = displayDate.toUpperCase();
              if (!acc[displayDate]) acc[displayDate] = [];
              acc[displayDate].push(log);
              return acc;
            }, {})).map(([dateLabel, dayLogs]) => (
              <div key={dateLabel} className="space-y-2 font-led">
                <h4 className="text-[10px] font-bold text-zinc-500 tracking-widest sticky top-0 bg-zinc-950/90 backdrop-blur-sm py-2 z-10 border-b border-zinc-800">{dateLabel}</h4>
                <div className="space-y-2">
                  {dayLogs.map(log => (
                    <div key={log.id} className="bg-[#050508] border border-zinc-800/80 p-3 rounded-lg flex flex-col space-y-2 group hover:border-emerald-900 transition-colors">
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          {editingId === log.id ? (
                            <div className="space-y-2">
                              <div className="flex items-center space-x-2"><span className="text-[10px] text-zinc-500 w-12 tracking-widest">DOSE:</span><input type="number" value={editAmount} onChange={(e) => setEditAmount(e.target.value)} className="bg-black border border-zinc-700 rounded w-24 px-2 py-1 text-emerald-400 font-lcd focus:border-emerald-500 outline-none" autoFocus /><span className="text-zinc-500 text-[10px]">mg</span></div>
                              <div className="flex items-center space-x-2"><span className="text-[10px] text-zinc-500 w-12 tracking-widest">TIME:</span><input type="datetime-local" value={editDate} onChange={(e) => setEditDate(e.target.value)} className="bg-black border border-zinc-700 rounded px-2 py-1 text-xs text-emerald-400 font-led focus:border-emerald-500 outline-none [color-scheme:dark]" /></div>
                            </div>
                          ) : (
                            <div className="flex justify-between items-center w-full pr-4">
                              <div className="flex items-end space-x-3">
                                <span className="text-emerald-400 text-lg led-glow-primary tracking-wider">{log.amount}mg</span>
                                <div className="text-[10px] text-zinc-500 flex items-center mb-1 tracking-widest"><Timer size={10} className="mr-1" />{formatDate(log.date).toUpperCase()}</div>
                              </div>
                            </div>
                          )}
                        </div>
                        <div className="flex space-x-1 self-start">
                          {editingId === log.id ? (
                            <><button onClick={() => saveEdit(log)} className="p-2 text-emerald-500 hover:bg-zinc-800 rounded-lg"><Check size={16} /></button><button onClick={() => setEditingId(null)} className="p-2 text-red-400 hover:bg-zinc-800 rounded-lg"><X size={16} /></button></>
                          ) : (
                            <><button onClick={() => startEdit(log)} className="p-2 text-zinc-600 hover:text-emerald-400 hover:bg-zinc-900 rounded-lg transition-colors"><Edit2 size={14} /></button><button onClick={() => onDeleteLog(log.id, log.amount)} className="p-2 text-zinc-600 hover:text-red-400 hover:bg-zinc-900 rounded-lg transition-colors"><Trash2 size={14} /></button></>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

const ProfileView = ({ inventory, logs, isPremium, onSubscribe }) => {
  const { currentUser, login, signup, logout } = useAuth();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    try {
      if (isLogin) {
        await login(email, password);
      } else {
        await signup(email, password);
      }
    } catch (err) {
      setError(err.message.replace('Firebase: ', ''));
    }
    setIsLoading(false);
  }

  return (
    <div className="flex flex-col h-full p-6 space-y-6 overflow-y-auto pb-24 animate-in slide-in-from-right-10 duration-300">
      <h1 className="text-2xl font-bold text-emerald-500 uppercase tracking-widest font-lcd led-glow-primary">Operator Card</h1>

      {!currentUser ? (
        <div className="bg-[#050508] border-2 border-zinc-800 p-6 rounded-2xl space-y-4 shadow-[inset_0_0_15px_rgba(0,255,170,0.05)] relative overflow-hidden">
          <div className="absolute top-0 left-0 right-0 h-1 bg-zinc-800" />
          <div className="text-center space-y-2 relative z-10">
            <h2 className="text-xl font-lcd tracking-widest text-emerald-400 led-glow-primary">{isLogin ? 'SYSTEM LOGIN' : 'NEW OPERATOR REGISTRATION'}</h2>
            <p className="text-[10px] font-led text-zinc-500 uppercase tracking-widest">Authenticate to synchronize local databanks.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4 relative z-10">
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest ml-1">Transmission Address</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full bg-black border border-zinc-800 rounded-xl px-4 py-3 text-emerald-400 font-lcd focus:outline-none focus:border-emerald-500 shadow-[inset_0_2px_5px_rgba(0,0,0,0.5)] placeholder:text-zinc-800" required />
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest ml-1">Security Key</label>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full bg-black border border-zinc-800 rounded-xl px-4 py-3 text-emerald-400 font-lcd focus:outline-none focus:border-emerald-500 shadow-[inset_0_2px_5px_rgba(0,0,0,0.5)] placeholder:text-zinc-800" required />
            </div>

            {error && (<div className="flex items-center text-red-500 text-[10px] uppercase font-led space-x-1 bg-red-950/50 p-2 rounded-lg border border-red-900/50"><AlertCircle size={12} /><span>{error}</span></div>)}

            <button disabled={isLoading} type="submit" className="w-full py-3 rounded-xl bg-zinc-800 text-white font-bold uppercase tracking-widest text-sm hover:bg-emerald-700 hover:text-emerald-100 hover:shadow-[0_0_15px_#10b981] transition-all border border-zinc-700 flex justify-center items-center">
              {isLoading ? <Loader2 className="animate-spin text-emerald-500" /> : (isLogin ? 'AUTHENTICATE' : 'INITIALIZE')}
            </button>
          </form>

          <div className="text-center relative z-10">
            <button onClick={() => setIsLogin(!isLogin)} className="text-[10px] font-led text-zinc-500 uppercase tracking-widest hover:text-emerald-400 transition-colors">
              {isLogin ? "> NO CREDENTIALS? INITIALIZE <" : "> EXISTING OPERATOR? AUTHENTICATE <"}
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="bg-[#050508] border-2 border-emerald-900/50 p-6 rounded-2xl flex items-center space-x-4 shadow-[inset_0_0_20px_rgba(0,255,170,0.1),0_0_10px_rgba(0,255,170,0.05)] relative overflow-hidden">
            <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-gradient-to-l from-emerald-900/20 to-transparent pointer-events-none" />
            <div className="p-3 bg-emerald-900/30 rounded-xl text-emerald-400 border border-emerald-800/50"><User size={24} className="led-glow-primary" /></div>
            <div className="overflow-hidden">
              <p className="text-[10px] font-bold text-emerald-500/70 uppercase tracking-widest">Active Identity</p>
              <p className="text-emerald-400 font-lcd text-lg truncate led-glow-primary tracking-wider">{currentUser.email}</p>
            </div>
          </div>

          <div className="bg-[#0a0a0c] border border-zinc-800 p-6 rounded-2xl space-y-4 shadow-[inset_0_2px_10px_rgba(0,0,0,1)]">
            <div className="flex items-center justify-between">
              <h3 className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Cloud Uplink</h3>
              <span className="text-[10px] px-2 py-1 bg-emerald-950/50 text-emerald-500 border border-emerald-900/50 rounded flex items-center space-x-1 uppercase font-led tracking-widest"><Check size={10} /><span>Connected</span></span>
            </div>
            <p className="text-[10px] font-led text-zinc-600 uppercase tracking-widest">Telemetry data actively synchronizing to secure server.</p>
          </div>

          <div className="bg-[#0a0a0c] border border-zinc-800 p-6 rounded-2xl space-y-4 shadow-[inset_0_2px_10px_rgba(0,0,0,1)] relative overflow-hidden">
            <div className="flex items-center justify-between relative z-10">
              <h3 className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest">Clearance Level</h3>
              {isPremium ? (
                <span className="text-[10px] px-2 py-1 bg-emerald-950/50 text-emerald-500 border border-emerald-900/50 rounded flex items-center space-x-1 uppercase font-led tracking-widest shadow-[0_0_10px_#10b981_inset]"><Check size={10} /><span>Premium</span></span>
              ) : (
                <span className="text-[10px] px-2 py-1 bg-black text-zinc-500 border border-zinc-800 rounded uppercase font-led tracking-widest">Standard</span>
              )}
            </div>
            {isPremium ? (
              <p className="text-[10px] font-led text-zinc-600 uppercase tracking-widest relative z-10">All systems unlocked. Ad-free transmission active.</p>
            ) : (
              <div className="space-y-4 relative z-10">
                <p className="text-[10px] font-led text-zinc-600 uppercase tracking-widest">Upgrade clearance for ad-free telemetry transmission.</p>
                <button onClick={onSubscribe} className="w-full py-3 rounded-xl bg-zinc-800 text-white font-bold uppercase tracking-widest text-xs hover:bg-emerald-700 hover:text-emerald-100 hover:shadow-[0_0_15px_#10b981] transition-all border border-zinc-700 flex justify-center items-center">
                  UPGRADE ACCESS [$2/M]
                </button>
              </div>
            )}
          </div>

          <button onClick={() => logout()} className="w-full py-3 rounded-xl bg-black text-red-500 border border-red-900/50 font-bold uppercase tracking-widest text-xs hover:bg-red-950 transition-colors flex justify-center items-center space-x-2 shadow-[inset_0_0_10px_rgba(220,38,38,0.1)]">
            <LogOut size={16} /><span>SEVER CONNECTION</span>
          </button>
        </div>
      )}
    </div>
  );
};

function AppContent() {
  const [activeTab, setActiveTab] = useState('track');
  const [logs, setLogs] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEY_LOGS);
    return saved ? JSON.parse(saved) : [];
  });
  const [inventory, setInventory] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEY_INVENTORY);
    return saved ? parseInt(saved) : 0;
  });
  const [isPremium, setIsPremium] = useState(false);
  const [notification, setNotification] = useState(null);
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const { currentUser } = useAuth();
  // const [isCloudSyncing, setIsCloudSyncing] = useState(false);

  useEffect(() => {
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
    });
  }, []);

  const handleInstallClick = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setDeferredPrompt(null);
    }
  };



  // Sync with Firestore
  // Sync with Firestore - REMOVED FOR LOCAL PROTOTYPE
  /*
  useEffect(() => {
    // ... firebase sync logic removed ...
  }, [currentUser]);
  */

  // Save to LocalStorage
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_LOGS, JSON.stringify(logs));
  }, [logs]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_INVENTORY, inventory.toString());
  }, [inventory]);


  const showToast = (message, type = 'success') => { setNotification({ message, type }); setTimeout(() => setNotification(null), 3000); };

  const handleLogDose = (amount, dateString) => {
    if (inventory < amount) { showToast('Insufficient inventory!', 'error'); return; }
    const newLog = { id: crypto.randomUUID(), amount: amount, date: dateString || new Date().toISOString() };
    setInventory(prev => prev - amount);
    setLogs(prev => [newLog, ...prev]);
    showToast(`Logged ${amount}mg`);
  };

  const handleUpdateInventory = (amount) => {
    setInventory(prev => prev + amount);
    showToast(`Added ${amount}mg`);
  };

  const handleDeleteLog = (id, amount) => {
    if (confirm("Delete this log? Inventory will be restored.")) {
      setLogs(prev => prev.filter(l => l.id !== id));
      setInventory(prev => prev + amount);
      showToast('Log deleted. Inventory restored.');
    }
  };

  const handleEditLog = (id, newAmount, oldAmount, newDateString) => {
    const diff = newAmount - oldAmount;
    if (diff > 0 && inventory < diff) { showToast('Insufficient inventory to increase dose', 'error'); return; }
    setInventory(prev => prev - diff);
    setLogs(prev => prev.map(l => l.id === id ? { ...l, amount: newAmount, date: newDateString } : l));
    showToast('Log updated');
  };

  const handlePayment = () => {
    const options = {
      key: "YOUR_RAZORPAY_KEY_ID", // Replace with actual key
      amount: 16900, // ₹169.00 (approx $2)
      currency: "INR",
      name: "Opioid Tracker",
      description: "Premium Subscription",
      image: "/vite.svg",
      handler: function (response) {
        // Warning: In production, verify signature on backend!
        console.log("Payment successful", response);
        setIsPremium(true);
        // if (currentUser) {
        //   const userDocRef = doc(db, 'users', currentUser.uid);
        //   setDoc(userDocRef, { isPremium: true }, { merge: true });
        // }
        showToast("Welcome to Premium!");
      },
      prefill: {
        email: currentUser?.email,
      },
      theme: {
        color: "#10b981"
      }
    };
    const rzp = new window.Razorpay(options);
    rzp.open();
  };

  const lastLogDate = useMemo(() => {
    if (logs.length === 0) return null;
    return logs.reduce((latest, log) => { return new Date(log.date) > new Date(latest) ? log.date : latest; }, logs[0].date);
  }, [logs]);

  return (
    <div className={`flex flex-col h-screen ${THEME.bg} text-zinc-100 font-sans selection:bg-emerald-500/30 overflow-hidden`}>
      {notification && (
        <div className={`fixed top-6 left-1/2 transform -translate-x-1/2 z-[100] px-4 py-2 border flex items-center space-x-3 animate-in slide-in-from-top-5 duration-300 shadow-[0_0_20px_rgba(0,0,0,0.8)] ${notification.type === 'error' ? 'bg-black border-red-500 text-red-500 shadow-[0_0_15px_rgba(220,38,38,0.4)]' : 'bg-[#050508] border-emerald-500 text-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.4)]'}`}>
          {notification.type === 'error' ? <AlertCircle size={16} className="led-glow-danger" /> : <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shadow-[0_0_5px_#10b981]" />}
          <span className={`text-[10px] font-led uppercase tracking-widest ${notification.type === 'error' ? '' : 'led-glow-primary'}`}>{notification.message}</span>
        </div>
      )}
      <main className="flex-1 relative overflow-hidden">
        {activeTab === 'track' && (<TrackView inventory={inventory} onLogDose={handleLogDose} lastLogDate={lastLogDate} />)}
        {activeTab === 'inventory' && (<InventoryView inventory={inventory} onUpdateInventory={handleUpdateInventory} />)}
        {activeTab === 'stats' && (<StatsView logs={logs} onEditLog={handleEditLog} onDeleteLog={handleDeleteLog} />)}
      </main>
      <Navbar activeTab={activeTab} setActiveTab={setActiveTab} showInstall={!!deferredPrompt} onInstall={handleInstallClick} />
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}
