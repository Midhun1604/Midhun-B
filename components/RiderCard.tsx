
import React from 'react';
import { Rider } from '../types';
import { Navigation, Gauge, Timer, TrendingUp, Cpu, Radio } from 'lucide-react';

interface RiderCardProps {
  rider: Rider;
  mySpeed: number;
  distanceFromMe: number; 
  distanceToDestination: number;
  isMe?: boolean;
  onSelect: (riderId: string) => void;
}

const RiderCard: React.FC<RiderCardProps> = ({ rider, mySpeed, distanceFromMe, distanceToDestination, isMe, onSelect }) => {
  const etaToDest = rider.speed > 5 ? (distanceToDestination / rider.speed) * 60 : 0;
  const relativeSpeed = Math.abs(mySpeed - rider.speed);
  const meetingTime = !isMe && relativeSpeed > 2 ? (distanceFromMe / relativeSpeed) * 60 : null;

  return (
    <div 
      onClick={() => onSelect(rider.id)}
      className={`relative p-7 rounded-[3rem] mb-5 border transition-all cursor-pointer group active:scale-[0.98] overflow-hidden shimmer-bg ${
        isMe 
          ? 'bg-indigo-600/10 border-indigo-500/40 shadow-[0_20px_50px_rgba(79,70,229,0.2)]' 
          : 'bg-slate-900/40 border-white/5 hover:border-indigo-500/30'
      }`}
    >
      {/* Background Decor */}
      {isMe && <div className="absolute top-[-40%] right-[-20%] w-48 h-48 bg-indigo-500/10 blur-[60px] rounded-full"></div>}
      
      <div className="flex items-center gap-7 relative z-10">
        <div className="relative">
          <div className={`p-1.5 rounded-[2rem] border-2 ${isMe ? 'border-indigo-400' : 'border-slate-800'} transition-all group-hover:border-indigo-500/50`}>
            <img 
              src={rider.avatar} 
              alt={rider.name} 
              className="w-20 h-20 rounded-[1.8rem] object-cover transition-transform duration-700 group-hover:scale-105 group-hover:grayscale-0 grayscale-[0.3]"
            />
          </div>
          <div className={`absolute -bottom-1 -right-1 w-6 h-6 rounded-xl border-4 border-slate-900 ${rider.status === 'active' ? 'bg-emerald-500 shadow-[0_0_15px_#10b981]' : 'bg-slate-600'}`}></div>
        </div>
        
        <div className="flex-1">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h3 className="text-2xl font-black text-white flex items-center gap-3 tracking-tighter uppercase italic leading-none">
                {rider.name}
                {isMe && <span className="text-[8px] px-2 py-1 bg-white text-slate-950 rounded-lg font-black tracking-widest uppercase italic">Node-01</span>}
              </h3>
              <div className="flex items-center gap-2 mt-2">
                <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">{rider.bikeModel || 'Standard Unit'}</span>
                <span className="w-1 h-1 bg-slate-700 rounded-full"></span>
                <span className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">{rider.status}</span>
              </div>
            </div>
            <div className="text-right bg-slate-950/40 px-4 py-2 rounded-2xl border border-white/5">
               <span className="text-[9px] font-black text-indigo-500 uppercase tracking-[0.2em] mb-1 block">ARRIVAL</span>
               <span className="text-2xl font-black text-white tabular-nums leading-none">
                {etaToDest > 0 ? `${etaToDest.toFixed(0)}m` : '--'}
               </span>
            </div>
          </div>
          
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-slate-950/60 p-3 rounded-2xl border border-white/5 flex flex-col items-center">
              <span className="text-[8px] text-slate-600 font-black uppercase mb-1 flex items-center gap-1"><Gauge size={8} /> Velocity</span>
              <span className="text-base font-black text-slate-100 tabular-nums">{rider.speed.toFixed(0)}</span>
            </div>

            {!isMe ? (
              <>
                <div className="bg-slate-950/60 p-3 rounded-2xl border border-white/5 flex flex-col items-center">
                  <span className="text-[8px] text-slate-600 font-black uppercase mb-1 flex items-center gap-1"><Navigation size={8} /> Delta</span>
                  <span className="text-base font-black text-slate-100 tabular-nums">{distanceFromMe.toFixed(1)}</span>
                </div>
                <div className="bg-indigo-500/10 p-3 rounded-2xl border border-indigo-500/20 flex flex-col items-center">
                  <span className="text-[8px] text-indigo-400 font-black uppercase mb-1 flex items-center gap-1"><Timer size={8} /> Intercept</span>
                  <span className="text-base font-black text-white tabular-nums">{meetingTime ? `${meetingTime.toFixed(0)}m` : '--'}</span>
                </div>
              </>
            ) : (
              <div className="col-span-2 flex items-center justify-between bg-indigo-500/10 px-6 rounded-2xl border border-indigo-500/20">
                  <div className="flex items-center gap-2">
                    <Radio size={12} className="text-indigo-400 animate-pulse" />
                    <span className="text-[9px] font-black text-indigo-400 uppercase tracking-widest">Signal Locked</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Cpu size={12} className="text-indigo-400" />
                    <span className="text-[9px] font-black text-indigo-400 uppercase tracking-widest">Encrypted</span>
                  </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default RiderCard;
