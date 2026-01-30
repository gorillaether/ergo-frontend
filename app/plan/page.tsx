"use client";

import { useAuth } from "../contexts/AuthContext";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { generateSampleFinancialState, calculateErgodicityMetrics, runMonteCarloSimulation } from "@/lib/ergodicity";
import type { FinancialState, ErgodicityMetrics, MonteCarloResult, FinancialPlan } from "@/types/financial";

export default function Plan() {
  const { user, loading, signOut } = useAuth();
  const router = useRouter();
  const [isGenerating, setIsGenerating] = useState(false);
  const [plan, setPlan] = useState<FinancialPlan | null>(null);
  const [financialState, setFinancialState] = useState<FinancialState | null>(null);
  const [metrics, setMetrics] = useState<ErgodicityMetrics | null>(null);

  useEffect(() => {
    if (!loading && !user) {
      router.push("/");
    }
  }, [user, loading, router]);

  useEffect(() => {
    // Load sample data
    if (user) {
      const sampleState = generateSampleFinancialState();
      sampleState.userId = user.uid;
      setFinancialState(sampleState);

      const sampleMetrics = calculateErgodicityMetrics(sampleState);
      setMetrics(sampleMetrics);
    }
  }, [user]);

  const generatePlan = async () => {
    if (!user || !financialState) return;

    setIsGenerating(true);

    try {
      // Run simulation
      const simulationResults = runMonteCarloSimulation({
        initialWealth: financialState.netWorth,
        monthlyContribution: financialState.monthlyCashFlow,
        monthlyWithdrawal: 0,
        timeHorizonYears: 30,
        numSimulations: 5000,
        allocations: financialState.allocations,
      });

      // Call backend to generate plan with AI
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8080";
      const response = await fetch(`${apiUrl}/api/generate-plan`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          userId: user.uid,
          financialState: financialState,
          simulationResults: simulationResults,
          riskProfile: {
            maxDrawdown: 0.30,
            minLiquidity: 6,
            ruinThreshold: 0.05,
            kellyMultiplier: 0.5,
            timeHorizon: 30,
          },
        }),
      });

      if (!response.ok) {
        throw new Error("Plan generation failed");
      }

      const result = await response.json();
      setPlan(result.plan);
    } catch (error) {
      console.error("Error generating plan:", error);
      alert("Failed to generate plan. Please try again.");
    } finally {
      setIsGenerating(false);
    }
  };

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
            <div
              className="text-2xl font-bold text-slate-900 cursor-pointer"
              onClick={() => router.push("/dashboard")}
            >
              Ergo Plan
            </div>
            <div className="flex items-center gap-6">
              <button
                onClick={() => router.push("/dashboard")}
                className="text-slate-600 hover:text-slate-900 font-medium"
              >
                Dashboard
              </button>
              <button
                onClick={() => router.push("/upload")}
                className="text-slate-600 hover:text-slate-900 font-medium"
              >
                Upload
              </button>
              <button
                onClick={() => router.push("/results")}
                className="text-slate-600 hover:text-slate-900 font-medium"
              >
                Results
              </button>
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

      {/* Plan Content */}
      <div className="container mx-auto px-6 py-8">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-slate-900 mb-2">AI Financial Plan</h1>
          <p className="text-slate-600">
            Generate a personalized, ergodicity-aware financial plan powered by AI
          </p>
        </div>

        {!plan && financialState && metrics && (
          <div className="bg-white rounded-lg border border-slate-200 p-8 mb-8">
            <div className="text-center max-w-2xl mx-auto">
              <div className="text-6xl mb-6">🤖</div>
              <h2 className="text-2xl font-bold text-slate-900 mb-4">
                Ready to Generate Your Plan
              </h2>
              <p className="text-slate-600 mb-6">
                Our AI will analyze your financial state, run 5,000 Monte Carlo simulations,
                and create a personalized plan that optimizes for time-average outcomes.
              </p>

              <div className="grid md:grid-cols-3 gap-6 mb-8">
                <div className="bg-slate-50 p-4 rounded-lg">
                  <div className="text-sm text-slate-600 mb-1">Net Worth</div>
                  <div className="text-2xl font-bold text-slate-900">
                    ${(financialState.netWorth / 1000).toFixed(0)}K
                  </div>
                </div>
                <div className="bg-slate-50 p-4 rounded-lg">
                  <div className="text-sm text-slate-600 mb-1">Time-Average Growth</div>
                  <div className="text-2xl font-bold text-blue-600">
                    {(metrics.timeAverageGrowth * 100).toFixed(2)}%
                  </div>
                </div>
                <div className="bg-slate-50 p-4 rounded-lg">
                  <div className="text-sm text-slate-600 mb-1">Ruin Probability</div>
                  <div className="text-2xl font-bold text-orange-600">
                    {(metrics.ruinProbability * 100).toFixed(2)}%
                  </div>
                </div>
              </div>

              <button
                onClick={generatePlan}
                disabled={isGenerating}
                className="bg-gradient-to-r from-blue-500 to-emerald-500 text-white px-8 py-4 rounded-lg font-semibold text-lg hover:shadow-xl transition disabled:opacity-50"
              >
                {isGenerating ? "Generating Plan..." : "Generate AI Plan"}
              </button>
            </div>
          </div>
        )}

{isGenerating && (
          <div className="bg-white rounded-lg border border-slate-200 p-12 text-center mb-8">
            <div className="text-6xl mb-4 animate-pulse">🧠</div>
            <div className="text-xl font-semibold text-slate-900 mb-2">
              AI is Analyzing Your Financial Future...
            </div>
            <div className="text-slate-600 mb-4">
              Running 5,000 Monte Carlo simulations and generating personalized recommendations
            </div>
            <div className="max-w-md mx-auto">
              <div className="h-2 bg-slate-200 rounded-full overflow-hidden">
                <div className="h-full bg-gradient-to-r from-blue-500 to-emerald-500 animate-pulse" style={{ width: "60%" }} />
              </div>
            </div>
          </div>
        )}

        {plan && !isGenerating && (
          <>
            {/* Risk Flags */}
            {plan.riskFlags && plan.riskFlags.length > 0 && (
              <div className="bg-white rounded-lg border border-slate-200 p-6 mb-8">
                <h2 className="text-2xl font-bold mb-4">⚠️ Risk Alerts</h2>
                <div className="space-y-4">
                  {plan.riskFlags.map((flag, idx) => (
                    <div
                      key={idx}
                      className={`p-4 rounded-lg border-l-4 ${
                        flag.severity === "CRITICAL"
                          ? "bg-red-50 border-red-500"
                          : "bg-orange-50 border-orange-500"
                      }`}
                      >
                      <div className="font-semibold text-slate-900 mb-1">{flag.message}</div>
                      <div className="text-sm text-slate-600">
                        Current: {(flag.currentValue * 100).toFixed(2)}% | Target: {(flag.targetValue * 100).toFixed(2)}%
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* AI Narrative */}
            <div className="bg-white rounded-lg border border-slate-200 p-6 mb-8">
              <h2 className="text-2xl font-bold mb-4">📊 Your Personalized Plan</h2>
              <div className="prose max-w-none text-slate-700 whitespace-pre-wrap">
                {plan.narrative}
              </div>
            </div>

            {/* Recommendations */}
            {plan.recommendations && plan.recommendations.length > 0 && (
              <div className="bg-white rounded-lg border border-slate-200 p-6 mb-8">
                <h2 className="text-2xl font-bold mb-4">✅ Action Items</h2>
                <div className="space-y-4">
                  {plan.recommendations.map((rec) => (
                    <div key={rec.id} className="border border-slate-200 rounded-lg p-4">
                      <div className="flex items-start gap-4">
                        <div
                          className={`px-3 py-1 rounded text-xs font-semibold ${
                            rec.priority === "HIGH"
                              ? "bg-red-100 text-red-700"
                              : rec.priority === "MEDIUM"
                              ? "bg-orange-100 text-orange-700"
                              : "bg-blue-100 text-blue-700"
                          }`}
                        >
                          {rec.priority}
                        </div>
                        <div className="flex-1">
                          <div className="font-semibold text-slate-900 mb-1">{rec.title}</div>
                          <div className="text-sm text-slate-600 mb-2">{rec.description}</div>
                          <div className="text-sm text-slate-700">
                            <span className="font-medium">Action:</span> {rec.action}
                          </div>
                          <div className="text-sm text-emerald-600 mt-1">
                            <span className="font-medium">Impact:</span> {rec.impact}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Recommended Allocation */}
            <div className="bg-white rounded-lg border border-slate-200 p-6">
              <h2 className="text-2xl font-bold mb-4">🎯 Recommended Allocation</h2>
              <div className="grid md:grid-cols-3 gap-4">
                {Object.entries(plan.allocations).map(([asset, allocation]) => {
                  if (allocation === 0) return null;
                  return (
                    <div key={asset} className="bg-slate-50 p-4 rounded-lg">
                      <div className="text-sm text-slate-600 mb-1">
                        {asset.replace(/_/g, " ")}
                      </div>
                      <div className="text-2xl font-bold text-slate-900">
                        {(allocation * 100).toFixed(1)}%
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Generate Another Plan */}
            <div className="mt-8 text-center">
              <button
                onClick={() => setPlan(null)}
                className="bg-slate-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-slate-700 transition"
              >
                Generate New Plan
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}