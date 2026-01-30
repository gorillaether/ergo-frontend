"use client";

import { useAuth } from "../contexts/AuthContext";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { runMonteCarloSimulation, generateSampleFinancialState } from "@/lib/ergodicity";
import type { MonteCarloResult, SimulationParams } from "@/types/financial";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Area,
  AreaChart,
} from "recharts";

export default function Results() {
  const { user, loading, signOut } = useAuth();
  const router = useRouter();
  const [simulationResults, setSimulationResults] = useState<MonteCarloResult | null>(null);
  const [isRunning, setIsRunning] = useState(false);

  useEffect(() => {
    if (!loading && !user) {
      router.push("/");
    }
  }, [user, loading, router]);

  useEffect(() => {
    // Auto-run simulation on load
    if (user) {
      runSimulation();
    }
  }, [user]);

  const runSimulation = async () => {
    setIsRunning(true);
    
    // Simulate a delay for UX
    await new Promise(resolve => setTimeout(resolve, 1000));

    const sampleState = generateSampleFinancialState();
    
    const params: SimulationParams = {
      initialWealth: sampleState.netWorth,
      monthlyContribution: sampleState.monthlyCashFlow,
      monthlyWithdrawal: 0,
      timeHorizonYears: 30,
      numSimulations: 1000,
      allocations: sampleState.allocations,
    };

    const results = runMonteCarloSimulation(params);
    setSimulationResults(results);
    setIsRunning(false);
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

  // Prepare chart data
  const getPathsChartData = () => {
    if (!simulationResults) return [];
    
    const paths = simulationResults.paths.slice(0, 20); // Show 20 paths
    const numMonths = paths[0]?.length || 0;
    
    const chartData = [];
    for (let month = 0; month < numMonths; month += 12) { // Every year
      const dataPoint: any = { month: month / 12 };
      
      paths.forEach((path, idx) => {
        dataPoint[`path${idx}`] = path[month];
      });
      
      chartData.push(dataPoint);
    }
    
    return chartData;
  };

  const getDistributionData = () => {
    if (!simulationResults) return [];
    
    return [
      {
        name: "10th Percentile",
        value: simulationResults.percentile10,
        fill: "#ef4444",
      },
      {
        name: "Median",
        value: simulationResults.medianOutcome,
        fill: "#3b82f6",
      },
      {
        name: "90th Percentile",
        value: simulationResults.percentile90,
        fill: "#10b981",
      },
    ];
  };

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

      {/* Results Content */}
      <div className="container mx-auto px-6 py-8">
        <div className="mb-8 flex justify-between items-center">
          <div>
            <h1 className="text-4xl font-bold text-slate-900 mb-2">Monte Carlo Simulation</h1>
            <p className="text-slate-600">1,000 life paths simulated over 30 years</p>
          </div>
          <button
            onClick={runSimulation}
            disabled={isRunning}
            className="bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-700 transition disabled:bg-slate-400"
          >
            {isRunning ? "Running..." : "Re-run Simulation"}
          </button>
        </div>

        {isRunning && (
          <div className="bg-white rounded-lg border border-slate-200 p-12 text-center mb-8">
            <div className="text-6xl mb-4">🔄</div>
            <div className="text-xl font-semibold text-slate-900 mb-2">
              Running Monte Carlo Simulation...
            </div>
            <div className="text-slate-600">
              Generating 1,000 wealth paths
            </div>
          </div>
        )}

        {simulationResults && !isRunning && (
          <>
            {/* Key Metrics */}
            <div className="grid md:grid-cols-4 gap-6 mb-8">
              <div className="bg-white rounded-lg border border-slate-200 p-6">
                <div className="text-sm text-slate-600 mb-1">Median Outcome</div>
                <div className="text-3xl font-bold text-blue-600">
                  ${(simulationResults.medianOutcome / 1000000).toFixed(2)}M
                </div>
                <div className="text-sm text-slate-500 mt-1">50th percentile</div>
              </div>

              <div className="bg-white rounded-lg border border-slate-200 p-6">
                <div className="text-sm text-slate-600 mb-1">Ruin Probability</div>
                <div className="text-3xl font-bold text-red-600">
                  {(simulationResults.ruinProbability * 100).toFixed(2)}%
                </div>
                <div className="text-sm text-slate-500 mt-1">Chance of hitting $0</div>
              </div>

              <div className="bg-white rounded-lg border border-slate-200 p-6">
                <div className="text-sm text-slate-600 mb-1">Max Drawdown</div>
                <div className="text-3xl font-bold text-orange-600">
                  {(simulationResults.maxDrawdown * 100).toFixed(1)}%
                </div>
                <div className="text-sm text-slate-500 mt-1">Worst peak-to-trough</div>
              </div>

              <div className="bg-white rounded-lg border border-slate-200 p-6">
                <div className="text-sm text-slate-600 mb-1">Volatility Drag</div>
                <div className="text-3xl font-bold text-purple-600">
                  {(simulationResults.volatilityDrag * 100).toFixed(2)}%
                </div>
                <div className="text-sm text-slate-500 mt-1">Annual cost</div>
              </div>
            </div>

            {/* Wealth Paths Chart */}
            <div className="bg-white rounded-lg border border-slate-200 p-6 mb-8">
              <h2 className="text-2xl font-bold mb-6">Simulated Wealth Paths</h2>
              <p className="text-slate-600 mb-6">
                20 randomly selected paths from 1,000 simulations
              </p>
              <ResponsiveContainer width="100%" height={400}>
                <LineChart data={getPathsChartData()}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis 
                    dataKey="month" 
                    label={{ value: "Years", position: "insideBottom", offset: -5 }}
                  />
                  <YAxis 
                   label={{ value: "Wealth ($)", angle: -90, position: "insideLeft" }}
                   tickFormatter={(value) => `$${(value / 1000000).toFixed(1)}M`}
                 />
                 <Tooltip 
                   formatter={(value: any) => `$${value.toLocaleString()}`}
                   labelFormatter={(label) => `Year ${label}`}
                 />
                 {Array.from({ length: 20 }).map((_, idx) => (
                   <Line
                     key={idx}
                     type="monotone"
                     dataKey={`path${idx}`}
                     stroke={`hsl(${idx * 18}, 70%, 50%)`}
                     strokeWidth={1}
                     dot={false}
                     strokeOpacity={0.3}
                   />
                 ))}
               </LineChart>
             </ResponsiveContainer>
           </div>

           {/* Outcome Distribution */}
           <div className="bg-white rounded-lg border border-slate-200 p-6">
             <h2 className="text-2xl font-bold mb-6">Final Wealth Distribution</h2>
             <p className="text-slate-600 mb-6">
               Range of possible outcomes after 30 years
             </p>

             <div className="space-y-6">
                <div className="flex items-center gap-4">
                  <div className="w-32 text-sm font-medium text-slate-700">
                    10th Percentile
                  </div>
                  <div className="flex-1">
                    <div className="h-12 bg-red-500 rounded-lg flex items-center justify-end px-4"
                         style={{ width: `${(simulationResults.percentile10 / simulationResults.percentile90) * 100}%` }}>
                      <span className="text-white font-bold">
                        ${(simulationResults.percentile10 / 1000000).toFixed(2)}M
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="w-32 text-sm font-medium text-slate-700">
                    Median (50th)
                  </div>
                  <div className="flex-1">
                    <div className="h-12 bg-blue-500 rounded-lg flex items-center justify-end px-4"
                         style={{ width: `${(simulationResults.medianOutcome / simulationResults.percentile90) * 100}%` }}>
                      <span className="text-white font-bold">
                        ${(simulationResults.medianOutcome / 1000000).toFixed(2)}M
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="w-32 text-sm font-medium text-slate-700">
                    90th Percentile
                  </div>
                  <div className="flex-1">
                    <div className="h-12 bg-emerald-500 rounded-lg flex items-center justify-end px-4"
                         style={{ width: "100%" }}>
                      <span className="text-white font-bold">
                        ${(simulationResults.percentile90 / 1000000).toFixed(2)}M
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-6 p-4 bg-slate-50 rounded-lg">
                <p className="text-sm text-slate-700">
                  <span className="font-semibold">What this means:</span> There's a 10% chance you'll end up below ${(simulationResults.percentile10 / 1000000).toFixed(2)}M, 
                  a 50% chance you'll be around ${(simulationResults.medianOutcome / 1000000).toFixed(2)}M, 
                  and a 10% chance you'll exceed ${(simulationResults.percentile90 / 1000000).toFixed(2)}M.
                </p>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}