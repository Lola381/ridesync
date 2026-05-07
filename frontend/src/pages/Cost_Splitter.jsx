import { useState } from "react";
import Layout from "../components/Layout";

export default function Cost_Splitter() {
  const [totalCost, setTotalCost]   = useState("");
  const [members, setMembers]       = useState(2);
  const [tollCost, setTollCost]     = useState("");
  const [fuelPrice, setFuelPrice]   = useState("");
  const [distance, setDistance]     = useState("");

  const fuel = fuelPrice && distance ? (parseFloat(distance) / 12 * parseFloat(fuelPrice)) : 0;
  const toll = parseFloat(tollCost) || 0;
  const total = (parseFloat(totalCost) || 0) + fuel + toll;
  const perPerson = members > 0 ? (total / members).toFixed(2) : "0.00";

  return (
    <Layout>
      <main className="p-8 max-w-3xl mx-auto min-h-screen">
        <h2 className="text-2xl font-bold text-[#2D2D2A] mb-2">Cost Splitter</h2>
        <p className="text-sm text-zinc-400 mb-8">Calculate fair cost splits for your rideshare.</p>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Input card */}
          <div className="bg-white rounded-[24px] p-8 border border-zinc-100 shadow-[0_4px_20px_rgba(45,45,42,0.04)] space-y-5">
            <div>
              <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block mb-1.5">Base Ride Cost (₹)</label>
              <input className="w-full bg-zinc-50 border border-zinc-100 rounded-xl py-3 px-4 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-600/30"
                type="number" placeholder="e.g. 500" value={totalCost} onChange={e => setTotalCost(e.target.value)} />
            </div>
            <div>
              <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block mb-1.5">Toll Charges (₹)</label>
              <input className="w-full bg-zinc-50 border border-zinc-100 rounded-xl py-3 px-4 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-600/30"
                type="number" placeholder="0" value={tollCost} onChange={e => setTollCost(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block mb-1.5">Fuel ₹/L</label>
                <input className="w-full bg-zinc-50 border border-zinc-100 rounded-xl py-3 px-4 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-600/30"
                  type="number" placeholder="105" value={fuelPrice} onChange={e => setFuelPrice(e.target.value)} />
              </div>
              <div>
                <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block mb-1.5">Distance (km)</label>
                <input className="w-full bg-zinc-50 border border-zinc-100 rounded-xl py-3 px-4 text-sm focus:outline-none focus:ring-1 focus:ring-emerald-600/30"
                  type="number" placeholder="30" value={distance} onChange={e => setDistance(e.target.value)} />
              </div>
            </div>
            <div>
              <label className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block mb-1.5">Number of People</label>
              <div className="flex items-center gap-4 bg-zinc-50 border border-zinc-100 rounded-xl px-4 py-2">
                <button type="button" onClick={() => setMembers(m => Math.max(1, m - 1))} className="w-10 h-10 rounded-lg hover:bg-zinc-200 transition-colors flex items-center justify-center">
                  <span className="material-symbols-outlined">remove</span>
                </button>
                <span className="flex-1 text-center text-2xl font-bold text-[#2D2D2A]">{members}</span>
                <button type="button" onClick={() => setMembers(m => Math.min(10, m + 1))} className="w-10 h-10 rounded-lg hover:bg-zinc-200 transition-colors flex items-center justify-center">
                  <span className="material-symbols-outlined">add</span>
                </button>
              </div>
            </div>
          </div>

          {/* Result card */}
          <div className="space-y-6">
            <div className="bg-emerald-700 rounded-[24px] p-8 text-white shadow-xl">
              <p className="text-[10px] text-white/60 uppercase tracking-widest font-bold mb-2">Each Person Pays</p>
              <p className="text-5xl font-bold">₹{perPerson}</p>
              <div className="mt-6 space-y-2 text-sm text-white/70">
                <div className="flex justify-between"><span>Base cost</span><span>₹{parseFloat(totalCost) || 0}</span></div>
                {fuel > 0 && <div className="flex justify-between"><span>Fuel estimate</span><span>₹{fuel.toFixed(0)}</span></div>}
                {toll > 0 && <div className="flex justify-between"><span>Tolls</span><span>₹{toll}</span></div>}
                <div className="flex justify-between border-t border-white/20 pt-2 text-white font-bold">
                  <span>Total</span><span>₹{total.toFixed(0)}</span>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-[24px] p-6 border border-zinc-100 shadow-[0_4px_20px_rgba(45,45,42,0.04)]">
              <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-3">Split Among</p>
              <div className="flex gap-2 flex-wrap">
                {Array.from({ length: members }).map((_, i) => (
                  <div key={i} className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 font-bold text-xs">
                    P{i + 1}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>
    </Layout>
  );
}
