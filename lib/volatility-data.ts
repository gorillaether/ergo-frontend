// lib/volatility-data.ts

import type { AssetType } from "@/types/financial";

/**
 * Historical volatility and return data for major asset classes
 * Sources: Ibbotson SBBI (1926-2024), MSCI, Bloomberg, FRED
 * 
 * Volatility (sigma) = annualized standard deviation
 * Mean return (mu) = annualized arithmetic mean
 * 
 * Used for ergodicity calculations: g ≈ μ - ½σ²
 */

export interface AssetClassData {
  sigma: number; // Annualized volatility (standard deviation)
  mu: number; // Annualized mean return (arithmetic)
  source: string; // Data source
  timePeriod: string; // Historical period
  sharpeRatio?: number; // Optional: (mu - rf) / sigma
  maxDrawdown?: number; // Optional: Historical worst drawdown
}

export const ASSET_CLASS_VOLATILITY: Record<AssetType, AssetClassData> = {
  US_LARGE_CAP: {
    sigma: 0.18,
    mu: 0.10,
    source: "Ibbotson SBBI (S&P 500)",
    timePeriod: "1926-2024",
    sharpeRatio: 0.44,
    maxDrawdown: 0.51, // 2008-2009
  },

  US_SMALL_CAP: {
    sigma: 0.25,
    mu: 0.12,
    source: "Ibbotson SBBI (Small Cap Stocks)",
    timePeriod: "1926-2024",
    sharpeRatio: 0.48,
    maxDrawdown: 0.58,
  },

  INTL_DEVELOPED: {
    sigma: 0.20,
    mu: 0.08,
    source: "MSCI EAFE",
    timePeriod: "1970-2024",
    sharpeRatio: 0.30,
    maxDrawdown: 0.54,
  },

  EMERGING_MARKETS: {
    sigma: 0.30,
    mu: 0.09,
    source: "MSCI Emerging Markets",
    timePeriod: "1988-2024",
    sharpeRatio: 0.23,
    maxDrawdown: 0.62,
  },

  US_BONDS: {
    sigma: 0.06,
    mu: 0.05,
    source: "Bloomberg U.S. Aggregate Bond",
    timePeriod: "1976-2024",
    sharpeRatio: 0.50,
    maxDrawdown: 0.13,
  },

  TREASURY_10Y: {
    sigma: 0.08,
    mu: 0.04,
    source: "FRED 10-Year Treasury",
    timePeriod: "1962-2024",
    sharpeRatio: 0.25,
    maxDrawdown: 0.11,
  },

  TIPS: {
    sigma: 0.07,
    mu: 0.03,
    source: "Ibbotson TIPS",
    timePeriod: "1997-2024",
    sharpeRatio: 0.14,
    maxDrawdown: 0.12,
  },

  REAL_ESTATE: {
    sigma: 0.18,
    mu: 0.09,
    source: "NAREIT All REITs",
    timePeriod: "1972-2024",
    sharpeRatio: 0.39,
    maxDrawdown: 0.68, // 2007-2009
  },

  COMMODITIES: {
    sigma: 0.22,
    mu: 0.05,
    source: "S&P GSCI",
    timePeriod: "1970-2024",
    sharpeRatio: 0.09,
    maxDrawdown: 0.69,
  },

  CASH: {
    sigma: 0.01,
    mu: 0.03,
    source: "3-Month T-Bill",
    timePeriod: "1926-2024",
    sharpeRatio: 0.00,
    maxDrawdown: 0.00,
  },

  CRYPTO: {
    sigma: 0.80, // Extremely high volatility
    mu: 0.50, // Historically high but unreliable
    source: "Bitcoin Historical (speculative)",
    timePeriod: "2013-2024",
    sharpeRatio: 0.59,
    maxDrawdown: 0.83, // 2021-2022
  },

  OTHER: {
    sigma: 0.15,
    mu: 0.06,
    source: "Estimated (diversified alternatives)",
    timePeriod: "N/A",
    sharpeRatio: 0.27,
    maxDrawdown: 0.30,
  },
};

/**
 * Calculate time-average growth rate (ergodic return)
 * g ≈ μ - ½σ²
 * 
 * This is the actual compounded return an investor experiences over time,
 * accounting for volatility drag.
 */
export function calculateTimeAverageGrowth(mu: number, sigma: number): number {
    return mu - 0.5 * sigma ** 2;
  }
  
  /**
   * Calculate volatility drag (how much variance reduces compound growth)
   */
  export function calculateVolatilityDrag(sigma: number): number {
    return 0.5 * sigma ** 2;
  }
  
  /**
   * Get asset class data by type
   */
  export function getAssetData(assetType: AssetType): AssetClassData {
    return ASSET_CLASS_VOLATILITY[assetType];
  }
  
  /**
 * Calculate portfolio-level statistics given allocations
 */
export function calculatePortfolioStats(
    allocations: Record<AssetType, number>
  ): {
    portfolioMu: number;
    portfolioSigma: number;
    timeAverageGrowth: number;
    volatilityDrag: number;
  } {
    // Weighted average return
    let portfolioMu = 0;
    let portfolioVariance = 0;
  
    for (const [assetType, allocation] of Object.entries(allocations)) {
      if (allocation > 0) {
        const data = ASSET_CLASS_VOLATILITY[assetType as AssetType];
        portfolioMu += allocation * data.mu;
        // Simplified: assumes assets are uncorrelated (conservative)
        portfolioVariance += (allocation ** 2) * (data.sigma ** 2);
      }
    }
  
    const portfolioSigma = Math.sqrt(portfolioVariance);
    const timeAverageGrowth = calculateTimeAverageGrowth(portfolioMu, portfolioSigma);
    const volatilityDrag = calculateVolatilityDrag(portfolioSigma);

    return {
        portfolioMu,
        portfolioSigma,
        timeAverageGrowth,
        volatilityDrag,
      };
    }
    
    /**
     * Calculate Kelly fraction for optimal position sizing
     * Kelly = (μ - r) / σ²
     * where r = risk-free rate
     */
    export function calculateKellyFraction(
      mu: number,
      sigma: number,
      riskFreeRate: number = 0.03
    ): number {
      const excessReturn = mu - riskFreeRate;
      const variance = sigma ** 2;
      
      if (variance === 0) return 0;
      
      const kelly = excessReturn / variance;
      
      // Cap at 1.0 (100% allocation)
      return Math.min(Math.max(kelly, 0), 1.0);
    }

    /**
 * Get fractional Kelly (safety factor applied)
 * Default: half-Kelly (0.5x)
 */
export function getFractionalKelly(
    mu: number,
    sigma: number,
    kellyMultiplier: number = 0.5,
    riskFreeRate: number = 0.03
  ): number {
    const fullKelly = calculateKellyFraction(mu, sigma, riskFreeRate);
    return fullKelly * kellyMultiplier;
  }