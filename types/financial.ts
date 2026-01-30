// types/financial.ts

/**
 * Core financial data types for ergodicity-aware financial planning
 */

// ============================================================================
// Asset & Liability Types
// ============================================================================

export interface Asset {
    id: string;
    name: string;
    type: AssetType;
    value: number;
    allocation?: number; // Percentage of portfolio
    historicalReturn?: number;
    volatility?: number;
  }
  
  export type AssetType =
    | "US_LARGE_CAP"
    | "US_SMALL_CAP"
    | "INTL_DEVELOPED"
    | "EMERGING_MARKETS"
    | "US_BONDS"
    | "TREASURY_10Y"
    | "TIPS"
    | "REAL_ESTATE"
    | "COMMODITIES"
    | "CASH"
    | "CRYPTO"
    | "OTHER";

    export interface Liability {
        id: string;
        name: string;
        type: LiabilityType;
        balance: number;
        interestRate: number;
        minimumPayment?: number;
      }
      
      export type LiabilityType =
        | "MORTGAGE"
        | "STUDENT_LOAN"
        | "AUTO_LOAN"
        | "CREDIT_CARD"
        | "PERSONAL_LOAN"
        | "OTHER";
      
      // ============================================================================
      // Cash Flow Types
      // ============================================================================
      
      export interface Income {
        id: string;
        source: string;
        amount: number;
        frequency: Frequency;
        type: IncomeType;
      }
      
      export type IncomeType = "SALARY" | "BONUS" | "INVESTMENT" | "BUSINESS" | "OTHER";

      export interface Expense {
        id: string;
        category: string;
        amount: number;
        frequency: Frequency;
        essential: boolean;
      }
      
      export type Frequency = "MONTHLY" | "QUARTERLY" | "ANNUALLY" | "ONE_TIME";
      
      // ============================================================================
      // Financial State (Canonical Schema)
      // ============================================================================
      
      export interface FinancialState {
        userId: string;
        timestamp: number;
        assets: Asset[];
        liabilities: Liability[];
        income: Income[];
        expenses: Expense[];
        netWorth: number;
        monthlyCashFlow: number;
        savingsRate: number;
        emergencyFund: number;
        allocations: Record<AssetType, number>; // Percentage breakdown
      }
      
      // ============================================================================
      // Ergodicity Layer Types
      // ============================================================================

      export interface ErgodicityMetrics {
        timeAverageGrowth: number; // g ≈ μ - ½σ²
        ensembleAverage: number; // Traditional expected return
        volatilityDrag: number; // How much variance reduces growth
        kellyFraction: number; // Optimal position size
        ruinProbability: number; // Probability of hitting zero
        maxDrawdown: number; // Worst peak-to-trough decline
        recoveryTime: number; // Months to recover from max drawdown
      }
      
      export interface MonteCarloResult {
        paths: number[][]; // Array of simulated wealth paths
        medianOutcome: number;
        percentile10: number; // 10th percentile (bad luck)
        percentile90: number; // 90th percentile (good luck)
        ruinProbability: number;
        maxDrawdown: number;
        volatilityDrag: number;
      }
      
      export interface SimulationParams {
        initialWealth: number;
        monthlyContribution: number;
        monthlyWithdrawal: number;
        timeHorizonYears: number;
        numSimulations: number;
        allocations: Record<AssetType, number>;
      }
      
      // ============================================================================
      // Risk Profile & Constraints
      // ============================================================================

      export interface RiskProfile {
        maxDrawdown: number; // e.g., 0.30 = 30% max loss
        minLiquidity: number; // Months of expenses in cash
        ruinThreshold: number; // Max acceptable ruin probability
        kellyMultiplier: number; // Safety factor (0.5 = half Kelly)
        timeHorizon: number; // Years until goal
      }
      
      export interface SurvivalConstraints {
        maxDrawdown: number;
        minEmergencyFund: number; // In months
        maxRuinProbability: number;
        minCashAllocation: number;
      }
      
      // ============================================================================
      // AI Financial Plan Output
      // ============================================================================
      
      export interface FinancialPlan {
        userId: string;
        createdAt: number;
        financialState: FinancialState;
        ergodicityMetrics: ErgodicityMetrics;
        recommendations: Recommendation[];
        allocations: Record<AssetType, number>;
        riskFlags: RiskFlag[];
        narrative: string; // Natural language explanation
      }

      export interface Recommendation {
        id: string;
        priority: "HIGH" | "MEDIUM" | "LOW";
        category: RecommendationCategory;
        title: string;
        description: string;
        impact: string; // Expected outcome
        action: string; // Specific step to take
      }
      
      export type RecommendationCategory =
        | "ALLOCATION"
        | "RISK_MANAGEMENT"
        | "CASH_FLOW"
        | "DEBT"
        | "SAVINGS"
        | "REBALANCING";
      
      export interface RiskFlag {
        severity: "CRITICAL" | "WARNING" | "INFO";
        message: string;
        metric: string;
        currentValue: number;
        targetValue: number;
      }
      
      // ============================================================================
      // Document Parsing Types
      // ============================================================================
      
      export interface ParsedDocument {
        id: string;
        userId: string;
        fileName: string;
        fileType: string;
        uploadedAt: number;
        parsedAt: number;
        extractedData: Partial<FinancialState>;
        confidence: number; // 0-1 score from AI
        requiresReview: boolean;
      }
      
      export interface DocumentMetadata {
        id: string;
        userId: string;
        fileName: string;
        fileSize: number;
        fileType: string;
        uploadedAt: number;
        status: "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED";
        storageUrl: string;
      }