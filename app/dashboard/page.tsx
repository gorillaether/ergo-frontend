"use client";

import { useAuth } from "../contexts/AuthContext";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { generateSampleFinancialState } from "@/lib/ergodicity";
import { calculateErgodicityMetrics } from "@/lib/ergodicity";
import type { FinancialState, ErgodicityMetrics } from "@/types/financial";

export default function Dashboard() {
  const { user, loading, signOut } = useAuth();
  const router = useRouter();
  const [financialState, setFinancialState] = useState<FinancialState | null>(null);
  const [metrics, setMetrics] = useState<ErgodicityMetrics | null>(null);

  useEffect(() => {
    if (!loading && !user) {
      router.push("/");
    }
  }, [user, loading, router]);

  useEffect(() => {
    // Load sample data for demo
    if (user) {
      const sampleState = generateSampleFinancialState();
      sampleState.userId = user.uid;
      setFinancialState(sampleState);

      const sampleMetrics = calculateErgodicityMetrics(sampleState);
      setMetrics(sampleMetrics);
    }
  }, [user]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-xl">Loading...</div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Navigation */}
      <nav className="bg-white border-b border-slate-200">
        <div className="container mx-auto px-6 py-4">
          <div className="flex justify-between items-center">
            <div className="text-2xl font-bold text-slate-900">Ergo Plan</div>
            <div className="flex items-center gap-4">
              <span className="text-slate-600">{user.email}</span>
              <button
                onClick={signOut}
                className="text-slate-600 hover:text-slate-900 font-medium"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Dashboard Content */}
      <div className="container mx-auto px-6 py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-slate-900 mb-2">Dashboard</h1>
          <p className="text-slate-600">Your ergodicity-aware financial overview</p>
        </div>

        {/* Quick Actions */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          <button
            onClick={() => router.push("/upload")}
            className="bg-white p-6 rounded-lg border-2 border-slate-200 hover:border-blue-500 transition text-left"
          >
            <div className="text-3xl mb-3">📄</div>
            <h3 className="font-semibold text-lg mb-2">Upload Documents</h3>
            <p className="text-slate-600 text-sm">
              Add bank statements or financial plans
            </p>
          </button>

          <button
            onClick={() => router.push("/results")}
            className="bg-white p-6 rounded-lg border-2 border-slate-200 hover:border-blue-500 transition text-left"
          >
            <div className="text-3xl mb-3">📊</div>
            <h3 className="font-semibold text-lg mb-2">View Simulations</h3>
            <p className="text-slate-600 text-sm">
              See your Monte Carlo results
            </p>
          </button>

          <button
            onClick={() => router.push("/plan")}
            className="bg-white p-6 rounded-lg border-2 border-slate-200 hover:border-blue-500 transition text-left"
          >
            <div className="text-3xl mb-3">🎯</div>
            <h3 className="font-semibold text-lg mb-2">Generate Plan</h3>
            <p className="text-slate-600 text-sm">
              Get AI-powered recommendations
            </p>
          </button>
        </div>

        {/* Ergodicity Metrics */}
        {metrics && financialState && (
          <>
            <div className="bg-white rounded-lg border border-slate-200 p-6 mb-8">
              <h2 className="text-2xl font-bold mb-6">Financial Overview</h2>
              <div className="grid md:grid-cols-4 gap-6">
                <div>
                  <div className="text-sm text-slate-600 mb-1">Net Worth</div>
                  <div className="text-2xl font-bold text-slate-900">
                    ${financialState.netWorth.toLocaleString()}
                  </div>
                </div>
                <div>
                  <div className="text-sm text-slate-600 mb-1">Monthly Cash Flow</div>
                  <div className="text-2xl font-bold text-emerald-600">
                    +${financialState.monthlyCashFlow.toLocaleString()}
                  </div>
                </div>
                <div>
                <div className="text-sm text-slate-600 mb-1">Savings Rate</div>
                  <div className="text-2xl font-bold text-blue-600">
                    {(financialState.savingsRate * 100).toFixed(0)}%
                  </div>
                </div>
                <div>
                  <div className="text-sm text-slate-600 mb-1">Emergency Fund</div>
                  <div className="text-2xl font-bold text-slate-900">
                    ${financialState.emergencyFund.toLocaleString()}
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg border border-slate-200 p-6">
              <h2 className="text-2xl font-bold mb-6">Ergodicity Metrics</h2>
              <div className="grid md:grid-cols-3 gap-6">
                <div className="border-l-4 border-blue-500 pl-4">
                  <div className="text-sm text-slate-600 mb-1">Time-Average Growth</div>
                  <div className="text-3xl font-bold text-blue-600 mb-1">
                    {(metrics.timeAverageGrowth * 100).toFixed(2)}%
                  </div>
                  <div className="text-sm text-slate-500">
                    Actual lived return
                  </div>
                </div>

                <div className="border-l-4 border-slate-400 pl-4">
                  <div className="text-sm text-slate-600 mb-1">Ensemble Average</div>
                  <div className="text-3xl font-bold text-slate-600 mb-1">
                    {(metrics.ensembleAverage * 100).toFixed(2)}%
                  </div>
                  <div className="text-sm text-slate-500">
                    Traditional expected return
                  </div>
                </div>

                <div className="border-l-4 border-red-500 pl-4">
                  <div className="text-sm text-slate-600 mb-1">Volatility Drag</div>
                  <div className="text-3xl font-bold text-red-600 mb-1">
                    -{(metrics.volatilityDrag * 100).toFixed(2)}%
                  </div>
                  <div className="text-sm text-slate-500">
                    Cost of variance
                  </div>
                </div>

                <div className="border-l-4 border-emerald-500 pl-4">
                  <div className="text-sm text-slate-600 mb-1">Kelly Fraction</div>
                  <div className="text-3xl font-bold text-emerald-600 mb-1">
                    {(metrics.kellyFraction * 100).toFixed(1)}%
                  </div>
                  <div className="text-sm text-slate-500">
                    Optimal position size
                  </div>
                </div>

                <div className="border-l-4 border-orange-500 pl-4">
                  <div className="text-sm text-slate-600 mb-1">Ruin Probability</div>
                  <div className="text-3xl font-bold text-orange-600 mb-1">
                    {(metrics.ruinProbability * 100).toFixed(2)}%
                  </div>
                  <div className="text-sm text-slate-500">
                    Chance of hitting zero
                  </div>
                </div>

                <div className="border-l-4 border-purple-500 pl-4">
                  <div className="text-sm text-slate-600 mb-1">Max Drawdown</div>
                  <div className="text-3xl font-bold text-purple-600 mb-1">
                    {(metrics.maxDrawdown * 100).toFixed(1)}%
                  </div>
                  <div className="text-sm text-slate-500">
                    Worst peak-to-trough
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}