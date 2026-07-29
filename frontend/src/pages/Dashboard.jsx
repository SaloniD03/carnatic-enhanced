import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";
import { Music4, Target, Percent, Mic2 } from "lucide-react";
import { dashboardApi } from "../api/client";
import { useAuth } from "../context/AuthContext";

function StatCard({ icon: Icon, label, value }) {
  return (
    <div className="glass-panel rounded-2xl p-5 flex items-center gap-4">
      <div className="w-12 h-12 rounded-xl bg-gold-500/10 flex items-center justify-center shrink-0">
        <Icon size={20} className="text-gold-400" />
      </div>
      <div>
        <p className="text-2xl font-bold text-white/90 font-display">{value}</p>
        <p className="text-xs text-white/50">{label}</p>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    dashboardApi
      .stats()
      .then((res) => setStats(res.data))
      .catch(() => setError("Could not load dashboard stats."));
  }, []);

  return (
    <div className="bg-radial-glow min-h-[calc(100vh-64px)] py-10 px-4">
      <div className="max-w-6xl mx-auto">
        <div className="flex items-center justify-between mb-8 fade-in flex-wrap gap-4">
          <div>
            <h1 className="font-display text-3xl font-bold gold-text mb-1">
              Welcome, {user?.username}
            </h1>
            <p className="text-white/50 text-sm">Here's your raga identification activity</p>
          </div>
          <Link to="/identify" className="btn-primary px-5 py-2.5 rounded-lg text-sm flex items-center gap-2">
            <Mic2 size={16} /> Identify a new Raga
          </Link>
        </div>

        {error && <p className="text-maroon-500 text-sm mb-4">{error}</p>}

        {stats && (
          <>
            <div className="grid sm:grid-cols-3 gap-4 mb-8">
              <StatCard icon={Music4} label="Total Predictions" value={stats.total_predictions} />
              <StatCard icon={Target} label="Unique Ragas Detected" value={stats.unique_ragas_detected} />
              <StatCard icon={Percent} label="Average Confidence" value={`${stats.average_confidence}%`} />
            </div>

            <div className="grid lg:grid-cols-5 gap-6">
              <div className="lg:col-span-3 glass-panel rounded-2xl p-6">
                <h2 className="font-display text-lg font-semibold text-gold-300 mb-4">
                  Raga Distribution
                </h2>
                {stats.raga_distribution.length === 0 ? (
                  <p className="text-white/40 text-sm py-10 text-center">
                    No predictions yet — try identifying a raga!
                  </p>
                ) : (
                  <ResponsiveContainer width="100%" height={280}>
                    <BarChart data={stats.raga_distribution} margin={{ left: -20 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                      <XAxis dataKey="raga" tick={{ fill: "#f6ecdf99", fontSize: 11 }} interval={0} angle={-30} textAnchor="end" height={70} />
                      <YAxis allowDecimals={false} tick={{ fill: "#f6ecdf99", fontSize: 11 }} />
                      <Tooltip
                        contentStyle={{ background: "#3d0f18", border: "1px solid rgba(224,184,79,0.3)", borderRadius: 8, color: "#f6ecdf" }}
                      />
                      <Bar dataKey="count" fill="#e0b84f" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>

              <div className="lg:col-span-2 glass-panel rounded-2xl p-6">
                <h2 className="font-display text-lg font-semibold text-gold-300 mb-4">
                  Recent Activity
                </h2>
                {stats.recent.length === 0 ? (
                  <p className="text-white/40 text-sm py-10 text-center">Nothing here yet.</p>
                ) : (
                  <div className="space-y-3">
                    {stats.recent.map((r) => (
                      <div key={r.id} className="flex items-center justify-between border-b border-white/5 pb-3 last:border-0">
                        <div>
                          <p className="text-sm font-medium text-white/85">{r.predicted_raga}</p>
                          <p className="text-xs text-white/40">
                            {new Date(r.created_at).toLocaleString()} · {r.source}
                          </p>
                        </div>
                        <span className="text-xs px-2 py-1 rounded-full bg-gold-500/10 text-gold-300">
                          {r.confidence}%
                        </span>
                      </div>
                    ))}
                  </div>
                )}
                <Link to="/history" className="block text-center text-xs text-gold-400 hover:underline mt-4">
                  View full history →
                </Link>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
