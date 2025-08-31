// Trading Data Manager
// High-frequency data updates, historical data storage, performance tracking, and learning data preparation

class TradingDataManager {
  constructor() {
    this.dataCache = new Map();
    this.historicalData = new Map();
    this.performanceData = [];
    this.subscribers = new Map();
    this.updateFrequency = 1000; // 1 second
    this.isRunning = false;
    this.maxHistorySize = 1000;
    this.dataQuality = new Map();
  }

  // Start high-frequency data collection
  startDataCollection(symbols = []) {
    if (this.isRunning) return;
    
    this.isRunning = true;
    this.symbols = symbols;
    
    // Initialize data structures for each symbol
    symbols.forEach(symbol => {
      this.dataCache.set(symbol, []);
      this.historicalData.set(symbol, []);
      this.dataQuality.set(symbol, { updates: 0, errors: 0, lastUpdate: null });
    });

    // Start collection interval
    this.collectionInterval = setInterval(() => {
      this.collectMarketData();
    }, this.updateFrequency);

    console.log(`Trading Data Manager started for ${symbols.length} symbols`);
  }

  // Stop data collection
  stopDataCollection() {
    if (this.collectionInterval) {
      clearInterval(this.collectionInterval);
      this.isRunning = false;
    }
  }

  // Collect real-time market data
  async collectMarketData() {
    const timestamp = Date.now();
    
    for (const symbol of this.symbols) {
      try {
        const marketData = await this.fetchSymbolData(symbol);
        
        if (marketData) {
          // Store in cache
          this.updateCache(symbol, marketData, timestamp);
          
          // Update historical data
          this.updateHistoricalData(symbol, marketData, timestamp);
          
          // Update data quality metrics
          this.updateDataQuality(symbol, true);
          
          // Notify subscribers
          this.notifySubscribers(symbol, marketData);
        }
      } catch (error) {
        console.error(`Error collecting data for ${symbol}:`, error);
        this.updateDataQuality(symbol, false);
      }
    }
  }

  // Fetch data for a specific symbol
  async fetchSymbolData(symbol) {
    try {
      // Simulate real-time data fetch (in real implementation, this would be actual API calls)
      const response = await fetch(`https://api.binance.com/api/v3/ticker/24hr?symbol=${symbol}`);
      const data = await response.json();
      
      return {
        symbol,
        price: parseFloat(data.lastPrice),
        change24h: parseFloat(data.priceChangePercent) / 100,
        volume: parseFloat(data.volume),
        high24h: parseFloat(data.highPrice),
        low24h: parseFloat(data.lowPrice),
        trades: parseInt(data.count),
        timestamp: Date.now()
      };
    } catch (error) {
      // Fallback to simulated data if API fails
      return this.generateSimulatedData(symbol);
    }
  }

  // Generate simulated market data for testing
  generateSimulatedData(symbol) {
    const basePrices = {
      'BTCUSDT': 45000,
      'ETHUSDT': 3000,
      'BNBUSDT': 300,
      'ADAUSDT': 0.5,
      'SOLUSDT': 100
    };

    const basePrice = basePrices[symbol] || 100;
    const volatility = 0.02;
    const change = (Math.random() - 0.5) * volatility;
    
    return {
      symbol,
      price: basePrice * (1 + change),
      change24h: (Math.random() - 0.5) * 0.2,
      volume: Math.random() * 1000000,
      high24h: basePrice * (1 + Math.abs(change)),
      low24h: basePrice * (1 - Math.abs(change)),
      trades: Math.floor(Math.random() * 10000),
      timestamp: Date.now()
    };
  }

  // Update data cache
  updateCache(symbol, data, timestamp) {
    if (!this.dataCache.has(symbol)) {
      this.dataCache.set(symbol, []);
    }
    
    const cache = this.dataCache.get(symbol);
    cache.push({ ...data, timestamp });
    
    // Keep only recent data in cache (last 100 points)
    if (cache.length > 100) {
      cache.shift();
    }
  }

  // Update historical data storage
  updateHistoricalData(symbol, data, timestamp) {
    if (!this.historicalData.has(symbol)) {
      this.historicalData.set(symbol, []);
    }
    
    const history = this.historicalData.get(symbol);
    
    // Store with additional calculated metrics
    const historicalPoint = {
      ...data,
      timestamp,
      movingAverage: this.calculateMovingAverage(symbol, 20),
      volatility: this.calculateVolatility(symbol, 20),
      momentum: this.calculateMomentum(symbol, 5)
    };
    
    history.push(historicalPoint);
    
    // Maintain maximum history size
    if (history.length > this.maxHistorySize) {
      history.shift();
    }
  }

  // Update data quality metrics
  updateDataQuality(symbol, success) {
    if (!this.dataQuality.has(symbol)) {
      this.dataQuality.set(symbol, { updates: 0, errors: 0, lastUpdate: null });
    }
    
    const quality = this.dataQuality.get(symbol);
    quality.updates++;
    quality.lastUpdate = Date.now();
    
    if (!success) {
      quality.errors++;
    }
  }

  // Subscribe to data updates
  subscribe(symbol, callback, id) {
    if (!this.subscribers.has(symbol)) {
      this.subscribers.set(symbol, new Map());
    }
    
    this.subscribers.get(symbol).set(id, callback);
    
    return () => {
      // Unsubscribe function
      if (this.subscribers.has(symbol)) {
        this.subscribers.get(symbol).delete(id);
      }
    };
  }

  // Notify subscribers of data updates
  notifySubscribers(symbol, data) {
    if (this.subscribers.has(symbol)) {
      this.subscribers.get(symbol).forEach((callback, id) => {
        try {
          callback(data);
        } catch (error) {
          console.error(`Error notifying subscriber ${id} for ${symbol}:`, error);
        }
      });
    }
  }

  // Get current market data for symbol
  getCurrentData(symbol) {
    const cache = this.dataCache.get(symbol);
    return cache && cache.length > 0 ? cache[cache.length - 1] : null;
  }

  // Get historical data for symbol
  getHistoricalData(symbol, limit = 100) {
    const history = this.historicalData.get(symbol);
    return history ? history.slice(-limit) : [];
  }

  // Get aggregated market data for all symbols
  getAggregatedData() {
    const aggregated = {};
    
    this.symbols.forEach(symbol => {
      const current = this.getCurrentData(symbol);
      if (current) {
        aggregated[symbol] = current;
      }
    });
    
    return aggregated;
  }

  // Calculate moving average
  calculateMovingAverage(symbol, period) {
    const cache = this.dataCache.get(symbol);
    if (!cache || cache.length < period) return null;
    
    const recentPrices = cache.slice(-period).map(d => d.price);
    return recentPrices.reduce((sum, price) => sum + price, 0) / period;
  }

  // Calculate volatility
  calculateVolatility(symbol, period) {
    const cache = this.dataCache.get(symbol);
    if (!cache || cache.length < period) return null;
    
    const recentPrices = cache.slice(-period).map(d => d.price);
    const mean = recentPrices.reduce((sum, price) => sum + price, 0) / period;
    const variance = recentPrices.reduce((sum, price) => sum + Math.pow(price - mean, 2), 0) / period;
    
    return Math.sqrt(variance) / mean; // Coefficient of variation
  }

  // Calculate momentum
  calculateMomentum(symbol, period) {
    const cache = this.dataCache.get(symbol);
    if (!cache || cache.length < period + 1) return null;
    
    const currentPrice = cache[cache.length - 1].price;
    const pastPrice = cache[cache.length - 1 - period].price;
    
    return (currentPrice - pastPrice) / pastPrice;
  }

  // Prepare data for ML training
  prepareLearningData(symbol, features = []) {
    const history = this.getHistoricalData(symbol);
    if (history.length < 50) return [];
    
    return history.map((point, index) => {
      const learningPoint = {
        timestamp: point.timestamp,
        features: {
          price: point.price,
          volume: point.volume,
          change24h: point.change24h,
          movingAverage: point.movingAverage,
          volatility: point.volatility,
          momentum: point.momentum
        },
        target: null // Will be filled based on future price movement
      };
      
      // Calculate target based on future price movement (if available)
      if (index < history.length - 10) {
        const futurePrice = history[index + 10].price;
        const priceChange = (futurePrice - point.price) / point.price;
        
        if (priceChange > 0.02) {
          learningPoint.target = 'BUY';
        } else if (priceChange < -0.02) {
          learningPoint.target = 'SELL';
        } else {
          learningPoint.target = 'WAIT';
        }
      }
      
      return learningPoint;
    }).filter(point => point.target !== null);
  }

  // Get performance metrics
  getPerformanceMetrics() {
    const metrics = {};
    
    this.symbols.forEach(symbol => {
      const quality = this.dataQuality.get(symbol);
      const history = this.historicalData.get(symbol);
      
      if (quality && history) {
        const successRate = quality.updates > 0 ? 
          ((quality.updates - quality.errors) / quality.updates) * 100 : 0;
        
        metrics[symbol] = {
          dataPoints: history.length,
          successRate: Math.round(successRate),
          lastUpdate: quality.lastUpdate,
          errors: quality.errors,
          currentPrice: history.length > 0 ? history[history.length - 1].price : null,
          volatility: history.length > 0 ? history[history.length - 1].volatility : null
        };
      }
    });
    
    return metrics;
  }

  // Export data for analysis
  exportData(symbol, format = 'json') {
    const data = this.getHistoricalData(symbol);
    
    if (format === 'csv') {
      const headers = ['timestamp', 'price', 'volume', 'change24h', 'movingAverage', 'volatility', 'momentum'];
      const csvData = [headers.join(',')];
      
      data.forEach(point => {
        const row = headers.map(header => point[header] || '').join(',');
        csvData.push(row);
      });
      
      return csvData.join('\n');
    }
    
    return JSON.stringify(data, null, 2);
  }

  // Clear old data
  clearOldData(maxAge = 24 * 60 * 60 * 1000) { // Default: 24 hours
    const cutoffTime = Date.now() - maxAge;
    
    this.symbols.forEach(symbol => {
      const history = this.historicalData.get(symbol);
      if (history) {
        const filteredHistory = history.filter(point => point.timestamp > cutoffTime);
        this.historicalData.set(symbol, filteredHistory);
      }
      
      const cache = this.dataCache.get(symbol);
      if (cache) {
        const filteredCache = cache.filter(point => point.timestamp > cutoffTime);
        this.dataCache.set(symbol, filteredCache);
      }
    });
  }

  // Get data statistics
  getDataStatistics() {
    const stats = {
      totalSymbols: this.symbols.length,
      isRunning: this.isRunning,
      updateFrequency: this.updateFrequency,
      totalDataPoints: 0,
      totalErrors: 0,
      averageSuccessRate: 0
    };
    
    let totalSuccessRate = 0;
    let symbolCount = 0;
    
    this.symbols.forEach(symbol => {
      const quality = this.dataQuality.get(symbol);
      const history = this.historicalData.get(symbol);
      
      if (quality && history) {
        stats.totalDataPoints += history.length;
        stats.totalErrors += quality.errors;
        
        const successRate = quality.updates > 0 ? 
          ((quality.updates - quality.errors) / quality.updates) : 0;
        totalSuccessRate += successRate;
        symbolCount++;
      }
    });
    
    stats.averageSuccessRate = symbolCount > 0 ? 
      Math.round((totalSuccessRate / symbolCount) * 100) : 0;
    
    return stats;
  }

  // Reset all data
  reset() {
    this.stopDataCollection();
    this.dataCache.clear();
    this.historicalData.clear();
    this.performanceData = [];
    this.subscribers.clear();
    this.dataQuality.clear();
  }
}

export default TradingDataManager;