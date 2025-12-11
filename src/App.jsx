import React, { useState, useEffect, useMemo } from 'react';
import { Plus, History, Pill, LayoutDashboard, Edit2, X, Check, AlertCircle, TrendingUp, TrendingDown, Calendar, Timer, Trash2, Download, User, LogOut, Loader2 } from 'lucide-react';
import { AuthProvider, useAuth } from './AuthContext';
import { db } from './firebase';
import { doc, getDoc, setDoc, onSnapshot } from 'firebase/firestore';
import { BarChart, Bar, XAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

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
    { id: 'profile', icon: User, label: 'Profile' },
  ];
  return (
    <div className={`fixed bottom-0 left-0 right-0 ${THEME.card} border-t ${THEME.border} pb-6 pt-2 px-6 flex justify-between items-center z-50`}>
      {navItems.map((item) => (
        <button key={item.id} onClick={() => setActiveTab(item.id)} className={`flex flex-col items-center justify-center w-16 h-14 rounded-xl transition-all duration-200 ${activeTab === item.id ? `${THEME.accentText} bg-emerald-900/20` : THEME.textDim}`}>
          <item.icon size={24} strokeWidth={activeTab === item.id ? 2.5 : 2} />
          <span className="text-xs mt-1 font-medium">{item.label}</span>
        </button>
      ))}
      {showInstall && (
        <button onClick={onInstall} className={`flex flex-col items-center justify-center w-16 h-14 rounded-xl transition-all duration-200 ${THEME.textDim} animate-pulse`}>
          <Download size={24} strokeWidth={2} />
          <span className="text-xs mt-1 font-medium">Install</span>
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

  useEffect(() => {
    if (!lastLogDate) { setTimeSince('No logs yet'); return; }
    const updateTimer = () => {
      const now = new Date();
      const last = new Date(lastLogDate);
      const diffMs = now - last;
      if (diffMs < 0) { setTimeSince('Just now'); return; }
      const hours = Math.floor(diffMs / (1000 * 60 * 60));
      const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
      setTimeSince(`${hours}h ${minutes}m`);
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

  return (
    <div className="flex flex-col items-center justify-center h-full p-6 space-y-8 animate-in fade-in duration-500">
      <div className={`absolute top-6 w-full max-w-xs ${THEME.card} border ${THEME.border} rounded-2xl p-4 flex items-center justify-between shadow-lg`}>
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-emerald-900/30 rounded-full text-emerald-500 animate-pulse"><Timer size={20} /></div>
          <div><p className="text-xs text-zinc-400 font-semibold uppercase">Since Last Dose</p><p className="text-xl font-bold font-mono tracking-tight text-white">{timeSince}</p></div>
        </div>
      </div>
      <div className="text-center space-y-2 mt-12">
        <h2 className={`${THEME.textDim} text-sm uppercase tracking-wider font-semibold`}>Current Inventory</h2>
        <div className={`text-4xl font-bold ${inventory < 100 ? THEME.danger : THEME.text}`}>{inventory}<span className="text-lg text-zinc-500 ml-1">mg</span></div>
      </div>
      <div className="relative w-full max-w-xs flex flex-col items-center justify-center min-h-[300px]">
        {!isConfirming ? (
          <div className="relative w-full flex justify-center">
            <div className={`absolute inset-0 ${THEME.accent} opacity-20 blur-3xl rounded-full transform scale-75`}></div>
            <button onClick={handleInitialClick} className={`relative w-48 h-48 rounded-full ${THEME.accent} ${THEME.accentHover} text-white shadow-2xl shadow-emerald-900/50 flex flex-col items-center justify-center transition-all transform active:scale-95 group z-10`}>
              <Plus size={48} className="mb-2 group-hover:scale-110 transition-transform" /><span className="font-bold text-xl tracking-wide">LOG DOSE</span>
            </button>
          </div>
        ) : (
          <div className={`relative w-full max-w-xs ${THEME.card} border ${THEME.border} p-6 rounded-3xl shadow-2xl flex flex-col items-center space-y-4 z-10`}>
            <h3 className="text-lg font-medium text-white">Log Dose</h3>
            <div className="space-y-1 w-full">
              <label className="text-xs text-zinc-500 ml-1">Amount</label>
              <div className="flex items-center space-x-2 w-full"><input type="number" value={dose} onChange={(e) => { setDose(e.target.value); setError(null); }} placeholder="mg" autoFocus className={`w-full bg-zinc-950 border ${error ? 'border-red-500' : THEME.border} rounded-xl px-4 py-3 text-2xl text-center font-bold text-white focus:outline-none focus:ring-2 focus:ring-emerald-700`} /></div>
            </div>
            <div className="space-y-1 w-full">
              <label className="text-xs text-zinc-500 ml-1">Time</label>
              <input type="datetime-local" value={logTime} onChange={(e) => setLogTime(e.target.value)} className={`w-full bg-zinc-950 border ${THEME.border} rounded-xl px-4 py-2 text-sm text-zinc-300 focus:outline-none focus:ring-2 focus:ring-emerald-700 [color-scheme:dark]`} />
            </div>
            {error && (<div className="flex items-center text-red-400 text-xs space-x-1 animate-pulse"><AlertCircle size={12} /><span>{error}</span></div>)}
            <div className="flex space-x-3 w-full pt-2">
              <button onClick={() => setIsConfirming(false)} className="flex-1 py-3 rounded-xl bg-zinc-800 text-zinc-400 font-medium hover:bg-zinc-700 transition-colors">Cancel</button>
              <button onClick={handleConfirm} className={`flex-1 py-3 rounded-xl ${THEME.accent} text-white font-bold hover:bg-emerald-700 transition-colors`}>Confirm</button>
            </div>
            <div className="flex space-x-2 mt-2 w-full justify-center">{[50, 100, 200].map(amt => (<button key={amt} onClick={() => setDose(amt.toString())} className="px-3 py-1 rounded-full bg-zinc-800 text-xs text-zinc-400 hover:bg-zinc-700 border border-zinc-700">{amt}mg</button>))}</div>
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
      <h1 className="text-2xl font-bold text-white">Inventory</h1>
      <div className={`${THEME.card} border ${THEME.border} p-6 rounded-2xl flex justify-between items-center relative overflow-hidden`}>
        <div className="z-10"><p className={THEME.textDim}>Current Stock</p><p className="text-3xl font-bold text-white">{inventory} <span className="text-lg font-normal text-zinc-500">mg</span></p></div>
        <div className={`p-3 rounded-full z-10 ${inventory > 500 ? 'bg-emerald-900/30 text-emerald-500' : 'bg-red-900/30 text-red-500'}`}><Pill size={24} /></div>
      </div>
      <div className="space-y-4">
        <h3 className={`text-sm font-semibold uppercase tracking-wider ${THEME.textDim}`}>Quick Add Strips</h3>
        {[
          { mg: 750, label: "50mg Strip", desc: "Total 750mg" },
          { mg: 1000, label: "100mg Strip", desc: "Total 1000mg" }
        ].map((strip, idx) => (
          <div key={idx} className={`w-full ${THEME.card} border ${THEME.border} p-4 rounded-xl flex items-center justify-between hover:border-emerald-700/50 transition-all group`}>
            <div className="flex items-center space-x-4 flex-1">
              <button onClick={() => handleAdd(strip.mg)} className="bg-zinc-800 p-2 rounded-lg group-hover:bg-zinc-700 transition-colors"><Plus size={20} className="text-emerald-500" /></button>
              <div className="text-left"><p className="font-bold text-white">{strip.label}</p><p className="text-xs text-zinc-500">{strip.desc}</p></div>
            </div>
            <div className="flex flex-col items-end"><span className="text-emerald-500 font-mono font-bold text-lg">+{strip.mg}</span></div>
          </div>
        ))}
      </div>
      <div className="space-y-4 pt-4 border-t border-zinc-800">
        <h3 className={`text-sm font-semibold uppercase tracking-wider ${THEME.textDim}`}>Manual Adjustment</h3>
        <div className="flex space-x-2">
          <div className="flex-1 space-y-1"><input type="number" value={manualAmount} onChange={(e) => setManualAmount(e.target.value)} placeholder="Mg" className={`w-full bg-zinc-900 border ${THEME.border} rounded-xl px-4 py-3 text-white focus:outline-none focus:border-emerald-700`} /></div>
          <button onClick={() => { if (manualAmount) { handleAdd(parseInt(manualAmount)); setManualAmount(''); } }} className={`${THEME.accent} text-white px-4 rounded-xl font-bold hover:bg-emerald-700 transition-colors`}>Add</button>
        </div>
      </div>
    </div>
  );
};

const StatsView = ({ logs, onEditLog, onDeleteLog }) => {
  const [editingId, setEditingId] = useState(null);
  const [editAmount, setEditAmount] = useState('');
  const [editDate, setEditDate] = useState('');

  const { chartData, total7Days, dailyAverage, trend, todayUsage } = useMemo(() => {
    const last7Days = [...Array(7)].map((_, i) => { const d = new Date(); d.setDate(d.getDate() - i); return d.toISOString().split('T')[0]; }).reverse();
    let totalMg = 0;
    const groupedData = last7Days.map(dateStr => {
      const daysLogs = logs.filter(log => log.date && log.date.startsWith(dateStr));
      const dayTotal = daysLogs.reduce((sum, log) => sum + log.amount, 0);
      totalMg += dayTotal;
      return { name: getDayName(dateStr), fullDate: dateStr, amount: dayTotal };
    });
    const avg = logs.length > 0 ? (totalMg / 7) : 0;
    const todayStr = new Date().toISOString().split('T')[0];
    const todayUsage = groupedData.find(d => d.fullDate === todayStr)?.amount || 0;
    const trendDirection = todayUsage <= avg ? 'down' : 'up';
    return { chartData: groupedData, total7Days: Math.round(totalMg), dailyAverage: Math.round(avg), trend: trendDirection, todayUsage };
  }, [logs]);

  const sortedLogs = [...logs].sort((a, b) => new Date(b.date) - new Date(a.date));
  const startEdit = (log) => { setEditingId(log.id); setEditAmount(log.amount); setEditDate(toDateTimeLocal(log.date)); };
  const saveEdit = (log) => { const newDateObj = new Date(editDate); onEditLog(log.id, parseInt(editAmount), log.amount, newDateObj.toISOString()); setEditingId(null); };

  return (
    <div className="flex flex-col h-full p-6 space-y-6 overflow-y-auto pb-24 animate-in slide-in-from-right-10 duration-300">
      <h1 className="text-2xl font-bold text-white">Statistics</h1>
      <div className="grid grid-cols-2 gap-3">
        <div className={`${THEME.card} border ${THEME.border} p-4 rounded-xl flex flex-col justify-between`}>
          <div className="flex items-start justify-between mb-2"><span className="text-xs font-semibold text-zinc-500 uppercase">Today</span>{trend === 'down' ? (<TrendingDown size={16} className="text-emerald-500" />) : (<TrendingUp size={16} className="text-red-500" />)}</div>
          <div><div className="flex items-baseline space-x-1"><span className="text-2xl font-bold text-white">{todayUsage}<span className="text-sm font-normal text-zinc-500 ml-1">mg</span></span></div><p className={`text-[10px] leading-tight mt-1 font-medium ${trend === 'down' ? 'text-emerald-400' : 'text-zinc-400'}`}>{trend === 'down' ? 'On Track' : 'High Usage'}</p></div>
        </div>
        <div className={`${THEME.card} border ${THEME.border} p-4 rounded-xl flex flex-col justify-between`}>
          <div className="flex items-start justify-between mb-2"><span className="text-xs font-semibold text-zinc-500 uppercase">7-Day Total</span><History size={16} className="text-zinc-500" /></div>
          <div><span className="text-2xl font-bold text-white">{total7Days}<span className="text-sm font-normal text-zinc-500 ml-1">mg</span></span><p className="text-[10px] text-zinc-500 leading-tight mt-1">Avg: {dailyAverage}mg/day</p></div>
        </div>
      </div>
      <div className={`${THEME.card} border ${THEME.border} p-4 rounded-2xl h-56 flex flex-col`}>
        <div className="flex items-center space-x-2 mb-4"><TrendingUp size={16} className="text-emerald-500" /><span className="text-xs font-semibold uppercase text-zinc-400">Last 7 Days (mg)</span></div>
        <div className="flex-1 min-h-0 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <XAxis dataKey="name" tick={{ fill: '#71717a', fontSize: 10 }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ backgroundColor: '#18181b', borderColor: '#27272a', borderRadius: '8px', color: '#fff' }} itemStyle={{ color: '#10b981' }} cursor={{ fill: '#27272a', opacity: 0.4 }} />
              <Bar dataKey="amount" radius={[4, 4, 4, 4]}>{chartData.map((entry, index) => (<Cell key={`cell-${index}`} fill={entry.amount > dailyAverage ? '#ef4444' : '#059669'} />))}</Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
      <div className="space-y-4">
        <h3 className={`text-sm font-semibold uppercase tracking-wider ${THEME.textDim} flex items-center space-x-2`}><History size={16} /><span>History</span></h3>
        {sortedLogs.length === 0 ? (<div className="text-center py-10 text-zinc-500 text-sm">No logs yet.</div>) : (
          <div className="space-y-6">
            {Object.entries(sortedLogs.reduce((acc, log) => {
              const date = new Date(log.date);
              const today = new Date();
              const yesterday = new Date(today); yesterday.setDate(yesterday.getDate() - 1);
              let dateKey = date.toLocaleDateString();
              let displayDate = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(date);
              if (date.toDateString() === today.toDateString()) displayDate = 'Today';
              else if (date.toDateString() === yesterday.toDateString()) displayDate = 'Yesterday';

              if (!acc[displayDate]) acc[displayDate] = [];
              acc[displayDate].push(log);
              return acc;
            }, {})).map(([dateLabel, dayLogs]) => (
              <div key={dateLabel} className="space-y-2">
                <h4 className="text-xs font-bold text-zinc-500 uppercase sticky top-0 bg-zinc-950/90 backdrop-blur-sm py-2 z-10 border-b border-zinc-800">{dateLabel}</h4>
                <div className="space-y-2">
                  {dayLogs.map(log => (
                    <div key={log.id} className={`${THEME.card} border ${THEME.border} p-4 rounded-xl flex flex-col space-y-2 group`}>
                      <div className="flex items-center justify-between">
                        <div className="flex-1">
                          {editingId === log.id ? (
                            <div className="space-y-2">
                              <div className="flex items-center space-x-2"><span className="text-xs text-zinc-500 w-12">Dose:</span><input type="number" value={editAmount} onChange={(e) => setEditAmount(e.target.value)} className="bg-zinc-950 border border-zinc-700 rounded w-24 px-2 py-1 text-white" autoFocus /><span className="text-zinc-500 text-sm">mg</span></div>
                              <div className="flex items-center space-x-2"><span className="text-xs text-zinc-500 w-12">Time:</span><input type="datetime-local" value={editDate} onChange={(e) => setEditDate(e.target.value)} className="bg-zinc-950 border border-zinc-700 rounded px-2 py-1 text-xs text-white [color-scheme:dark]" /></div>
                            </div>
                          ) : (
                            <div className="flex justify-between items-center w-full pr-4">
                              <div><span className="text-emerald-400 font-bold text-lg">{log.amount} mg</span><div className="text-xs text-zinc-500 flex items-center mt-1"><Timer size={10} className="mr-1" />{formatDate(log.date)}</div></div>
                            </div>
                          )}
                        </div>
                        <div className="flex space-x-1 self-start">
                          {editingId === log.id ? (
                            <><button onClick={() => saveEdit(log)} className="p-2 text-emerald-500 hover:bg-zinc-800 rounded-lg"><Check size={18} /></button><button onClick={() => setEditingId(null)} className="p-2 text-red-400 hover:bg-zinc-800 rounded-lg"><X size={18} /></button></>
                          ) : (
                            <><button onClick={() => startEdit(log)} className="p-2 text-zinc-500 hover:text-white hover:bg-zinc-800 rounded-lg transition-colors"><Edit2 size={16} /></button><button onClick={() => onDeleteLog(log.id, log.amount)} className="p-2 text-zinc-500 hover:text-red-400 hover:bg-zinc-800 rounded-lg transition-colors"><Trash2 size={16} /></button></>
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

const ProfileView = ({ inventory, logs }) => {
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
      <h1 className="text-2xl font-bold text-white">Profile</h1>

      {!currentUser ? (
        <div className={`${THEME.card} border ${THEME.border} p-6 rounded-2xl space-y-4`}>
          <div className="text-center space-y-2">
            <h2 className="text-xl font-bold text-white">{isLogin ? 'Welcome Back' : 'Create Account'}</h2>
            <p className="text-sm text-zinc-400">Sign in to sync your data across devices.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1">
              <label className="text-xs text-zinc-500 ml-1">Email</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={`w-full bg-zinc-950 border ${THEME.border} rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-emerald-700`} required />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-zinc-500 ml-1">Password</label>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className={`w-full bg-zinc-950 border ${THEME.border} rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-emerald-700`} required />
            </div>

            {error && (<div className="flex items-center text-red-400 text-xs space-x-1 bg-red-900/20 p-2 rounded-lg"><AlertCircle size={12} /><span>{error}</span></div>)}

            <button disabled={isLoading} type="submit" className={`w-full py-3 rounded-xl ${THEME.accent} text-white font-bold hover:bg-emerald-700 transition-colors flex justify-center items-center`}>
              {isLoading ? <Loader2 className="animate-spin" /> : (isLogin ? 'Sign In' : 'Sign Up')}
            </button>
          </form>

          <div className="text-center">
            <button onClick={() => setIsLogin(!isLogin)} className="text-sm text-emerald-500 hover:text-emerald-400">
              {isLogin ? "Don't have an account? Sign Up" : "Already have an account? Sign In"}
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <div className={`${THEME.card} border ${THEME.border} p-6 rounded-2xl flex items-center space-x-4`}>
            <div className="p-3 bg-emerald-900/30 rounded-full text-emerald-500"><User size={24} /></div>
            <div className="overflow-hidden">
              <p className="text-xs text-zinc-500 uppercase font-semibold">Logged in as</p>
              <p className="text-white font-medium truncate">{currentUser.email}</p>
            </div>
          </div>

          <div className={`${THEME.card} border ${THEME.border} p-6 rounded-2xl space-y-4`}>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-zinc-400 uppercase">Cloud Sync</h3>
              <span className="text-xs px-2 py-1 bg-emerald-900/30 text-emerald-500 rounded-full flex items-center space-x-1"><Check size={10} /><span>Active</span></span>
            </div>
            <p className="text-xs text-zinc-500">Your data is automatically backed up to the cloud.</p>
          </div>

          <button onClick={() => logout()} className="w-full py-3 rounded-xl bg-red-900/20 text-red-400 border border-red-900/30 font-bold hover:bg-red-900/40 transition-colors flex justify-center items-center space-x-2">
            <LogOut size={18} /><span>Sign Out</span>
          </button>
        </div>
      )}
    </div>
  );
};

function AppContent() {
  const [activeTab, setActiveTab] = useState('track');
  const [logs, setLogs] = useState([]);
  const [inventory, setInventory] = useState(0);
  const [notification, setNotification] = useState(null);
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const { currentUser } = useAuth();
  const [isCloudSyncing, setIsCloudSyncing] = useState(false);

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

  // Initial Load from LocalStorage
  useEffect(() => {
    if (!currentUser) {
      const savedLogs = localStorage.getItem(STORAGE_KEY_LOGS);
      const savedInventory = localStorage.getItem(STORAGE_KEY_INVENTORY);
      if (savedLogs) setLogs(JSON.parse(savedLogs));
      if (savedInventory) setInventory(parseInt(savedInventory));
    }
  }, [currentUser]);

  // Sync with Firestore
  useEffect(() => {
    if (!currentUser) {
      // If logging out, ensure local storage is up to date with current state (OPTIONAL: or clear it? User requested backup.)
      // Actually, keeping local storage as cache is fine.
      return;
    }

    const userDocRef = doc(db, 'users', currentUser.uid);
    setIsCloudSyncing(true);

    const unsubscribe = onSnapshot(userDocRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        if (data.logs) setLogs(data.logs);
        if (data.inventory !== undefined) setInventory(data.inventory);
      } else {
        // New user or no data yet? Merge local data to cloud
        // We only do this ONCE if remote doesn't exist to prevent overwriting
        const savedLogs = localStorage.getItem(STORAGE_KEY_LOGS);
        const savedInventory = localStorage.getItem(STORAGE_KEY_INVENTORY);
        const initialLogs = savedLogs ? JSON.parse(savedLogs) : [];
        const initialInventory = savedInventory ? parseInt(savedInventory) : 0;

        setDoc(userDocRef, {
          logs: initialLogs,
          inventory: initialInventory,
          lastUpdated: new Date().toISOString()
        });
      }
      setIsCloudSyncing(false);
    });

    return () => unsubscribe();
  }, [currentUser]);

  // Save to LocalStorage AND Cloud
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_LOGS, JSON.stringify(logs));
    if (currentUser && !isCloudSyncing) {
      const userDocRef = doc(db, 'users', currentUser.uid);
      // Simple debounce could be added here if needed, but for now direct write
      setDoc(userDocRef, { logs: logs }, { merge: true });
    }
  }, [logs, currentUser, isCloudSyncing]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY_INVENTORY, inventory.toString());
    if (currentUser && !isCloudSyncing) {
      const userDocRef = doc(db, 'users', currentUser.uid);
      setDoc(userDocRef, { inventory: inventory }, { merge: true });
    }
  }, [inventory, currentUser, isCloudSyncing]);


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

  const lastLogDate = useMemo(() => {
    if (logs.length === 0) return null;
    return logs.reduce((latest, log) => { return new Date(log.date) > new Date(latest) ? log.date : latest; }, logs[0].date);
  }, [logs]);

  return (
    <div className={`flex flex-col h-screen ${THEME.bg} text-zinc-100 font-sans selection:bg-emerald-500/30 overflow-hidden`}>
      {notification && (<div className={`fixed top-6 left-1/2 transform -translate-x-1/2 z-[100] px-6 py-3 rounded-full shadow-2xl flex items-center space-x-2 animate-in slide-in-from-top-5 duration-300 ${notification.type === 'error' ? 'bg-red-900/90 text-red-200' : 'bg-emerald-800/90 text-white'}`}>{notification.type === 'error' ? <AlertCircle size={18} /> : <Check size={18} />}<span className="font-medium text-sm">{notification.message}</span></div>)}
      <main className="flex-1 relative overflow-hidden">
        {activeTab === 'track' && (<TrackView inventory={inventory} onLogDose={handleLogDose} lastLogDate={lastLogDate} />)}
        {activeTab === 'inventory' && (<InventoryView inventory={inventory} onUpdateInventory={handleUpdateInventory} />)}
        {activeTab === 'stats' && (<StatsView logs={logs} onEditLog={handleEditLog} onDeleteLog={handleDeleteLog} />)}
        {activeTab === 'profile' && (<ProfileView inventory={inventory} logs={logs} />)}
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
