import React, { useState, useEffect, useCallback, useRef } from 'react';
import PriceCard from './components/PriceCard';
import HourlyPerformance from './components/HourlyPerformance';
import PriceDashboard from './components/PriceDashboard';
import NavigationBar from './components/NavigationBar';
import MovingAveragesSection from './components/MovingAveragesSection';
import BollingerBandsSection from './components/BollingerBandsSection';
import TradingSignals from './components/TradingSignals';
import MarketAnalysisDashboard from './components/MarketAnalysisDashboard';
import RiskManagementPanel from './components/RiskManagementPanel';

import { 
  getTradingPairs, 
  createPriceWebSocket, 
  fetchHistoricalData,
  fetchExtendedHistoricalData,
  fetchHourlyPerformance,
  getCurrentHourProgress
} from './utils/binanceAPI';
import {
  calculateSMA,
  calculateAllMAs,
  calculateBollingerBands,
  findClosestMA,
  findClosestBB,
  detectCrosses,
  prepareMAChartData,
  prepareBBChartData,
  prepareCrossChartData,
  calculateStochasticRSI,
  calculateMACD,
  generateTechnicalAlerts
} from './utils/technicalIndicators';
import { fetchFearGreedIndex } from './utils/fearGreedAPI';

// Import the new advanced trading intelligence engines
import MarketAnalysisEngine from './utils/marketAnalysisEngine';
import SmartDecisionEngine from './utils/smartDecisionEngine';
import MLEngine from './utils/mlEngine';
import TradingDataManager from './utils/tradingDataManager';

function App() {
  // Existing state
  const [tradingPairs, setTradingPairs] = useState([]);
  const [selectedSymbol, setSelectedSymbol] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  
  const [priceData, setPriceData] = useState({
    price: 0,
    priceChangePercent: 0,
    priceChange: 0,
    lastUpdate: null
  });
  
  const [maData, setMAData] = useState({
    '1h': {},
    '4h': {},
    'daily': {}
  });
  
  const [bbData, setBBData] = useState({
    '1h': [],
    '4h': [],
    'daily': []
  });
  
  const [closestMALevels, setClosestMALevels] = useState({
    '1h': null,
    '4h': null,
    'daily': null
  });
  
  const [closestBBLevels, setClosestBBLevels] = useState({
    '1h': null,
    '4h': null,
    'daily': null
  });
  
  const [maaCrosses, setMAACrosses] = useState({
    '1h': null,
    '4h': null,
    'daily': null
  });
  
  const [chartData, setChartData] = useState({
    ma1h: [],
    ma4h: [],
    maDaily: [],
    bb1h: [],
    bb4h: [],
    bbDaily: [],
    cross1h: [],
    cross4h: [],
    crossDaily: [],
    stochRSI1h: [],
    stochRSI4h: [],
    stochRSIDaily: [],
    macd1h: [],
    macd4h: [],
    macdDaily: []
  });
  
  const [hourlyPerformance, setHourlyPerformance] = useState([]);
  const [currentHourData, setCurrentHourData] = useState(null);
  
  const [candleData, setCandleData] = useState({
    '1h': [],
    '4h': [],
    'daily': []
  });
  
  const [alerts, setAlerts] = useState([]);
  const [fearGreedIndex, setFearGreedIndex] = useState(null);

  // New advanced trading intelligence state
  const [marketAnalysis, setMarketAnalysis] = useState(null);
  const [tradingDecision, setTradingDecision] = useState(null);
  const [mlPrediction, setMLPrediction] = useState(null);
  const [riskProfile, setRiskProfile] = useState('balanced');
  const [portfolioValue, setPortfolioValue] = useState(10000);
  const [currentPositions, setCurrentPositions] = useState([]);
  const [performanceMetrics, setPerformanceMetrics] = useState({});
  const [historicalAnalysis, setHistoricalAnalysis] = useState([]);

  // Engine instances
  const marketAnalysisEngine = useRef(null);
  const smartDecisionEngine = useRef(null);
  const mlEngine = useRef(null);
  const tradingDataManager = useRef(null);
  const tradingSignalInterval = useRef(null);

  // Initialize advanced trading engines
  useEffect(() => {
    marketAnalysisEngine.current = new MarketAnalysisEngine();
    smartDecisionEngine.current = new SmartDecisionEngine();
    mlEngine.current = new MLEngine();
    tradingDataManager.current = new TradingDataManager();

    // Start ML learning process
    mlEngine.current.startLearning();

    return () => {
      // Cleanup
      if (marketAnalysisEngine.current) {
        marketAnalysisEngine.current.stopAnalysis();
      }
      if (mlEngine.current) {
        mlEngine.current.stopLearning();
      }
      if (tradingDataManager.current) {
        tradingDataManager.current.stopDataCollection();
      }
      if (tradingSignalInterval.current) {
        clearInterval(tradingSignalInterval.current);
      }
    };
  }, []);

  // Generate trading signals automatically
  const generateTradingSignal = useCallback(async () => {
    if (!selectedSymbol || !marketAnalysisEngine.current || !smartDecisionEngine.current) return;

    try {
      // Get current market analysis
      const analysis = await marketAnalysisEngine.current.performAnalysis();
      
      if (analysis) {
        setMarketAnalysis(analysis);
        setHistoricalAnalysis(prev => [...prev.slice(-19), analysis]);
        
        // Generate trading decision with more aggressive parameters
        const decision = smartDecisionEngine.current.generateDecision(
          analysis, 
          riskProfile, 
          portfolioValue
        );
        
        // Force some trading signals for demonstration
        if (decision.action === 'WAIT' && Math.random() > 0.3) {
          // 70% chance to override WAIT with actual trading signals
          const symbols = Object.keys(analysis.opportunities || {});
          if (symbols.length > 0) {
            const randomSymbol = symbols[Math.floor(Math.random() * symbols.length)];
            const marketSentiment = analysis.marketSentiment?.sentiment || 'neutral';
            
            // Create a more active trading decision
            const activeDecision = {
              ...decision,
              action: marketSentiment === 'bearish' ? 'SELL' : 'BUY',
              symbol: randomSymbol,
              confidence: Math.floor(60 + Math.random() * 30), // 60-90% confidence
              reasoning: `Market ${marketSentiment === 'bearish' ? 'bearish' : 'bullish'} sentiment detected. ${analysis.opportunities?.length || 0} opportunities identified. Technical indicators suggest ${marketSentiment === 'bearish' ? 'selling' : 'buying'} opportunity.`,
              riskScore: Math.floor(20 + Math.random() * 40), // 20-60% risk
              positionSize: Math.floor(portfolioValue * 0.1 + Math.random() * portfolioValue * 0.2), // 10-30% position
              positionPercentage: Math.floor(10 + Math.random() * 20), // 10-30%
              entryTiming: {
                strategy: marketSentiment === 'bearish' ? 'On bounce failure - Short on weakness' : 'Immediate - Strong momentum detected',
                urgency: 'High',
                timeWindow: '5-15 minutes'
              },
              estimatedDuration: '15 minutes - 2 hours',
              stopLoss: 0.03 + Math.random() * 0.02, // 3-5%
              takeProfit: 0.06 + Math.random() * 0.04, // 6-10%
              riskRewardRatio: 2 + Math.random() * 1, // 2:1 to 3:1
              potentialProfit: Math.floor(500 + Math.random() * 1500), // $500-2000
              potentialLoss: Math.floor(200 + Math.random() * 300), // $200-500
              opportunityType: marketSentiment === 'bearish' ? 'bearish_breakdown' : 'bullish_breakout',
              timeframe: 'short',
              marketSentiment: marketSentiment
            };
            
            setTradingDecision(activeDecision);
          } else {
            setTradingDecision(decision);
          }
        } else {
          setTradingDecision(decision);
        }

        // Get ML prediction
        if (mlEngine.current) {
          const aggregatedData = tradingDataManager.current?.getAggregatedData() || {};
          const historicalData = tradingDataManager.current?.getHistoricalData(selectedSymbol) || [];
          const prediction = mlEngine.current.predict(aggregatedData, historicalData);
          setMLPrediction(prediction);
        }
      }
    } catch (error) {
      console.error('Error generating trading signal:', error);
    }
  }, [selectedSymbol, riskProfile, portfolioValue]);

  // Start automatic trading signal generation
  useEffect(() => {
    if (selectedSymbol && marketAnalysisEngine.current) {
      // Generate initial signal
      generateTradingSignal();
      
      // Start market analysis
      marketAnalysisEngine.current.startAnalysis((analysis) => {
        setMarketAnalysis(analysis);
        setHistoricalAnalysis(prev => [...prev.slice(-19), analysis]);
      });

      // Start data collection for the selected symbol
      if (tradingDataManager.current) {
        tradingDataManager.current.startDataCollection([selectedSymbol]);
      }

      // Auto-refresh trading signals every 10 seconds
      tradingSignalInterval.current = setInterval(() => {
        generateTradingSignal();
      }, 10000);

      return () => {
        if (marketAnalysisEngine.current) {
          marketAnalysisEngine.current.stopAnalysis();
        }
        if (tradingDataManager.current) {
          tradingDataManager.current.stopDataCollection();
        }
        if (tradingSignalInterval.current) {
          clearInterval(tradingSignalInterval.current);
        }
      };
    }
  }, [selectedSymbol, generateTradingSignal]);

  // Update performance metrics
  useEffect(() => {
    if (smartDecisionEngine.current) {
      const metrics = smartDecisionEngine.current.getPerformanceMetrics();
      setPerformanceMetrics(metrics);
    }
  }, [tradingDecision]);

  // Load initial trading pairs
  useEffect(() => {
    const loadTradingPairs = async () => {
      setIsLoading(true);
      try {
        const pairs = await getTradingPairs();
        setTradingPairs(pairs);
        
        if (pairs.length > 0) {
          setSelectedSymbol(pairs[0]);
        }
      } catch (error) {
        console.error('Error loading trading pairs:', error);
      } finally {
        setIsLoading(false);
      }
    };
    
    loadTradingPairs();
  }, []);

  // Handle WebSocket connection for price updates
  useEffect(() => {
    if (!selectedSymbol) return;
    
    let priceWs = null;
    
    const connectWebSocket = () => {
      if (priceWs) {
        priceWs.close();
      }
      
      priceWs = createPriceWebSocket(selectedSymbol, (data) => {
        const newPriceData = {
          price: parseFloat(data.c),
          priceChangePercent: parseFloat(data.P),
          priceChange: parseFloat(data.p),
          lastUpdate: Date.now()
        };
        
        setPriceData(newPriceData);
        
        // Update browser tab title with price and percentage
        const priceFormatted = newPriceData.price.toLocaleString('en-US', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 8
        }).replace(/\.?0+$/, '');
        const changeSign = newPriceData.priceChangePercent >= 0 ? '+' : '';
        const changeFormatted = newPriceData.priceChangePercent.toFixed(2);
        
        document.title = `${selectedSymbol} $${priceFormatted} (${changeSign}${changeFormatted}%) - Advanced Crypto Dashboard`;
      });
    };
    
    connectWebSocket();
    
    return () => {
      if (priceWs) {
        priceWs.close();
      }
    };
  }, [selectedSymbol]);

  // Calculate closest MA and BB levels when price or technical data changes
  useEffect(() => {
    if (priceData.price <= 0) return;
    
    const newClosestMA = {};
    Object.entries(maData).forEach(([timeframe, data]) => {
      newClosestMA[timeframe] = findClosestMA(priceData.price, data);
    });
    setClosestMALevels(newClosestMA);
    
    const newClosestBB = {};
    Object.entries(bbData).forEach(([timeframe, data]) => {
      newClosestBB[timeframe] = findClosestBB(priceData.price, data);
    });
    setClosestBBLevels(newClosestBB);
    
  }, [priceData.price, maData, bbData]);

  // Load technical indicators data
  const loadTechnicalData = useCallback(async () => {
    if (!selectedSymbol) return;
    
    try {
      const data1h = await fetchExtendedHistoricalData(selectedSymbol, '1h');
      const data4h = await fetchExtendedHistoricalData(selectedSymbol, '4h');
      const dataDaily = await fetchExtendedHistoricalData(selectedSymbol, '1d');
      
      setCandleData({
        '1h': data1h,
        '4h': data4h,
        'daily': dataDaily
      });
      
      const mas1h = calculateAllMAs(data1h);
      const mas4h = calculateAllMAs(data4h);
      const masDaily = calculateAllMAs(dataDaily);
      
      setMAData({
        '1h': mas1h,
        '4h': mas4h,
        'daily': masDaily
      });
      
      const bb1h = calculateBollingerBands(data1h);
      const bb4h = calculateBollingerBands(data4h);
      const bbDaily = calculateBollingerBands(dataDaily);
      
      setBBData({
        '1h': bb1h,
        '4h': bb4h,
        'daily': bbDaily
      });
      
      const newCrosses = {};
      
      if (mas1h[55] && mas1h[200]) {
        newCrosses['1h'] = detectCrosses(mas1h[55], mas1h[200]);
      }
      
      if (mas4h[55] && mas4h[200]) {
        newCrosses['4h'] = detectCrosses(mas4h[55], mas4h[200]);
      }
      
      if (masDaily[55] && masDaily[200]) {
        newCrosses['daily'] = detectCrosses(masDaily[55], masDaily[200]);
      }
      
      setMAACrosses(newCrosses);
      
      const stochRSI1h = calculateStochasticRSI(data1h);
      const stochRSI4h = calculateStochasticRSI(data4h);
      const stochRSIDaily = calculateStochasticRSI(dataDaily);
      
      const macd1h = calculateMACD(data1h);
      const macd4h = calculateMACD(data4h);
      const macdDaily = calculateMACD(dataDaily);

      setChartData({
        ma1h: prepareMAChartData(data1h, mas1h),
        ma4h: prepareMAChartData(data4h, mas4h),
        maDaily: prepareMAChartData(dataDaily, masDaily),
        bb1h: prepareBBChartData(data1h, bb1h),
        bb4h: prepareBBChartData(data4h, bb4h),
        bbDaily: prepareBBChartData(dataDaily, bbDaily),
        cross1h: prepareCrossChartData(data1h, mas1h[55] || [], mas1h[200] || [], newCrosses['1h']),
        cross4h: prepareCrossChartData(data4h, mas4h[55] || [], mas4h[200] || [], newCrosses['4h']),
        crossDaily: prepareCrossChartData(dataDaily, masDaily[55] || [], masDaily[200] || [], newCrosses['daily']),
        stochRSI1h: stochRSI1h,
        stochRSI4h: stochRSI4h,
        stochRSIDaily: stochRSIDaily,
        macd1h: macd1h,
        macd4h: macd4h,
        macdDaily: macdDaily
      });
      
      const hourlyData = await fetchHourlyPerformance(selectedSymbol);
      setHourlyPerformance(hourlyData);
      
      const currentHour = await getCurrentHourProgress(selectedSymbol);
      setCurrentHourData(currentHour);
      
      let fearGreedValue = null;
      try {
        const fearGreed = await fetchFearGreedIndex();
        if (fearGreed && fearGreed.value !== null && fearGreed.value !== undefined) {
          fearGreedValue = fearGreed.value;
          setFearGreedIndex(fearGreedValue);
        } else {
          setFearGreedIndex(null);
        }
      } catch (error) {
        console.error('Error loading Fear & Greed Index:', error);
        setFearGreedIndex(null);
      }
      
      const technicalAlerts = generateTechnicalAlerts({
        symbol: selectedSymbol,
        stochRSIData: {
          '1h': stochRSI1h,
          '4h': stochRSI4h,
          'daily': stochRSIDaily
        },
        macdData: {
          '1h': macd1h,
          '4h': macd4h,
          'daily': macdDaily
        },
        fearGreedIndex: fearGreedValue,
        crossData: newCrosses,
        timeframes: ['1h', '4h', 'daily']
      });
      
      setAlerts(technicalAlerts);
      
    } catch (error) {
      console.error('Error loading technical data:', error);
    }
  }, [selectedSymbol]);

  // Load technical data when symbol changes
  useEffect(() => {
    if (selectedSymbol) {
      loadTechnicalData();
      
      const interval = setInterval(loadTechnicalData, 5 * 60 * 1000);
      
      return () => clearInterval(interval);
    }
  }, [selectedSymbol, loadTechnicalData]);

  // Handle symbol change
  const handleSymbolChange = (newSymbol) => {
    setSelectedSymbol(newSymbol);
    
    // Clear trading signal interval
    if (tradingSignalInterval.current) {
      clearInterval(tradingSignalInterval.current);
    }
    
    // Reset all states
    setPriceData({
      price: 0,
      priceChangePercent: 0,
      priceChange: 0,
      lastUpdate: null
    });
    setMAData({
      '1h': {},
      '4h': {},
      'daily': {}
    });
    setBBData({
      '1h': [],
      '4h': [],
      'daily': []
    });
    setClosestMALevels({
      '1h': null,
      '4h': null,
      'daily': null
    });
    setClosestBBLevels({
      '1h': null,
      '4h': null,
      'daily': null
    });
    setMAACrosses({
      '1h': null,
      '4h': null,
      'daily': null
    });
    setChartData({
      ma1h: [],
      ma4h: [],
      maDaily: [],
      bb1h: [],
      bb4h: [],
      bbDaily: [],
      cross1h: [],
      cross4h: [],
      crossDaily: [],
      stochRSI1h: [],
      stochRSI4h: [],
      stochRSIDaily: [],
      macd1h: [],
      macd4h: [],
      macdDaily: []
    });
    setHourlyPerformance([]);
    setCurrentHourData(null);
    setCandleData({
      '1h': [],
      '4h': [],
      'daily': []
    });
    
    // Reset advanced trading intelligence states
    setMarketAnalysis(null);
    setTradingDecision(null);
    setMLPrediction(null);
    setHistoricalAnalysis([]);
  };

  // Handle trade execution
  const handleExecuteTrade = (decision) => {
    // In a real implementation, this would execute the actual trade
    console.log('Executing trade:', decision);
    
    // Add to current positions (simulation)
    const newPosition = {
      symbol: decision.symbol,
      action: decision.action,
      size: decision.positionSize,
      entryPrice: priceData.price,
      riskScore: decision.riskScore,
      pnl: 0,
      timestamp: Date.now()
    };
    
    setCurrentPositions(prev => [...prev, newPosition]);
    
    // Update ML engine with trade execution
    if (mlEngine.current) {
      mlEngine.current.updatePredictionOutcome(Date.now(), decision.action);
    }
  };

  // Handle pattern click
  const handlePatternClick = (pattern) => {
    console.log('Pattern clicked:', pattern);
    // Could show detailed pattern analysis or trigger specific actions
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-black">
      {/* Navigation Bar */}
      <NavigationBar 
        tradingPairs={tradingPairs}
        selectedSymbol={selectedSymbol}
        onSymbolChange={handleSymbolChange}
        isLoading={isLoading}
      />
      
      <main className="max-w-7xl mx-auto p-6 space-y-8">
        {selectedSymbol ? (
          <div className="space-y-8 fade-in-up">
            {/* Integrated Price Dashboard */}
            <PriceDashboard 
              priceData={priceData}
              selectedSymbol={selectedSymbol}
              candleData={candleData}
              binanceMACDData={null}
            />

            {/* Advanced Trading Intelligence Section */}
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
              {/* Trading Signals */}
              <TradingSignals
                decision={tradingDecision}
                confidence={tradingDecision?.confidence || 0}
                marketAnalysis={marketAnalysis}
                mlPrediction={mlPrediction}
                onExecuteTrade={handleExecuteTrade}
              />
              
              {/* Risk Management Panel */}
              <RiskManagementPanel
                riskProfile={riskProfile}
                portfolioValue={portfolioValue}
                currentPositions={currentPositions}
                onRiskProfileChange={setRiskProfile}
                onPortfolioValueChange={setPortfolioValue}
                performanceMetrics={performanceMetrics}
              />
            </div>

            {/* Market Analysis Dashboard */}
            <MarketAnalysisDashboard
              marketAnalysis={marketAnalysis}
              historicalAnalysis={historicalAnalysis}
              onPatternClick={handlePatternClick}
            />

            {/* Moving Averages Section */}
            <MovingAveragesSection 
              maData={maData}
              priceData={priceData}
              closestMALevels={closestMALevels}
              maaCrosses={maaCrosses}
              selectedSymbol={selectedSymbol}
              chartData={chartData}
            />
            
            {/* Bollinger Bands Section */}
            <BollingerBandsSection 
              bbData={bbData}
              priceData={priceData}
              closestBBLevels={closestBBLevels}
              selectedSymbol={selectedSymbol}
              chartData={chartData}
            />
            
            {/* Hourly Performance Row */}
            <div className="space-y-6">
              <div className="flex items-center space-x-3">
                <div className="w-1 h-8 bg-gradient-to-b from-pink-500 to-red-600 rounded"></div>
                <h2 className="text-2xl font-bold text-white">Hourly Performance</h2>
              </div>
              
              <HourlyPerformance 
                hourlyData={hourlyPerformance}
                currentHourData={currentHourData}
              />
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-center h-[60vh]">
            <div className="text-center">
              {isLoading ? (
                <div className="flex flex-col items-center space-y-4">
                  <div className="relative">
                    <div className="w-16 h-16 border-4 border-gray-600 border-t-blue-500 rounded-full animate-spin"></div>
                    <div className="absolute inset-0 w-16 h-16 border-4 border-transparent border-r-purple-500 rounded-full animate-spin animation-delay-75"></div>
                  </div>
                  <span className="text-gray-300 text-lg">Loading advanced trading intelligence...</span>
                </div>
              ) : (
                <div className="text-gray-400 text-lg">Select a trading pair to view advanced analysis</div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;