// Smart Decision Engine
// Provides clear, actionable recommendations: Buy, Sell, or Wait
// Estimates optimal entry/exit time and appropriate trade volume

class SmartDecisionEngine {
  constructor() {
    this.riskProfiles = {
      conservative: {
        maxRisk: 0.02,
        minConfidence: 0.8,
        positionSize: 0.1,
        stopLoss: 0.03,
        takeProfit: 0.06
      },
      balanced: {
        maxRisk: 0.05,
        minConfidence: 0.7,
        positionSize: 0.2,
        stopLoss: 0.05,
        takeProfit: 0.1
      },
      aggressive: {
        maxRisk: 0.1,
        minConfidence: 0.6,
        positionSize: 0.3,
        stopLoss: 0.08,
        takeProfit: 0.15
      }
    };
    
    this.decisionHistory = [];
    this.performanceMetrics = {
      totalTrades: 0,
      winRate: 0,
      avgReturn: 0,
      maxDrawdown: 0
    };
  }

  // Generate trading decision based on market analysis
  generateDecision(marketAnalysis, riskProfile = 'balanced', portfolioValue = 10000) {
    if (!marketAnalysis) {
      return this.createWaitDecision('Insufficient market data');
    }

    const profile = this.riskProfiles[riskProfile];
    const opportunities = marketAnalysis.opportunities || [];
    const sentiment = marketAnalysis.marketSentiment || { sentiment: 'neutral', score: 0.5 };
    
    // Analyze each opportunity
    const decisions = opportunities.map(opportunity => {
      return this.analyzeOpportunity(opportunity, profile, portfolioValue, sentiment);
    }).filter(decision => decision !== null);

    // Select best decision
    const bestDecision = this.selectBestDecision(decisions, profile);
    
    if (bestDecision) {
      this.decisionHistory.push({
        ...bestDecision,
        timestamp: Date.now(),
        marketConditions: {
          sentiment: sentiment.sentiment,
          volatility: this.getAverageVolatility(marketAnalysis.volatility)
        }
      });
    }

    return bestDecision || this.createWaitDecision('No suitable opportunities found');
  }

  // Analyze individual trading opportunity
  analyzeOpportunity(opportunity, profile, portfolioValue, sentiment) {
    const {
      symbol,
      type,
      potential,
      risk,
      confidence,
      timeframe
    } = opportunity;

    // Check if confidence meets minimum threshold
    if (confidence < profile.minConfidence) {
      return null;
    }

    // Calculate risk-adjusted score
    const riskScore = this.calculateRiskScore(risk, potential, confidence);
    if (riskScore > profile.maxRisk) {
      return null;
    }

    // Determine action based on opportunity type and market sentiment
    const action = this.determineAction(type, sentiment, confidence);
    if (action === 'WAIT') {
      return null;
    }

    // Calculate position size and risk management
    const positionSize = this.calculatePositionSize(
      portfolioValue,
      riskScore,
      profile.positionSize,
      confidence
    );

    const entryTiming = this.calculateEntryTiming(type, timeframe, confidence);
    const exitStrategy = this.calculateExitStrategy(action, potential, profile);

    return {
      action,
      symbol,
      confidence: Math.round(confidence * 100),
      reasoning: this.generateReasoning(opportunity, sentiment, action),
      riskScore: Math.round(riskScore * 100),
      
      // Position details
      positionSize: Math.round(positionSize),
      positionPercentage: Math.round((positionSize / portfolioValue) * 100),
      
      // Timing
      entryTiming,
      estimatedDuration: this.estimateDuration(timeframe),
      
      // Risk management
      stopLoss: exitStrategy.stopLoss,
      takeProfit: exitStrategy.takeProfit,
      riskRewardRatio: exitStrategy.riskRewardRatio,
      
      // Potential outcomes
      potentialProfit: Math.round(positionSize * potential),
      potentialLoss: Math.round(positionSize * exitStrategy.stopLoss),
      
      // Metadata
      opportunityType: type,
      timeframe,
      marketSentiment: sentiment.sentiment
    };
  }

  // Determine trading action
  determineAction(opportunityType, sentiment, confidence) {
    // Conservative approach during uncertain market conditions
    if (sentiment.score < 0.3 || sentiment.score > 0.7) {
      if (confidence < 0.8) return 'WAIT';
    }

    switch (opportunityType) {
      case 'oversold_bounce':
        return sentiment.sentiment !== 'bearish' ? 'BUY' : 'WAIT';
      
      case 'momentum_continuation':
        return sentiment.sentiment === 'bullish' ? 'BUY' : 'WAIT';
      
      case 'breakout_trade':
        return confidence > 0.75 ? 'BUY' : 'WAIT';
      
      case 'bearish_breakdown':
        return sentiment.sentiment === 'bearish' ? 'SELL' : 'WAIT';
      
      default:
        return 'WAIT';
    }
  }

  // Calculate risk score
  calculateRiskScore(riskLevel, potential, confidence) {
    const riskMultipliers = {
      low: 0.5,
      medium: 1.0,
      high: 1.5
    };

    const baseRisk = riskMultipliers[riskLevel] || 1.0;
    const confidenceAdjustment = 1 - confidence; // Lower confidence = higher risk
    const potentialAdjustment = Math.min(potential / 0.1, 2); // Cap at 2x

    return (baseRisk * (1 + confidenceAdjustment) * potentialAdjustment) / 10;
  }

  // Calculate optimal position size
  calculatePositionSize(portfolioValue, riskScore, basePositionSize, confidence) {
    // Kelly Criterion inspired position sizing
    const kellyFraction = (confidence - 0.5) * 2; // Convert to -1 to 1 range
    const adjustedKelly = Math.max(0, Math.min(kellyFraction, 0.25)); // Cap at 25%
    
    // Risk-adjusted position size
    const riskAdjustedSize = basePositionSize * (1 - riskScore);
    
    // Final position size
    const finalSize = portfolioValue * Math.min(adjustedKelly, riskAdjustedSize);
    
    return Math.max(finalSize, portfolioValue * 0.01); // Minimum 1% position
  }

  // Calculate entry timing
  calculateEntryTiming(opportunityType, timeframe, confidence) {
    const timingStrategies = {
      'oversold_bounce': 'Immediate - Market oversold',
      'momentum_continuation': 'On next pullback - Ride momentum',
      'breakout_trade': 'On volume confirmation - Wait for breakout',
      'bearish_breakdown': 'On bounce failure - Short on weakness'
    };

    const urgency = confidence > 0.8 ? 'High' : confidence > 0.7 ? 'Medium' : 'Low';
    
    return {
      strategy: timingStrategies[opportunityType] || 'Wait for confirmation',
      urgency,
      timeWindow: this.getTimeWindow(timeframe, urgency)
    };
  }

  // Get time window for entry
  getTimeWindow(timeframe, urgency) {
    const windows = {
      short: { High: '5-15 minutes', Medium: '15-30 minutes', Low: '30-60 minutes' },
      medium: { High: '1-4 hours', Medium: '4-8 hours', Low: '8-24 hours' },
      long: { High: '1-2 days', Medium: '2-5 days', Low: '5-10 days' }
    };

    return windows[timeframe]?.[urgency] || '1-4 hours';
  }

  // Calculate exit strategy
  calculateExitStrategy(action, potential, profile) {
    const stopLoss = profile.stopLoss;
    const takeProfit = Math.min(potential * 0.8, profile.takeProfit); // Take 80% of potential
    
    return {
      stopLoss,
      takeProfit,
      riskRewardRatio: Math.round((takeProfit / stopLoss) * 10) / 10
    };
  }

  // Estimate trade duration
  estimateDuration(timeframe) {
    const durations = {
      short: '15 minutes - 2 hours',
      medium: '2 hours - 1 day',
      long: '1 day - 1 week'
    };

    return durations[timeframe] || '2 hours - 1 day';
  }

  // Generate reasoning for decision
  generateReasoning(opportunity, sentiment, action) {
    const reasons = [];

    // Market sentiment reasoning
    if (sentiment.sentiment === 'bullish' && action === 'BUY') {
      reasons.push('Bullish market sentiment supports upward movement');
    } else if (sentiment.sentiment === 'bearish' && action === 'SELL') {
      reasons.push('Bearish market sentiment indicates downward pressure');
    }

    // Opportunity-specific reasoning
    switch (opportunity.type) {
      case 'oversold_bounce':
        reasons.push('Asset appears oversold, potential for bounce');
        break;
      case 'momentum_continuation':
        reasons.push('Strong momentum with volume support');
        break;
      case 'breakout_trade':
        reasons.push('Technical breakout with high probability');
        break;
      case 'bearish_breakdown':
        reasons.push('Technical breakdown pattern confirmed');
        break;
    }

    // Confidence reasoning
    if (opportunity.confidence > 0.8) {
      reasons.push('High confidence pattern with strong signals');
    } else if (opportunity.confidence > 0.7) {
      reasons.push('Moderate confidence with acceptable risk');
    }

    return reasons.join('. ') + '.';
  }

  // Select best decision from multiple opportunities
  selectBestDecision(decisions, profile) {
    if (decisions.length === 0) return null;

    // Score each decision
    const scoredDecisions = decisions.map(decision => ({
      ...decision,
      score: this.calculateDecisionScore(decision, profile)
    }));

    // Sort by score and return best
    scoredDecisions.sort((a, b) => b.score - a.score);
    return scoredDecisions[0];
  }

  // Calculate decision score for ranking
  calculateDecisionScore(decision, profile) {
    const confidenceWeight = 0.4;
    const riskRewardWeight = 0.3;
    const riskWeight = 0.3;

    const confidenceScore = decision.confidence / 100;
    const riskRewardScore = Math.min(decision.riskRewardRatio / 3, 1); // Cap at 3:1
    const riskScore = 1 - (decision.riskScore / 100);

    return (
      confidenceScore * confidenceWeight +
      riskRewardScore * riskRewardWeight +
      riskScore * riskWeight
    );
  }

  // Create wait decision
  createWaitDecision(reason) {
    return {
      action: 'WAIT',
      symbol: 'N/A',
      confidence: 0,
      reasoning: reason,
      riskScore: 0,
      positionSize: 0,
      positionPercentage: 0,
      entryTiming: {
        strategy: 'Wait for better opportunity',
        urgency: 'Low',
        timeWindow: 'Monitor market conditions'
      },
      estimatedDuration: 'Until conditions improve',
      stopLoss: 0,
      takeProfit: 0,
      riskRewardRatio: 0,
      potentialProfit: 0,
      potentialLoss: 0,
      opportunityType: 'wait',
      timeframe: 'N/A',
      marketSentiment: 'uncertain'
    };
  }

  // Get average volatility from market analysis
  getAverageVolatility(volatilityData) {
    if (!volatilityData) return 'unknown';

    const levels = Object.values(volatilityData).map(v => v.level);
    const highCount = levels.filter(l => l === 'high').length;
    const mediumCount = levels.filter(l => l === 'medium').length;

    if (highCount > levels.length / 2) return 'high';
    if (mediumCount > levels.length / 2) return 'medium';
    return 'low';
  }

  // Update performance metrics
  updatePerformance(tradeResult) {
    this.performanceMetrics.totalTrades++;
    
    if (tradeResult.profit > 0) {
      this.performanceMetrics.winRate = 
        (this.performanceMetrics.winRate * (this.performanceMetrics.totalTrades - 1) + 1) / 
        this.performanceMetrics.totalTrades;
    } else {
      this.performanceMetrics.winRate = 
        (this.performanceMetrics.winRate * (this.performanceMetrics.totalTrades - 1)) / 
        this.performanceMetrics.totalTrades;
    }

    // Update average return
    this.performanceMetrics.avgReturn = 
      (this.performanceMetrics.avgReturn * (this.performanceMetrics.totalTrades - 1) + tradeResult.returnPercentage) / 
      this.performanceMetrics.totalTrades;
  }

  // Get performance metrics
  getPerformanceMetrics() {
    return {
      ...this.performanceMetrics,
      winRate: Math.round(this.performanceMetrics.winRate * 100),
      avgReturn: Math.round(this.performanceMetrics.avgReturn * 100) / 100
    };
  }

  // Get decision history
  getDecisionHistory(limit = 10) {
    return this.decisionHistory.slice(-limit);
  }
}

export default SmartDecisionEngine;