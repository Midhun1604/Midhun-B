
import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Rider, Group } from './types';
import RiderCard from './components/RiderCard';
import { analyzeRideStatus } from './services/geminiService';
import { 
  Users, Map as MapIcon, Activity, Settings, Zap, Navigation as NavIcon,
  ChevronUp, ChevronDown, Target, Timer, Clock, TrendingUp, MapPin, X,
  Edit2, Save, Route, History, Plus, Link, Share2, Bike, User, ArrowRight,
  Shield, Cpu, Wifi, Radio
} from 'lucide-react';

declare const L: any;

const App: React.FC = () => {
  // --- STATE ---
  const [isSetup, setIsSetup] = useState(false);
  const [setupStep, setSetupStep] = useState<'profile' | 'group'>('profile');
  const [activeTab, setActiveTab] = useState<'map' | 'list' | 'stats'>('map');
  const [leafletReady, setLeafletReady] = useState(false);
  const [selectedRiderId, setSelectedRiderId] = useState<string | null>(null);
  const [isEditingNote, setIsEditingNote] = useState(false);
  const [noteDraft, setNoteDraft] = useState('');
  
  // --- USER DATA ---
  const [me, setMe] = useState<Rider>({
    id: `node-${Math.floor(Math.random() * 10000)}`,
    name: '',
    bikeModel: '',
    lat: 34.0522,
    lng: -118.2437,
    speed: 0,
    speedHistory: Array(15).fill(0),
    totalDistance: 0,
    notes: 'Operational.',
    lastUpdated: Date.now(),
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Base',
    status: 'active'
  });

  const [activeGroup, setActiveGroup] = useState<Group | null>(null);
  const [riders, setRiders] = useState<Rider[]>([
    {
      id: 'mock-alpha',
      name: 'Sarah Blade',
      bikeModel: 'Triumph Tiger 900',
      lat: 34.0600,
      lng: -118.2500,
      speed: 48,
      speedHistory: Array(15).fill(45),
      totalDistance: 82.4,
      notes: 'Leading scout.',
      lastUpdated: Date.now(),
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Alpha',
      status: 'active'
    },
    {
      id: 'mock-beta',
      name: 'Mike Torque',
      bikeModel: 'KTM Adventure 390',
      lat: 34.0450,
      lng: -118.2350,
      speed: 54,
      speedHistory: Array(15).fill(52),
      totalDistance: 79.1,
      notes: 'Wingman position.',
      lastUpdated: Date.now(),
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Beta',
      status: 'active'
    }
  ]);

  const [destination, setDestination] = useState({ lat: 34.1000, lng: -118.3000, label: 'Way Point Alpha' });
  const [aiAnalysis, setAiAnalysis] = useState<any>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [showAiModal, setShowAiModal] = useState(false);

  // --- REFS ---
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const markersRef = useRef<{ [key: string]: any }>({});
  const destMarkerRef = useRef<any>(null);

  // --- HANDLERS ---
  const finishProfile = () => {
    if (me.name && me.bikeModel) setSetupStep('group');
  };

  const initGroup = (name: string) => {
    const code = Math.random().toString(36).substring(2, 7).toUpperCase();
    setActiveGroup({
      id: `flt-${Date.now()}`,
      name: name || 'Fleet 01',
      code,
      createdBy: me.id,
      members: [me]
    });
    setIsSetup(true);
  };

  const updateRiderNote = (id: string, text: string) => {
    if (id === me.id) setMe(p => ({ ...p, notes: text }));
    else setRiders(p => p.map(r => r.id === id ? { ...r, notes: text } : r));
    setIsEditingNote(false);
  };

  // Fix: Implemented handleAiAnalysis to process group data using Gemini AI
  const handleAiAnalysis = async () => {
    if (isAnalyzing) return;
    setIsAnalyzing(true);
    try {
      const analysis = await analyzeRideStatus([me, ...riders], me, destination);
      if (analysis) {
        setAiAnalysis(analysis);
        setShowAiModal(true);
      }
    } catch (error) {
      console.error("Failed to run tactical analysis:", error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  // --- MAP LOGIC ---
  useEffect(() => {
    const checkL = () => {
      if (typeof L !== 'undefined') setLeafletReady(true);
      else setTimeout(checkL, 100);
    };
    checkL();
  }, []);

  const getDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon/2) * Math.sin(dLon/2);
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  };

  useEffect(() => {
    if (isSetup && leafletReady && mapContainerRef.current && !mapInstanceRef.current) {
      mapInstanceRef.current = L.map(mapContainerRef.current, { zoomControl: false }).setView([me.lat, me.lng], 14);
      L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png').addTo(mapInstanceRef.current);
      mapInstanceRef.current.on('click', (e: any) => setDestination({ ...e.latlng, label: 'New Target' }));
    }
  }, [isSetup, leafletReady]);

  useEffect(() => {
    if (!leafletReady || !mapInstanceRef.current) return;
    const all = [me, ...riders];
    all.forEach(r => {
      const isMe = r.id === me.id;
      if (markersRef.current[r.id]) {
        markersRef.current[r.id].setLatLng([r.lat, r.lng]);
      } else {
        const icon = L.divIcon({
          className: '',
          html: `<div class="relative group">
            <div class="w-10 h-10 rounded-xl border-2 ${isMe ? 'border-indigo-400' : 'border-slate-500'} overflow-hidden shadow-[0_0_15px_rgba(99,102,241,0.2)] bg-slate-900 transition-all scale-100 hover:scale-125">
               <img src="${r.avatar}" class="w-full h-full object-cover grayscale-[0.5]">
            </div>
            <div class="absolute -bottom-1 -right-1 w-3 h-3 bg-emerald-500 rounded-full border-2 border-slate-900"></div>
          </div>`,
          iconSize: [40, 40],
          iconAnchor: [20, 20]
        });
        const m = L.marker([r.lat, r.lng], { icon }).addTo(mapInstanceRef.current);
        m.on('click', () => setSelectedRiderId(r.id));
        markersRef.current[r.id] = m;
      }
    });
  }, [leafletReady, me, riders, isSetup]);

  // Telemetry Simulation
  useEffect(() => {
    if (!isSetup) return;
    const tick = setInterval(() => {
      setMe(p => {
        const s = 45 + Math.random() * 15;
        return { ...p, lat: p.lat + 0.00008, lng: p.lng + 0.0001, speed: s, speedHistory: [...p.speedHistory.slice(1), s], totalDistance: p.totalDistance + 0.04 };
      });
      setRiders(p => p.map(r => {
        const s = 40 + Math.random() * 20;
        return { ...r, lat: r.lat + 0.0001, lng: r.lng + 0.00012, speed: s, speedHistory: [...r.speedHistory.slice(1), s], totalDistance: r.totalDistance + 0.05 };
      }));
    }, 3000);
    return () => clearInterval(tick);
  }, [isSetup]);

  const distToGoal = getDistance(me.lat, me.lng, destination.lat, destination.lng);
  const myEta = me.speed > 5 ? (distToGoal / me.speed) * 60 : 0;
  const selectedRider = [me, ...riders].find(r => r.id === selectedRiderId);

  // --- VIEWS ---

  if (!isSetup) {
    return (
      <div className="h-screen w-screen bg-[#020617] flex items-center justify-center p-8 relative overflow-hidden">
        <div className="absolute top-[-20%] left-[-10%] w-[600px] h-[600px] bg-indigo-600/5 blur-[120px] rounded-full"></div>
        <div className="absolute bottom-[-20%] right-[-10%] w-[600px] h-[600px] bg-emerald-600/5 blur-[120px] rounded-full"></div>
        <div className="scanline"></div>

        <div className="w-full max-w-md z-10">
          <div className="text-center mb-10 animate-in fade-in slide-in-from-top duration-1000">
            <div className="inline-flex p-5 glass rounded-3xl border-indigo-500/20 mb-6 shadow-2xl animate-float">
              <NavIcon size={40} className="text-indigo-400" />
            </div>
            <h1 className="text-6xl font-black tracking-tighter text-white">MOTOSYNC</h1>
            <p className="text-slate-500 font-medium tracking-[0.2em] text-[10px] mt-2">TACTICAL NETWORK INITIALIZED</p>
          </div>

          <div className="glass p-10 rounded-[3rem] border-white/5 shadow-inner relative overflow-hidden shimmer-bg">
            {setupStep === 'profile' ? (
              <div className="space-y-8 animate-in slide-in-from-right duration-500">
                <div className="flex flex-col items-center">
                  <div className="relative group mb-2 cursor-pointer" onClick={() => setMe(p => ({...p, avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${Math.random()}`}))}>
                    <div className="absolute inset-0 bg-indigo-500/20 blur-xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity"></div>
                    <img src={me.avatar} className="w-28 h-28 rounded-full border-2 border-indigo-500/40 p-1 relative z-10" />
                    <div className="absolute bottom-0 right-0 bg-indigo-600 p-2 rounded-xl border-2 border-slate-900 z-20">
                      <Edit2 size={12} />
                    </div>
                  </div>
                  <span className="text-[9px] font-black text-indigo-400 uppercase tracking-widest">Tap to randomize avatar</span>
                </div>
                
                <div className="space-y-6">
                  <div>
                    <label className="text-[10px] font-black uppercase text-slate-500 tracking-[0.3em] mb-3 block px-1">OPERATOR ID</label>
                    <input 
                      className="w-full bg-slate-950/40 border border-white/10 rounded-2xl px-6 py-5 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 transition-all font-bold placeholder:text-slate-700"
                      placeholder="Codename"
                      value={me.name}
                      onChange={e => setMe(p => ({...p, name: e.target.value}))}
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-black uppercase text-slate-500 tracking-[0.3em] mb-3 block px-1">VEHICLE CLASS</label>
                    <input 
                      className="w-full bg-slate-950/40 border border-white/10 rounded-2xl px-6 py-5 text-white focus:outline-none focus:ring-2 focus:ring-indigo-500/30 transition-all font-bold placeholder:text-slate-700"
                      placeholder="Machine Model"
                      value={me.bikeModel}
                      onChange={e => setMe(p => ({...p, bikeModel: e.target.value}))}
                    />
                  </div>
                </div>

                <button 
                  disabled={!me.name || !me.bikeModel}
                  onClick={finishProfile}
                  className="w-full bg-indigo-600 text-white font-black py-5 rounded-[2rem] flex items-center justify-center gap-3 group hover:bg-white hover:text-slate-950 transition-all disabled:opacity-30 disabled:grayscale shadow-2xl shadow-indigo-500/20"
                >
                  ESTABLISH UPLINK <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
                </button>
              </div>
            ) : (
              <div className="space-y-8 animate-in slide-in-from-right duration-500">
                <div className="text-center">
                  <h2 className="text-xl font-black text-white mb-2">NETWORK ACCESS</h2>
                  <p className="text-xs text-slate-500">Choose your entry point into the fleet</p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                   <button className="bg-indigo-600/10 border border-indigo-500/30 p-6 rounded-[2.5rem] flex flex-col items-center gap-3 hover:bg-indigo-600/20 transition-all group">
                      <Plus className="text-indigo-400 group-hover:scale-125 transition-transform" />
                      <span className="text-[10px] font-black uppercase tracking-widest text-indigo-400">HOST</span>
                   </button>
                   <button className="bg-slate-950/50 border border-white/10 p-6 rounded-[2.5rem] flex flex-col items-center gap-3 hover:bg-white/5 transition-all group">
                      <Users className="text-slate-500 group-hover:scale-125 transition-transform" />
                      <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">JOIN</span>
                   </button>
                </div>

                <div className="space-y-4">
                  <input 
                    id="groupName"
                    className="w-full bg-slate-950/40 border border-white/10 rounded-2xl px-6 py-5 text-white focus:outline-none font-bold"
                    placeholder="Fleet Identifier"
                  />
                  <button 
                    onClick={() => initGroup((document.getElementById('groupName') as HTMLInputElement).value)}
                    className="w-full bg-white text-slate-950 font-black py-5 rounded-[2rem] active:scale-95 transition-all shadow-2xl"
                  >
                    DEPLOY FLEET
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen overflow-hidden text-slate-100 bg-[#020617] font-sans selection:bg-indigo-500/30">
      {/* HUD HEADER */}
      <header className="px-6 py-5 glass border-b border-white/5 flex justify-between items-center z-50 shrink-0 shadow-2xl">
        <div className="flex items-center gap-5">
          <div className="relative">
            <div className="absolute inset-0 bg-indigo-500 blur-lg opacity-20 animate-pulse"></div>
            <div className="relative p-3 bg-indigo-600 rounded-2xl rotate-2 active:rotate-0 transition-all cursor-pointer">
              <Shield size={24} className="text-white" />
            </div>
          </div>
          <div>
            <h1 className="text-3xl font-black tracking-tighter italic text-white flex items-center gap-2">
              MOTOSYNC <span className="text-[10px] bg-indigo-500 px-2 py-0.5 rounded-md not-italic tracking-widest font-black uppercase">v2.Tactical</span>
            </h1>
            <div className="flex items-center gap-3 mt-1">
              <div className="flex items-center gap-1.5">
                <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse shadow-[0_0_8px_#10b981]"></div>
                <span className="text-[9px] font-black uppercase tracking-[0.2em] text-emerald-500">Fleet Active</span>
              </div>
              <span className="text-[9px] text-slate-500 font-bold uppercase tracking-widest">{activeGroup?.name} • {activeGroup?.code}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button 
            onClick={handleAiAnalysis}
            className="group relative flex items-center gap-3 bg-white text-slate-950 px-6 py-3 rounded-2xl font-black text-xs tracking-tighter hover:bg-indigo-600 hover:text-white transition-all active:scale-95"
          >
            {isAnalyzing ? <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin"></div> : <Cpu size={16} />}
            INTEL CORE
          </button>
        </div>
      </header>

      {/* MAIN HUD AREA */}
      <main className="flex-1 relative">
        {/* MAP TAB */}
        <div className={`absolute inset-0 transition-all duration-700 ${activeTab === 'map' ? 'opacity-100 scale-100' : 'opacity-0 scale-105 pointer-events-none'}`}>
          <div ref={mapContainerRef} className="h-full w-full" />
          
          {/* FLOATING HUD WIDGETS */}
          <div className="absolute top-8 left-8 right-8 z-20 flex gap-6 pointer-events-none items-start">
            <div className="glass p-6 rounded-[2.5rem] border-white/5 shadow-2xl backdrop-blur-3xl min-w-[180px]">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-1 h-3 bg-rose-500 rounded-full"></div>
                <p className="text-[9px] text-slate-500 uppercase font-black tracking-[0.2em]">Target Range</p>
              </div>
              <div className="flex items-baseline gap-1">
                <span className="text-5xl font-black text-white tabular-nums">{distToGoal.toFixed(1)}</span>
                <span className="text-xs font-bold text-slate-500 uppercase">KM</span>
              </div>
            </div>

            <div className="glass p-6 rounded-[2.5rem] border-white/5 shadow-2xl backdrop-blur-3xl min-w-[180px]">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-1 h-3 bg-emerald-500 rounded-full"></div>
                <p className="text-[9px] text-slate-500 uppercase font-black tracking-[0.2em]">Fleet Arrival</p>
              </div>
              <div className="flex items-baseline gap-1">
                <span className="text-5xl font-black text-white tabular-nums">{myEta.toFixed(0)}</span>
                <span className="text-xs font-bold text-slate-500 uppercase">MIN</span>
              </div>
            </div>

            <div className="flex-1 flex justify-end">
              <div className="glass p-4 rounded-3xl flex items-center gap-4 border-indigo-500/20">
                <div className="flex flex-col items-end">
                   <span className="text-[8px] font-black text-indigo-400 uppercase tracking-widest">Signal Strengh</span>
                   <div className="flex gap-0.5 mt-1">
                      <div className="w-1 h-2 bg-indigo-500 rounded-full"></div>
                      <div className="w-1 h-3 bg-indigo-500 rounded-full"></div>
                      <div className="w-1 h-4 bg-indigo-500 rounded-full"></div>
                      <div className="w-1 h-5 bg-indigo-500 rounded-full opacity-30"></div>
                   </div>
                </div>
                <div className="p-3 bg-indigo-600/20 rounded-2xl text-indigo-400">
                  <Wifi size={20} />
                </div>
              </div>
            </div>
          </div>

          {/* HUD SPEEDOMETER (MAP OVERLAY) */}
          <div className="absolute bottom-12 left-12 z-20 pointer-events-none animate-in fade-in slide-in-from-left duration-1000">
            <div className="glass p-8 rounded-full aspect-square flex flex-col items-center justify-center border-indigo-500/30 shadow-[0_0_50px_rgba(99,102,241,0.2)]">
               <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest mb-1">Velocity</span>
               <div className="text-6xl font-black text-white tabular-nums flex items-baseline leading-none">
                  {me.speed.toFixed(0)}
               </div>
               <span className="text-[12px] font-bold text-slate-500 uppercase tracking-tighter mt-1">Kilometers/HR</span>
            </div>
          </div>

          {/* TARGET WIDGET */}
          <div className="absolute bottom-12 right-12 z-20 pointer-events-none">
             <div className="glass px-8 py-5 rounded-[2.5rem] border-rose-500/20 shadow-2xl flex items-center gap-5">
                <div className="p-4 bg-rose-600/20 rounded-3xl text-rose-500">
                  <Target size={28} />
                </div>
                <div>
                  <p className="text-[10px] text-slate-500 font-black uppercase tracking-widest">Waypoint Lock</p>
                  <h3 className="text-2xl font-black text-white leading-none mt-1">{destination.label}</h3>
                </div>
             </div>
          </div>
        </div>

        {/* FEED TAB */}
        <div className={`absolute inset-0 bg-[#020617] overflow-y-auto p-8 transition-all duration-500 ${activeTab === 'list' ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-12 pointer-events-none'}`}>
           <div className="max-w-2xl mx-auto space-y-6 pb-24">
              <div className="flex justify-between items-center mb-8 px-4">
                 <div className="flex items-center gap-4">
                    <div className="p-3 bg-indigo-600/10 rounded-2xl text-indigo-400"><Radio size={24} /></div>
                    <h2 className="text-3xl font-black text-white tracking-tighter italic uppercase">Fleet Signals</h2>
                 </div>
                 <div className="glass px-4 py-2 rounded-full border-white/10 flex items-center gap-2">
                    <Users size={14} className="text-slate-500" />
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Synced: {riders.length + 1}</span>
                 </div>
              </div>
              
              <RiderCard rider={me} mySpeed={me.speed} distanceFromMe={0} distanceToDestination={distToGoal} isMe onSelect={setSelectedRiderId} />
              
              <div className="flex items-center gap-6 py-4">
                 <div className="flex-1 h-px bg-white/5"></div>
                 <span className="text-[10px] font-black text-slate-600 uppercase tracking-[0.5em]">Network Nodes</span>
                 <div className="flex-1 h-px bg-white/5"></div>
              </div>

              {riders.map(r => (
                <RiderCard 
                  key={r.id} 
                  rider={r} 
                  mySpeed={me.speed} 
                  distanceFromMe={getDistance(me.lat, me.lng, r.lat, r.lng)} 
                  distanceToDestination={getDistance(r.lat, r.lng, destination.lat, destination.lng)} 
                  onSelect={setSelectedRiderId} 
                />
              ))}
           </div>
        </div>

        {/* TELEMETRY TAB */}
        <div className={`absolute inset-0 bg-[#020617] overflow-y-auto p-12 transition-all duration-500 ${activeTab === 'stats' ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-12 pointer-events-none'}`}>
           <div className="max-w-3xl mx-auto space-y-10 pb-24">
              <h2 className="text-4xl font-black text-white tracking-tighter italic uppercase flex items-center gap-4">
                 <div className="p-3 bg-indigo-600/10 rounded-2xl text-indigo-400"><History size={32} /></div>
                 Telemetry Hub
              </h2>

              <div className="grid grid-cols-3 gap-6">
                 <div className="glass p-10 rounded-[3.5rem] space-y-4 border-indigo-500/10 hover:border-indigo-500/30 transition-all cursor-default">
                    <p className="text-[11px] text-indigo-400 font-black uppercase tracking-[0.2em]">Group Velocity</p>
                    <p className="text-6xl font-black text-white tracking-tight">{(riders.reduce((a, b) => a + b.speed, me.speed) / (riders.length + 1)).toFixed(0)}<span className="text-sm text-slate-500 ml-2">KM/H</span></p>
                 </div>
                 <div className="glass p-10 rounded-[3.5rem] space-y-4 col-span-2 relative overflow-hidden group">
                    <div className="absolute top-[-20%] right-[-10%] w-64 h-64 bg-indigo-500/5 blur-[80px] rounded-full group-hover:bg-indigo-500/10 transition-all"></div>
                    <p className="text-[11px] text-indigo-400 font-black uppercase tracking-[0.2em]">Total Fleet Distance</p>
                    <p className="text-6xl font-black text-white tracking-tight">{(me.totalDistance + riders.reduce((a, b) => a + b.totalDistance, 0)).toFixed(1)}<span className="text-sm text-slate-500 ml-2">TOTAL KM</span></p>
                 </div>
              </div>

              <div className="glass p-12 rounded-[4rem] relative overflow-hidden group border-white/5 shimmer-bg">
                 <div className="flex justify-between items-start mb-10">
                    <div>
                       <p className="text-[11px] text-indigo-400 font-black uppercase tracking-[0.2em] mb-3">Operator Progress</p>
                       <p className="text-7xl font-black text-white tracking-tighter">{me.totalDistance.toFixed(1)}<span className="text-2xl text-slate-600 ml-3 uppercase">KM Session</span></p>
                    </div>
                    <div className="p-5 bg-indigo-600 text-white rounded-[2rem] shadow-2xl shadow-indigo-500/20">
                       <Route size={40} />
                    </div>
                 </div>
                 <div className="w-full bg-slate-900 h-4 rounded-full overflow-hidden p-1 border border-white/5">
                    <div className="h-full bg-indigo-500 rounded-full shadow-[0_0_25px_rgba(99,102,241,0.8)] transition-all duration-1000" style={{ width: '74%' }}></div>
                 </div>
                 <div className="flex justify-between mt-4">
                    <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">Base Camp</span>
                    <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Extraction Point</span>
                 </div>
              </div>
           </div>
        </div>
      </main>

      {/* RIDER DETAIL SLIDE-UP */}
      {selectedRider && (
        <div className="fixed inset-0 z-[100] flex flex-col justify-end pointer-events-none">
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-xl pointer-events-auto animate-in fade-in duration-500" onClick={() => setSelectedRiderId(null)}></div>
          <div className="relative w-full max-w-3xl mx-auto glass rounded-t-[5rem] p-12 pointer-events-auto animate-in slide-in-from-bottom duration-500 shadow-[0_-40px_100px_rgba(0,0,0,0.9)] border-indigo-500/20">
            <div className="w-20 h-2 bg-slate-800 rounded-full mx-auto mb-12"></div>
            
            <div className="flex items-center gap-10 mb-12">
              <div className="relative animate-float">
                <div className="absolute inset-0 bg-indigo-500/30 blur-2xl rounded-full"></div>
                <img src={selectedRider.avatar} className="w-40 h-40 rounded-[3rem] border-4 border-indigo-500 p-2 relative z-10 bg-slate-900" />
                <div className="absolute -bottom-3 -right-3 w-10 h-10 bg-emerald-500 border-4 border-[#020617] rounded-2xl flex items-center justify-center">
                   <div className="w-3 h-3 bg-white rounded-full animate-pulse"></div>
                </div>
              </div>
              <div className="flex-1">
                <div className="flex justify-between items-start">
                   <div>
                      <h3 className="text-5xl font-black text-white tracking-tighter uppercase italic">{selectedRider.name}</h3>
                      <div className="flex items-center gap-3 mt-3">
                         <div className="p-2 bg-indigo-500/20 rounded-xl text-indigo-400"><Bike size={20} /></div>
                         <p className="text-slate-400 font-black uppercase tracking-[0.2em] text-[11px]">{selectedRider.bikeModel}</p>
                      </div>
                   </div>
                   <button onClick={() => setSelectedRiderId(null)} className="p-4 hover:bg-white/5 rounded-3xl transition-all text-slate-500 hover:text-white"><X size={32} /></button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-8 mb-12">
               <div className="bg-slate-950/50 p-8 rounded-[3rem] border border-white/5 relative overflow-hidden group">
                  <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity"><TrendingUp size={60} /></div>
                  <p className="text-[11px] text-indigo-400 font-black uppercase tracking-[0.3em] mb-3">Live Velocity</p>
                  <p className="text-5xl font-black text-white tabular-nums">{selectedRider.speed.toFixed(0)} <span className="text-sm text-slate-500">KMH</span></p>
               </div>
               <div className="bg-slate-950/50 p-8 rounded-[3rem] border border-white/5 relative overflow-hidden group">
                  <div className="absolute top-0 right-0 p-4 opacity-5 group-hover:opacity-10 transition-opacity"><Route size={60} /></div>
                  <p className="text-[11px] text-indigo-400 font-black uppercase tracking-[0.3em] mb-3">Odometer</p>
                  <p className="text-5xl font-black text-white tabular-nums">{selectedRider.totalDistance.toFixed(1)} <span className="text-sm text-slate-500">KM</span></p>
               </div>
            </div>

            <div className="mb-12">
               <div className="flex justify-between items-center px-4 mb-4">
                  <h4 className="text-[11px] font-black text-slate-500 uppercase tracking-[0.4em]">System Logs</h4>
                  {selectedRider.id === me.id && <button onClick={() => { setIsEditingNote(true); setNoteDraft(me.notes); }} className="text-[10px] font-black text-indigo-400 uppercase tracking-widest hover:text-indigo-300">Update Entry</button>}
               </div>
               <div className="bg-slate-950/80 rounded-[3rem] p-10 border border-white/5 relative group hud-border">
                  {isEditingNote && selectedRiderId === me.id ? (
                    <div className="flex flex-col gap-4">
                      <textarea autoFocus value={noteDraft} onChange={e => setNoteDraft(e.target.value)} className="w-full bg-transparent text-slate-200 text-xl font-medium focus:outline-none min-h-[120px] resize-none" />
                      <button onClick={() => updateRiderNote(me.id, noteDraft)} className="self-end bg-indigo-600 px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest text-white">Commit Data</button>
                    </div>
                  ) : (
                    <p className="text-slate-300 text-2xl leading-relaxed font-bold tracking-tight">"{selectedRider.notes}"</p>
                  )}
               </div>
            </div>
            
            <div className="flex gap-6 mb-4">
               <button className="flex-1 bg-white text-slate-950 font-black py-6 rounded-[2.5rem] shadow-2xl active:scale-95 transition-all text-xs tracking-[0.2em] uppercase hover:bg-indigo-500 hover:text-white">SEND PING</button>
               <button className="flex-1 bg-indigo-600 text-white font-black py-6 rounded-[2.5rem] shadow-2xl shadow-indigo-500/30 active:scale-95 transition-all text-xs tracking-[0.2em] uppercase hover:bg-white hover:text-slate-950">LOCK ON TARGET</button>
            </div>
          </div>
        </div>
      )}

      {/* NAVIGATION DOCK */}
      <nav className="glass px-12 py-6 flex justify-between items-center shrink-0 pb-16 z-50 shadow-[0_-20px_60px_rgba(0,0,0,0.6)] border-t border-white/5">
        {[
          { id: 'stats', icon: Activity, label: 'HUB' },
          { id: 'map', icon: MapIcon, label: 'HUD' },
          { id: 'list', icon: Users, label: 'FLEET' }
        ].map(tab => (
          <button 
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`p-5 rounded-[2rem] transition-all relative flex flex-col items-center gap-1 min-w-[100px] ${activeTab === tab.id ? 'bg-indigo-600 text-white shadow-2xl shadow-indigo-600/40 scale-110' : 'text-slate-600 hover:text-slate-300'}`}
          >
            <tab.icon size={30} strokeWidth={activeTab === tab.id ? 2.5 : 2} />
            <span className={`text-[8px] font-black tracking-[0.3em] ${activeTab === tab.id ? 'opacity-100' : 'opacity-0'}`}>{tab.label}</span>
          </button>
        ))}
      </nav>

      {/* STRATEGIC OVERLAY (AI) */}
      {showAiModal && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-8 glass backdrop-blur-3xl animate-in fade-in duration-300">
           <div className="bg-slate-900 w-full max-w-xl rounded-[5rem] shadow-[0_0_100px_rgba(0,0,0,0.8)] border border-indigo-500/20 overflow-hidden animate-in zoom-in-95 relative">
              <div className="scanline"></div>
              <div className="bg-indigo-600 p-10 flex justify-between items-center relative overflow-hidden">
                 <div className="flex items-center gap-5 relative z-10">
                    <div className="p-3 bg-white/20 rounded-2xl"><Cpu size={32} className="text-white" /></div>
                    <div>
                       <h2 className="text-3xl font-black text-white tracking-tighter uppercase italic">Strategic Analysis</h2>
                       <p className="text-[9px] text-indigo-200 font-bold uppercase tracking-widest mt-1">Quantum Intelligence Engine Enabled</p>
                    </div>
                 </div>
                 <button onClick={() => setShowAiModal(false)} className="bg-white/10 p-3 rounded-2xl hover:bg-white/20 transition-all text-white relative z-10"><X size={24} /></button>
                 <div className="absolute top-0 right-[-10%] w-32 h-32 bg-white/5 rotate-45"></div>
              </div>
              
              <div className="p-12 space-y-10 max-h-[75vh] overflow-y-auto">
                 <div>
                    <h3 className="text-[11px] font-black text-indigo-400 uppercase tracking-[0.5em] mb-5 px-1 flex items-center gap-2">
                       <div className="w-1.5 h-1.5 bg-indigo-500 rounded-full"></div> SITREP DATA
                    </h3>
                    <p className="text-slate-100 text-2xl font-bold leading-tight tracking-tight">{aiAnalysis?.summary}</p>
                 </div>

                 <div className="space-y-4">
                    {aiAnalysis?.statusList?.map((s: any, i: number) => (
                      <div key={i} className="flex gap-5 items-center bg-slate-950/50 p-6 rounded-[2.5rem] border border-white/5">
                        <div className={`p-3 rounded-2xl ${s.isLeading ? 'bg-emerald-500/10 text-emerald-500' : 'bg-rose-500/10 text-rose-500'}`}>
                           {s.isLeading ? <ChevronUp size={24} /> : <ChevronDown size={24} />}
                        </div>
                        <div>
                           <p className="text-sm font-black text-white uppercase tracking-tight">{s.riderName}</p>
                           <p className="text-xs text-slate-500 font-medium leading-relaxed">{s.analysis}</p>
                        </div>
                      </div>
                    ))}
                 </div>

                 <div className="bg-emerald-500/10 border border-emerald-500/30 p-10 rounded-[3.5rem] relative group">
                    <div className="absolute top-4 right-8 opacity-10"><Zap size={40} className="text-emerald-500" /></div>
                    <h3 className="text-[11px] font-black text-emerald-400 uppercase tracking-[0.5em] mb-4">TACTICAL COMMAND</h3>
                    <p className="text-emerald-50 italic text-xl font-bold leading-snug">"{aiAnalysis?.recommendation}"</p>
                 </div>
                 
                 <button onClick={() => setShowAiModal(false)} className="w-full bg-white text-slate-950 font-black py-6 rounded-[2.5rem] active:scale-95 transition-all text-sm tracking-[0.3em] uppercase hover:bg-indigo-600 hover:text-white shadow-2xl">ACKNOWLEDGE COMMAND</button>
              </div>
           </div>
        </div>
      )}
    </div>
  );
};

export default App;
