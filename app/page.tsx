"use client";

import { useAuth } from "./contexts/AuthContext";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function Home() {
  const { user, loading, signInWithGoogle } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (user && !loading) {
      router.push("/dashboard");
    }
  }, [user, loading, router]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">Loading...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Navigation */}
      <nav className="container mx-auto px-6 py-6">
        <div className="flex justify-between items-center">
          <div className="text-2xl font-bold text-white">Ergo Plan</div>
          <button
            onClick={signInWithGoogle}
            className="bg-white text-slate-900 px-6 py-2 rounded-lg font-semibold hover:bg-slate-100 transition"
          >
            Sign In
          </button>
        </div>
      </nav>

      {/* Hero Section */}
      <div className="container mx-auto px-6 py-20">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-6xl font-bold text-white mb-6">
            Financial Planning That
            <span className="block text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-emerald-400">
              Optimizes Reality
            </span>
          </h1>
          
          <p className="text-xl text-slate-300 mb-8 leading-relaxed">
            Traditional finance optimizes <span className="text-white font-semibold">expected returns</span>.
            <br />
            We optimize <span className="text-white font-semibold">lived outcomes</span>.
          </p>

          <div className="flex gap-4 justify-center mb-16">
            <button
              onClick={signInWithGoogle}
              className="bg-gradient-to-r from-blue-500 to-emerald-500 text-white px-8 py-4 rounded-lg font-semibold text-lg hover:shadow-xl transition"
            >
              Get Started Free
            </button>
            <button className="border border-slate-600 text-white px-8 py-4 rounded-lg font-semibold text-lg hover:bg-slate-800 transition">
              Learn More
            </button>
          </div>

          {/* Key Differentiators */}
          <div className="grid md:grid-cols-3 gap-8 text-left">
            <div className="bg-slate-800/50 p-6 rounded-lg border border-slate-700">
              <div className="text-3xl mb-3">📊</div>
              <h3 className="text-white font-semibold text-lg mb-2">Time-Average Growth</h3>
              <p className="text-slate-400">
                We calculate g ≈ μ - ½σ², the actual return you'll experience over time.
              </p>
            </div>

            <div className="bg-slate-800/50 p-6 rounded-lg border border-slate-700">
              <div className="text-3xl mb-3">⚠️</div>
              <h3 className="text-white font-semibold text-lg mb-2">Volatility Drag</h3>
              <p className="text-slate-400">
                See exactly how variance reduces your compound growth.
              </p>
            </div>

            <div className="bg-slate-800/50 p-6 rounded-lg border border-slate-700">
              <div className="text-3xl mb-3">🎯</div>
              <h3 className="text-white font-semibold text-lg mb-2">Kelly Optimization</h3>
              <p className="text-slate-400">
                Optimal position sizing for long-term survival and growth.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* How It Works */}
      <div className="container mx-auto px-6 py-20">
        <div className="max-w-3xl mx-auto">
          <h2 className="text-4xl font-bold text-white mb-12 text-center">
            How It Works
          </h2>

          <div className="space-y-8">
            <div className="flex gap-6">
              <div className="flex-shrink-0 w-12 h-12 bg-blue-500 rounded-full flex items-center justify-center text-white font-bold text-xl">
                1
              </div>
              <div>
                <h3 className="text-white font-semibold text-xl mb-2">Upload Your Documents</h3>
                <p className="text-slate-400">
                  Bank statements, brokerage accounts, financial plans. We'll extract the data automatically.
                </p>
              </div>
            </div>

            <div className="flex gap-6">
              <div className="flex-shrink-0 w-12 h-12 bg-emerald-500 rounded-full flex items-center justify-center text-white font-bold text-xl">
                2
              </div>
              <div>
                <h3 className="text-white font-semibold text-xl mb-2">Run Ergodic Simulations</h3>
                <p className="text-slate-400">
                  Monte Carlo analysis with thousands of life paths. See median outcomes, ruin probability, and drawdown risks.
                </p>
              </div>
            </div>

            <div className="flex gap-6">
              <div className="flex-shrink-0 w-12 h-12 bg-purple-500 rounded-full flex items-center justify-center text-white font-bold text-xl">
                3
              </div>
              <div>
                <h3 className="text-white font-semibold text-xl mb-2">Get Your AI Plan</h3>
                <p className="text-slate-400">
                  Personalized recommendations that maximize survival and long-term compounding.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* CTA Section */}
      <div className="container mx-auto px-6 py-20">
        <div className="max-w-3xl mx-auto text-center bg-gradient-to-r from-blue-500/10 to-emerald-500/10 border border-blue-500/20 rounded-2xl p-12">
          <h2 className="text-4xl font-bold text-white mb-4">
            Ready to Plan for Reality?
          </h2>
          <p className="text-slate-300 text-lg mb-8">
            Stop optimizing for expectations. Start optimizing for outcomes.
          </p>
          <button
            onClick={signInWithGoogle}
            className="bg-gradient-to-r from-blue-500 to-emerald-500 text-white px-8 py-4 rounded-lg font-semibold text-lg hover:shadow-xl transition"
          >
            Create Your Plan
          </button>
        </div>
      </div>

      {/* Footer */}
      <footer className="container mx-auto px-6 py-12 border-t border-slate-800">
        <div className="text-center text-slate-400">
          <p>© 2026 Ergo Plan. Built with ergodicity in mind.</p>
        </div>
      </footer>
    </div>
  );
}