// lib/ergodicity.ts

import type {
    AssetType,
    SimulationParams,
    MonteCarloResult,
    ErgodicityMetrics,
    FinancialState,
  } from "@/types/financial";
  import {
    getAssetData,
    calculatePortfolioStats,
    calculateKellyFraction,
    getFractionalKelly,
  } from "@/lib/volatility-data";
  
  /**
   * Core ergodicity engine for financial simulations
   * 
   * Key concept: Traditional finance optimizes ensemble averages (expected returns).
   * Ergodic finance optimizes time averages (actual lived outcomes).
   * 
   * This engine computes:
   * - Time-average growth (g ≈ μ - ½σ²)
   * - Monte Carlo path simulations
   * - Volatility drag
   * - Kelly optimal sizing
   * - Ruin probability
   * - Drawdown statistics
   */

  // ============================================================================
// Monte Carlo Simulation Engine
// ============================================================================

/**
 * Run Monte Carlo simulation of wealth paths
 * 
 * @param params - Simulation parameters
 * @returns Monte Carlo results with paths and statistics
 */
export function runMonteCarloSimulation(
    params: SimulationParams
  ): MonteCarloResult {
    const {
      initialWealth,
      monthlyContribution,
      monthlyWithdrawal,
      timeHorizonYears,
      numSimulations,
      allocations,
    } = params;
  
    // Get portfolio statistics
    const { portfolioMu, portfolioSigma } = calculatePortfolioStats(allocations);
  
    // Convert annual stats to monthly
    const monthlyMu = portfolioMu / 12;
    const monthlySigma = portfolioSigma / Math.sqrt(12);
    const numMonths = timeHorizonYears * 12;
  
    const paths: number[][] = [];
    let ruinCount = 0;
    const finalWealths: number[] = [];
    const maxDrawdowns: number[] = [];

    // Run simulations
  for (let sim = 0; sim < numSimulations; sim++) {
    const path = simulateSinglePath(
      initialWealth,
      monthlyContribution,
      monthlyWithdrawal,
      numMonths,
      monthlyMu,
      monthlySigma
    );

    paths.push(path);
    finalWealths.push(path[path.length - 1]);

    // Check for ruin (wealth hits zero)
    if (path.some((w) => w <= 0)) {
      ruinCount++;
    }

    // Calculate max drawdown for this path
    const drawdown = calculateMaxDrawdown(path);
    maxDrawdowns.push(drawdown);
  }

  // Calculate statistics
  finalWealths.sort((a, b) => a - b);
  const medianOutcome = percentile(finalWealths, 0.5);
  const percentile10 = percentile(finalWealths, 0.1);
  const percentile90 = percentile(finalWealths, 0.9);
  const ruinProbability = ruinCount / numSimulations;
  const maxDrawdown = Math.max(...maxDrawdowns);
  const volatilityDrag = 0.5 * portfolioSigma ** 2;

  return {
    paths,
    medianOutcome,
    percentile10,
    percentile90,
    ruinProbability,
    maxDrawdown,
    volatilityDrag,
  };
}

/**
 * Simulate a single wealth path with contributions/withdrawals
 */
function simulateSinglePath(
  initialWealth: number,
  monthlyContribution: number,
  monthlyWithdrawal: number,
  numMonths: number,
  monthlyMu: number,
  monthlySigma: number
): number[] {
  const path: number[] = [initialWealth];
  let wealth = initialWealth;

  for (let month = 1; month <= numMonths; month++) {
    // Generate random return (normal distribution)
    const monthlyReturn = randomNormal(monthlyMu, monthlySigma);

    // Apply return
    wealth = wealth * (1 + monthlyReturn);

    // Add contribution / subtract withdrawal
    wealth = wealth + monthlyContribution - monthlyWithdrawal;

    // Wealth cannot go negative (ruin)
    wealth = Math.max(wealth, 0);

    path.push(wealth);
  }

  return path;
}

/**
 * Calculate maximum drawdown from peak
 */
function calculateMaxDrawdown(path: number[]): number {
  let maxDrawdown = 0;
  let peak = path[0];

  for (const wealth of path) {
    if (wealth > peak) {
      peak = wealth;
    }
    const drawdown = (peak - wealth) / peak;
    if (drawdown > maxDrawdown) {
      maxDrawdown = drawdown;
    }
  }

  return maxDrawdown;
}

/**
 * Calculate time to recover from max drawdown
 */
function calculateRecoveryTime(path: number[]): number {
  let peak = path[0];
  let peakIndex = 0;
  let maxDrawdown = 0;
  let maxDrawdownIndex = 0;

  // Find max drawdown point
  for (let i = 0; i < path.length; i++) {
    if (path[i] > peak) {
      peak = path[i];
      peakIndex = i;
    }
    const drawdown = (peak - path[i]) / peak;
    if (drawdown > maxDrawdown) {
      maxDrawdown = drawdown;
      maxDrawdownIndex = i;
    }
  }

  // Find recovery point (when wealth exceeds previous peak)
  for (let i = maxDrawdownIndex; i < path.length; i++) {
    if (path[i] >= peak) {
      return i - maxDrawdownIndex; // Months to recover
    }
  }

  // Never recovered
  return path.length - maxDrawdownIndex;
}

// ============================================================================
// Ergodicity Metrics Calculation
// ============================================================================

/**
 * Calculate comprehensive ergodicity metrics for a financial state
 */
export function calculateErgodicityMetrics(
  financialState: FinancialState,
  timeHorizonYears: number = 30,
  kellyMultiplier: number = 0.5
): ErgodicityMetrics {
  const { allocations, netWorth, monthlyCashFlow } = financialState;

  // Portfolio stats
  const { portfolioMu, portfolioSigma, timeAverageGrowth, volatilityDrag } =
    calculatePortfolioStats(allocations);

  // Kelly fraction
  const fullKelly = calculateKellyFraction(portfolioMu, portfolioSigma);
  const kellyFraction = getFractionalKelly(
    portfolioMu,
    portfolioSigma,
    kellyMultiplier
  );

  // Run quick simulation for ruin probability and drawdown
  const quickSim = runMonteCarloSimulation({
    initialWealth: netWorth,
    monthlyContribution: Math.max(monthlyCashFlow, 0),
    monthlyWithdrawal: Math.max(-monthlyCashFlow, 0),
    timeHorizonYears,
    numSimulations: 1000, // Quick estimate
    allocations,
  });

  // Calculate recovery time from a representative path
  const medianPathIndex = Math.floor(quickSim.paths.length / 2);
  const recoveryTime = calculateRecoveryTime(quickSim.paths[medianPathIndex]);

  return {
    timeAverageGrowth,
    ensembleAverage: portfolioMu,
    volatilityDrag,
    kellyFraction,
    ruinProbability: quickSim.ruinProbability,
    maxDrawdown: quickSim.maxDrawdown,
    recoveryTime,
  };
}

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Generate random number from normal distribution
 * Using Box-Muller transform
 */
function randomNormal(mean: number, stdDev: number): number {
    const u1 = Math.random();
    const u2 = Math.random();
    const z0 = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
    return z0 * stdDev + mean;
  }
  
  /**
   * Calculate percentile of sorted array
   */
  function percentile(sortedArray: number[], p: number): number {
    if (sortedArray.length === 0) return 0;
    const index = Math.floor(sortedArray.length * p);
    return sortedArray[Math.min(index, sortedArray.length - 1)];
  }
  
  /**
   * Validate allocations sum to 1.0 (100%)
   */
  export function validateAllocations(
    allocations: Record<AssetType, number>
  ): boolean {
    const sum = Object.values(allocations).reduce((acc, val) => acc + val, 0);
    return Math.abs(sum - 1.0) < 0.001; // Allow small floating point error
  }

  /**
 * Normalize allocations to sum to 1.0
 */
export function normalizeAllocations(
    allocations: Record<AssetType, number>
  ): Record<AssetType, number> {
    const sum = Object.values(allocations).reduce((acc, val) => acc + val, 0);
    
    if (sum === 0) return allocations;
    
    const normalized: Record<string, number> = {};
    for (const [key, value] of Object.entries(allocations)) {
      normalized[key] = value / sum;
    }
    
    return normalized as Record<AssetType, number>;
  }
  
  /**
   * Check if financial plan violates survival constraints
   */
  export function checkSurvivalConstraints(
    metrics: ErgodicityMetrics,
    maxDrawdown: number = 0.30,
    maxRuinProbability: number = 0.05
  ): { valid: boolean; violations: string[] } {
    const violations: string[] = [];
  
    if (metrics.maxDrawdown > maxDrawdown) {
      violations.push(
        `Max drawdown ${(metrics.maxDrawdown * 100).toFixed(1)}% exceeds limit ${(maxDrawdown * 100).toFixed(1)}%`
      );
    }

    if (metrics.ruinProbability > maxRuinProbability) {
        violations.push(
          `Ruin probability ${(metrics.ruinProbability * 100).toFixed(1)}% exceeds limit ${(maxRuinProbability * 100).toFixed(1)}%`
        );
      }
    
      return {
        valid: violations.length === 0,
        violations,
      };
    }
    
    /**
     * Generate sample financial state for testing
     */
    export function generateSampleFinancialState(): FinancialState {
      return {
        userId: "test-user",
        timestamp: Date.now(),
        assets: [
          {
            id: "1",
            name: "401(k)",
            type: "US_LARGE_CAP",
            value: 200000,
            allocation: 0.60,
          },
          {
            id: "2",
            name: "Bonds",
            type: "US_BONDS",
            value: 80000,
            allocation: 0.30,
          },
          {
            id: "3",
        name: "Cash",
        type: "CASH",
        value: 20000,
        allocation: 0.10,
      },
    ],
    liabilities: [],
    income: [
      {
        id: "1",
        source: "Salary",
        amount: 10000,
        frequency: "MONTHLY",
        type: "SALARY",
      },
    ],
    expenses: [
      {
        id: "1",
        category: "Housing",
        amount: 3000,
        frequency: "MONTHLY",
        essential: true,
      },
      {
        id: "2",
        category: "Other",
        amount: 2000,
        frequency: "MONTHLY",
        essential: false,
      },
    ],
    netWorth: 300000,
    monthlyCashFlow: 5000,
    savingsRate: 0.50,
    emergencyFund: 20000,
    allocations: {
      US_LARGE_CAP: 0.60,
      US_SMALL_CAP: 0.0,
      INTL_DEVELOPED: 0.0,
      EMERGING_MARKETS: 0.0,
      US_BONDS: 0.30,
      TREASURY_10Y: 0.0,
      TIPS: 0.0,
      REAL_ESTATE: 0.0,
      COMMODITIES: 0.0,
      CASH: 0.10,
      CRYPTO: 0.0,
      OTHER: 0.0,
    },
  };
}
  