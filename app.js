// StockPulse App Logic

// App State
const state = {
  stocks: {},
  watchlist: [],
  portfolio: {
    balance: 10000,
    holdings: {} // ticker -> { shares, averagePrice }
  },
  activeTab: 'dashboard',
  selectedTicker: null,
  selectedTimeframe: '1M',
  chartInstance: null,
  searchQuery: '',
};

// Initial Stocks Definition with base metrics
const INITIAL_STOCKS_DATA = [
  { ticker: 'AAPL', name: 'Apple Inc.', price: 182.52, prevClose: 180.20, peRatio: '28.4', marketCap: '2.85T', volume: '52.4M', high52: '199.62', low52: '164.08' },
  { ticker: 'MSFT', name: 'Microsoft Corp.', price: 421.90, prevClose: 424.12, peRatio: '36.2', marketCap: '3.13T', volume: '22.8M', high52: '430.82', low52: '315.18' },
  { ticker: 'GOOGL', name: 'Alphabet Inc.', price: 173.50, prevClose: 171.10, peRatio: '26.1', marketCap: '2.16T', volume: '28.1M', high52: '179.80', low52: '115.82' },
  { ticker: 'NVDA', name: 'NVIDIA Corp.', price: 875.12, prevClose: 860.05, peRatio: '72.8', marketCap: '2.19T', volume: '48.9M', high52: '974.00', low52: '373.56' },
  { ticker: 'TSLA', name: 'Tesla Inc.', price: 177.46, prevClose: 179.24, peRatio: '45.1', marketCap: '564.8B', volume: '88.3M', high52: '299.29', low52: '138.80' },
  { ticker: 'AMZN', name: 'Amazon.com Inc.', price: 180.05, prevClose: 178.15, peRatio: '61.5', marketCap: '1.87T', volume: '35.6M', high52: '189.77', low52: '97.71' },
  { ticker: 'META', name: 'Meta Platforms', price: 505.12, prevClose: 498.80, peRatio: '32.9', marketCap: '1.29T', volume: '18.4M', high52: '531.49', low52: '207.13' },
  { ticker: 'NFLX', name: 'Netflix Inc.', price: 610.50, prevClose: 615.30, peRatio: '43.2', marketCap: '263.9B', volume: '3.9M', high52: '639.00', low52: '315.62' },
  { ticker: 'BTC', name: 'Bitcoin (USD)', price: 65120.00, prevClose: 64850.00, peRatio: 'N/A', marketCap: '1.28T', volume: '29.5B', high52: '73750.08', low52: '25120.40' },
  { ticker: 'ETH', name: 'Ethereum (USD)', price: 3480.25, prevClose: 3510.60, peRatio: 'N/A', marketCap: '418.1B', volume: '14.2B', high52: '4090.50', low52: '1520.10' },
  { ticker: 'SPY', name: 'SPDR S&P 500 ETF', price: 512.85, prevClose: 510.12, peRatio: '24.2', marketCap: '502.1B', volume: '72.3M', high52: '524.61', low52: '403.74' },
  { ticker: 'QQQ', name: 'Invesco QQQ Trust', price: 438.20, prevClose: 435.50, peRatio: '34.8', marketCap: '228.4B', volume: '45.1M', high52: '449.34', low52: '310.42' }
];

// Mock News Articles
const MARKET_NEWS = [
  { id: 1, category: 'MARKET', title: 'Tech Stocks Rally as inflation Worries Cool Down', source: 'Bloomberg', time: '10m ago', summary: 'Major indices rose today led by chipmakers and mega-cap internet names after the latest cooling inflation indicators.', image: 'https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?w=500&auto=format&fit=crop&q=60' },
  { id: 2, category: 'MACRO', title: 'Federal Reserve Signals Rates May Remain High For Longer', source: 'Reuters', time: '1h ago', summary: 'Federal Reserve officials reiterated their cautious stance on monetary policy, pointing to strong labor market indicators.', image: 'https://images.unsplash.com/photo-1526304640581-d334cdbbf45e?w=500&auto=format&fit=crop&q=60' },
  { id: 3, category: 'CRYPTO', title: 'Bitcoin Holds $65k Support Level Amid ETF Inflows', source: 'CoinDesk', time: '3h ago', summary: 'Spot Bitcoin ETFs recorded net positive inflows today, reinforcing the crucial $65,000 psychological price benchmark.', image: 'https://images.unsplash.com/photo-1516245834210-c4c142787335?w=500&auto=format&fit=crop&q=60' },
  { id: 4, category: 'TECH', title: 'AI Infrastructure Spending Projected to Hit $200B by 2027', source: 'TechCrunch', time: '5h ago', summary: 'Hyperscalers are planning massive datacenter buildouts over the next three years to meet heavy generative AI workloads.', image: 'https://images.unsplash.com/photo-1677442136019-21780efad99a?w=500&auto=format&fit=crop&q=60' }
];

const STOCK_SPECIFIC_NEWS = {
  AAPL: [
    { title: 'Apple Unveils On-Device AI Features for Siri and iOS', source: 'Verge', time: '2h ago' },
    { title: 'Analysts Raise iPhone Price Targets on Cycle Optimism', source: 'CNBC', time: '6h ago' }
  ],
  TSLA: [
    { title: 'Tesla Approves Executive Pay Package in Shareholder Vote', source: 'Reuters', time: '3h ago' },
    { title: 'Tesla Full Self-Driving Beta to Launch in Europe next Quarter', source: 'Electrek', time: '8h ago' }
  ],
  NVDA: [
    { title: 'NVIDIA Announces New Blackwell Ultra Chip Details', source: 'MarketWatch', time: '4h ago' },
    { title: 'NVIDIA Market Cap Briefy Exceeds $2.2 Trillion', source: 'Forbes', time: '10h ago' }
  ],
  BTC: [
    { title: 'SEC Approves Option Trading for Spot Bitcoin Products', source: 'Cointelegraph', time: '1h ago' },
    { title: 'Crypto Miners Transition to AI Compute Datacenters', source: 'WSJ', time: '12h ago' }
  ]
};

// Helper: Generate historical data points
function generateHistory(basePrice, count, variance = 0.015) {
  let data = [];
  let current = basePrice * (0.85 + Math.random() * 0.1); // Start slightly lower than base
  for (let i = 0; i < count; i++) {
    // Random walk with slight upward drift
    let change = current * variance * (Math.random() - 0.48);
    current += change;
    data.push({
      x: i,
      y: parseFloat(current.toFixed(2))
    });
  }
  // Force last element close to current price
  data[data.length - 1].y = basePrice;
  return data;
}

// Format numbers nicely
function formatCurrency(val) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);
}

function formatPercent(val) {
  const sign = val >= 0 ? '+' : '';
  return `${sign}${val.toFixed(2)}%`;
}

// Initializing state
function init() {
  // Load Twelve Data API Key
  state.apiKey = localStorage.getItem('stockpulse_api_key') || '';

  // Load Watchlist & Portfolio from localStorage if existing
  const savedWatchlist = localStorage.getItem('stockpulse_watchlist');
  if (savedWatchlist) {
    state.watchlist = JSON.parse(savedWatchlist);
  } else {
    state.watchlist = ['AAPL', 'TSLA', 'NVDA', 'BTC'];
    localStorage.setItem('stockpulse_watchlist', JSON.stringify(state.watchlist));
  }

  const savedPortfolio = localStorage.getItem('stockpulse_portfolio');
  if (savedPortfolio) {
    state.portfolio = JSON.parse(savedPortfolio);
  } else {
    state.portfolio = {
      balance: 10000,
      holdings: {}
    };
    localStorage.setItem('stockpulse_portfolio', JSON.stringify(state.portfolio));
  }

  // Load Alerts from localStorage if existing
  const savedAlerts = localStorage.getItem('stockpulse_alerts');
  if (savedAlerts) {
    state.alerts = JSON.parse(savedAlerts);
  } else {
    state.alerts = [];
    localStorage.setItem('stockpulse_alerts', JSON.stringify(state.alerts));
  }

  // Set up stocks with pre-generated history
  INITIAL_STOCKS_DATA.forEach(item => {
    // Calculate current metrics
    const price = item.price;
    const prevClose = item.prevClose;
    const change = price - prevClose;
    const changePercent = (change / prevClose) * 100;

    state.stocks[item.ticker] = {
      ...item,
      price: price,
      change: change,
      changePercent: changePercent,
      history: {
        '1D': generateHistory(price, 24, 0.005),
        '1W': generateHistory(price, 7, 0.015),
        '1M': generateHistory(price, 30, 0.025),
        '3M': generateHistory(price, 90, 0.035),
        '1Y': generateHistory(price, 250, 0.06)
      }
    };
  });

  // Render Layout
  switchTab('dashboard');
  setupEventListeners();
  renderDashboard();
  renderWatchlist();
  renderPortfolioTab();

  // Start Realtime Market Simulator
  startMarketSimulation();

  // Fetch real-world prices immediately
  refreshRealWorldPrices();

  // Register PWA Service Worker
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js')
      .then(reg => console.log('PWA Service Worker registered successfully!', reg.scope))
      .catch(err => console.log('Service Worker registration failed:', err));
  }

  // Render initial icons
  lucide.createIcons();
}

// Tab router
function switchTab(tabName) {
  state.activeTab = tabName;
  
  // Hide all screens
  document.getElementById('screen-dashboard').classList.add('hidden');
  document.getElementById('screen-search').classList.add('hidden');
  document.getElementById('screen-portfolio').classList.add('hidden');
  document.getElementById('screen-watchlist').classList.add('hidden');
  document.getElementById('screen-news').classList.add('hidden');
  document.getElementById('screen-detail').classList.add('hidden');

  // Show active screen
  document.getElementById(`screen-${tabName}`).classList.remove('hidden');

  // Update nav buttons style
  const navButtons = document.querySelectorAll('nav button');
  navButtons.forEach(btn => {
    const icon = btn.querySelector('i, svg');
    const label = btn.querySelector('span');
    const tab = btn.getAttribute('data-tab');

    if (tab === tabName) {
      btn.classList.add('text-indigo-400');
      btn.classList.remove('text-gray-400');
      if (icon) icon.classList.add('stroke-indigo-400');
    } else {
      btn.classList.remove('text-indigo-400');
      btn.classList.add('text-gray-400');
      if (icon) icon.classList.remove('stroke-indigo-400');
    }
  });

  // Context-specific rendering when switching tabs
  if (tabName === 'dashboard') {
    renderDashboard();
  } else if (tabName === 'watchlist') {
    renderWatchlist();
  } else if (tabName === 'portfolio') {
    renderPortfolioTab();
  } else if (tabName === 'news') {
    renderGeneralNews();
  } else if (tabName === 'search') {
    document.getElementById('search-input').focus();
    renderSearchResults();
  }
}

// Background Live Stock Fluctuation Engine
function startMarketSimulation() {
  setInterval(() => {
    // Always pull real crypto prices (Binance is free, CORS-enabled, no key needed)
    fetchRealCryptoPrices();

    if (state.apiKey) {
      // Pull real-world stock prices from Twelve Data
      fetchTwelveDataPrices();
    } else {
      // Otherwise, run mock simulator for stocks
      runMockSimulationStep();
    }

    // Refresh UI elements
    updateRealtimeUI();

    // Check if any price alerts are triggered
    checkPriceAlerts();
  }, 4500);
}

function runMockSimulationStep() {
  // Fluctuate 2-4 random stocks at a time (excluding crypto)
  const count = 2 + Math.floor(Math.random() * 3);
  const tickers = Object.keys(state.stocks).filter(t => t !== 'BTC' && t !== 'ETH');
  
  for (let i = 0; i < count; i++) {
    const randomTicker = tickers[Math.floor(Math.random() * tickers.length)];
    const stock = state.stocks[randomTicker];
    if (!stock) continue;
    
    // Random walk price change (-0.4% to +0.42%)
    const changePercentTick = (Math.random() - 0.48) * 0.8; 
    const oldPrice = stock.price;
    const newPrice = Math.max(0.01, oldPrice * (1 + changePercentTick / 100));
    
    stock.price = parseFloat(newPrice.toFixed(2));
    stock.change = parseFloat((stock.price - stock.prevClose).toFixed(2));
    stock.changePercent = (stock.change / stock.prevClose) * 100;

    // Append new tick to 1D history
    const oneDHist = stock.history['1D'];
    if (oneDHist && oneDHist.length > 0) {
      oneDHist.shift();
      oneDHist.push({ x: oneDHist.length, y: stock.price });
    }

    // Trigger UI flashes for updated values
    triggerPriceFlash(randomTicker, changePercentTick >= 0);
  }
}

// Flash price cells on update
function triggerPriceFlash(ticker, isPositive) {
  const elements = document.querySelectorAll(`[data-price-flash="${ticker}"]`);
  elements.forEach(el => {
    const flashClass = isPositive ? 'flash-up' : 'flash-down';
    el.classList.add(flashClass);
    setTimeout(() => {
      el.classList.remove(flashClass);
    }, 1000);
  });
}

// Update text / stats on active screen
function updateRealtimeUI() {
  // Update dashboard components if active
  if (state.activeTab === 'dashboard') {
    updateDashboardRealtime();
  }
  // Update watchlist if active
  if (state.activeTab === 'watchlist') {
    updateWatchlistRealtime();
  }
  // Update portfolio if active
  if (state.activeTab === 'portfolio') {
    updatePortfolioRealtime();
  }
  // Update detail view if open
  if (state.selectedTicker) {
    updateDetailViewRealtime();
  }
}

// Setup Dom Listeners
function setupEventListeners() {
  // Nav tabs
  document.querySelectorAll('nav button').forEach(btn => {
    btn.addEventListener('click', () => {
      const tab = btn.getAttribute('data-tab');
      if (tab) switchTab(tab);
    });
  });

  // Search input
  const searchInput = document.getElementById('search-input');
  searchInput.addEventListener('input', (e) => {
    state.searchQuery = e.target.value;
    renderSearchResults();
  });

  // Detail screen back button
  document.getElementById('btn-back-detail').addEventListener('click', () => {
    state.selectedTicker = null;
    switchTab(state.activeTab); // return to the source tab
  });

  // Chart Timeframe toggles
  document.querySelectorAll('.timeframe-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      document.querySelectorAll('.timeframe-btn').forEach(b => {
        b.classList.remove('bg-indigo-600', 'text-white');
        b.classList.add('text-gray-400');
      });
      btn.classList.add('bg-indigo-600', 'text-white');
      btn.classList.remove('text-gray-400');

      state.selectedTimeframe = btn.getAttribute('data-timeframe');
      renderChart(state.selectedTicker, state.selectedTimeframe);
    });
  });

  // Buy/Sell buttons
  document.getElementById('btn-buy-stock').addEventListener('click', () => {
    openTradeModal('BUY');
  });
  document.getElementById('btn-sell-stock').addEventListener('click', () => {
    openTradeModal('SELL');
  });

  // Close Trade Modal
  document.getElementById('modal-close-btn').addEventListener('click', () => {
    document.getElementById('trade-modal').classList.add('hidden');
  });

  // Trade Modal execution
  document.getElementById('trade-execute-btn').addEventListener('click', executeTrade);

  // Watchlist quick toggle inside detailed view
  document.getElementById('btn-watchlist-toggle').addEventListener('click', toggleWatchlistDetail);

  // Price Alert Set button
  document.getElementById('btn-add-alert').addEventListener('click', addPriceAlert);

  // Settings Modal controls
  document.getElementById('btn-open-settings').addEventListener('click', () => {
    document.getElementById('twelvedata-key-input').value = state.apiKey || '';
    document.getElementById('settings-modal').classList.remove('hidden');
  });
  
  document.getElementById('settings-close-btn').addEventListener('click', () => {
    document.getElementById('settings-modal').classList.add('hidden');
  });

  document.getElementById('settings-save-btn').addEventListener('click', () => {
    const key = document.getElementById('twelvedata-key-input').value.trim();
    state.apiKey = key;
    localStorage.setItem('stockpulse_api_key', key);
    document.getElementById('settings-modal').classList.add('hidden');
    showToast(key ? 'Twelve Data API Key saved!' : 'API Key cleared. Running in simulation mode.');
    
    // Trigger immediate refresh of prices
    refreshRealWorldPrices();
  });
}

// RENDER: Dashboard Screen
function renderDashboard() {
  const container = document.getElementById('dashboard-watchlist-preview');
  container.innerHTML = '';

  // Get index metrics SPY/QQQ
  const spy = state.stocks['SPY'];
  const qqq = state.stocks['QQQ'];

  if (spy && qqq) {
    document.getElementById('spy-index-price').innerText = formatCurrency(spy.price);
    const spyChange = document.getElementById('spy-index-change');
    spyChange.innerText = `${formatPercent(spy.changePercent)}`;
    spyChange.className = spy.change >= 0 ? 'text-xs text-emerald-400 font-medium' : 'text-xs text-red-400 font-medium';

    document.getElementById('qqq-index-price').innerText = formatCurrency(qqq.price);
    const qqqChange = document.getElementById('qqq-index-change');
    qqqChange.innerText = `${formatPercent(qqq.changePercent)}`;
    qqqChange.className = qqq.change >= 0 ? 'text-xs text-emerald-400 font-medium' : 'text-xs text-red-400 font-medium';
  }

  // Render swipeable top gainers
  renderTopGainersLosers();

  // Watchlist short summary (show first 3 watchlisted items)
  const itemsToShow = state.watchlist.slice(0, 3);
  if (itemsToShow.length === 0) {
    container.innerHTML = `
      <div class="text-center py-6 text-gray-500 text-sm">
        Watchlist is empty. Find stocks via the Search tab.
      </div>
    `;
    return;
  }

  itemsToShow.forEach(ticker => {
    const stock = state.stocks[ticker];
    if (!stock) return;

    const isPositive = stock.change >= 0;
    const itemEl = document.createElement('div');
    itemEl.className = 'glass-panel p-4 rounded-2xl flex items-center justify-between cursor-pointer hover:border-gray-700 transition duration-300';
    itemEl.addEventListener('click', () => showStockDetail(ticker));
    itemEl.innerHTML = `
      <div>
        <div class="font-bold font-display text-white text-base">${stock.ticker}</div>
        <div class="text-xs text-gray-400">${stock.name}</div>
      </div>
      <div class="text-right" data-price-flash="${stock.ticker}">
        <div class="font-bold text-white text-base">${formatCurrency(stock.price)}</div>
        <div class="text-xs ${isPositive ? 'text-emerald-400' : 'text-red-400'} font-medium">
          ${formatPercent(stock.changePercent)}
        </div>
      </div>
    `;
    container.appendChild(itemEl);
  });
}

function updateDashboardRealtime() {
  // Update S&P 500 & Nasdaq live values
  const spy = state.stocks['SPY'];
  const qqq = state.stocks['QQQ'];

  if (spy && qqq) {
    document.getElementById('spy-index-price').innerText = formatCurrency(spy.price);
    const spyChange = document.getElementById('spy-index-change');
    spyChange.innerText = formatPercent(spy.changePercent);
    spyChange.className = spy.change >= 0 ? 'text-xs text-emerald-400 font-medium' : 'text-xs text-red-400 font-medium';

    document.getElementById('qqq-index-price').innerText = formatCurrency(qqq.price);
    const qqqChange = document.getElementById('qqq-index-change');
    qqqChange.innerText = formatPercent(qqq.changePercent);
    qqqChange.className = qqq.change >= 0 ? 'text-xs text-emerald-400 font-medium' : 'text-xs text-red-400 font-medium';
  }

  // Update prices on the dashboard cards
  state.watchlist.slice(0, 3).forEach(ticker => {
    const stock = state.stocks[ticker];
    if (!stock) return;
    const parent = document.querySelectorAll(`[data-price-flash="${ticker}"]`);
    parent.forEach(p => {
      const priceText = p.querySelector('.text-base');
      const pctText = p.querySelector('.text-xs');
      if (priceText) priceText.innerText = formatCurrency(stock.price);
      if (pctText) {
        pctText.innerText = formatPercent(stock.changePercent);
        pctText.className = `text-xs ${stock.change >= 0 ? 'text-emerald-400' : 'text-red-400'} font-medium`;
      }
    });
  });

  // Update top gainers/losers live values
  renderTopGainersLosers();

  // Update Portfolio value shown on main dashboard
  updateDashboardPortfolioSummary();
}

function updateDashboardPortfolioSummary() {
  let totalEquity = 0;
  Object.keys(state.portfolio.holdings).forEach(ticker => {
    const stock = state.stocks[ticker];
    if (stock) {
      totalEquity += state.portfolio.holdings[ticker].shares * stock.price;
    }
  });

  const totalVal = state.portfolio.balance + totalEquity;
  document.getElementById('dash-portfolio-val').innerText = formatCurrency(totalVal);
  
  // Calculate relative gains based on original starting $10,000 buying power
  const originalBalance = 10000;
  const gain = totalVal - originalBalance;
  const gainPct = (gain / originalBalance) * 100;

  const gainEl = document.getElementById('dash-portfolio-gain');
  gainEl.innerText = `${gain >= 0 ? '+' : ''}${formatCurrency(gain)} (${formatPercent(gainPct)})`;
  gainEl.className = gain >= 0 ? 'text-emerald-400 text-xs font-semibold' : 'text-red-400 text-xs font-semibold';
}

function renderTopGainersLosers() {
  const container = document.getElementById('swipe-gainers-container');
  if (!container) return;

  // Sort stocks
  const sorted = Object.values(state.stocks).filter(s => s.ticker !== 'SPY' && s.ticker !== 'QQQ')
    .sort((a, b) => b.changePercent - a.changePercent);

  const topGainers = sorted.slice(0, 3);
  const topLosers = sorted.slice(-3).reverse();

  container.innerHTML = '';

  // Add Top Gainer Slide
  topGainers.forEach(stock => {
    const card = document.createElement('div');
    card.className = 'flex-shrink-0 w-36 glass-panel glow-green p-3 rounded-2xl cursor-pointer';
    card.addEventListener('click', () => showStockDetail(stock.ticker));
    card.innerHTML = `
      <div class="flex items-center justify-between mb-1">
        <span class="font-bold text-white text-sm font-display">${stock.ticker}</span>
        <span class="px-1.5 py-0.5 rounded-md bg-emerald-500/20 text-emerald-400 text-[10px] font-bold">Top</span>
      </div>
      <div class="text-[11px] text-gray-400 truncate">${stock.name}</div>
      <div class="mt-2 text-white font-bold text-sm" data-price-flash="${stock.ticker}">${formatCurrency(stock.price)}</div>
      <div class="text-xs text-emerald-400 font-semibold">${formatPercent(stock.changePercent)}</div>
    `;
    container.appendChild(card);
  });

  // Add Top Loser Slide
  topLosers.forEach(stock => {
    const card = document.createElement('div');
    card.className = 'flex-shrink-0 w-36 glass-panel glow-red p-3 rounded-2xl cursor-pointer';
    card.addEventListener('click', () => showStockDetail(stock.ticker));
    card.innerHTML = `
      <div class="flex items-center justify-between mb-1">
        <span class="font-bold text-white text-sm font-display">${stock.ticker}</span>
        <span class="px-1.5 py-0.5 rounded-md bg-red-500/20 text-red-400 text-[10px] font-bold">Dip</span>
      </div>
      <div class="text-[11px] text-gray-400 truncate">${stock.name}</div>
      <div class="mt-2 text-white font-bold text-sm" data-price-flash="${stock.ticker}">${formatCurrency(stock.price)}</div>
      <div class="text-xs text-red-400 font-semibold">${formatPercent(stock.changePercent)}</div>
    `;
    container.appendChild(card);
  });
}

// RENDER: Search Screen
function renderSearchResults() {
  const container = document.getElementById('search-results');
  container.innerHTML = '';

  const query = state.searchQuery.toUpperCase().trim();
  const allStocks = Object.values(state.stocks);

  const filtered = allStocks.filter(stock => 
    stock.ticker.includes(query) || stock.name.toUpperCase().includes(query)
  );

  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="text-center py-10 text-gray-500">
        No tickers match "${state.searchQuery}"
      </div>
    `;
    return;
  }

  filtered.forEach(stock => {
    const isWatchlisted = state.watchlist.includes(stock.ticker);
    const item = document.createElement('div');
    item.className = 'glass-panel p-4 rounded-2xl flex items-center justify-between cursor-pointer hover:border-gray-700 transition duration-300';
    
    // Clicking the item opens the details
    item.addEventListener('click', (e) => {
      // Prevent detail triggers when clicking the watchlist toggle
      if (e.target.closest('.watchlist-add-btn')) return;
      showStockDetail(stock.ticker);
    });

    item.innerHTML = `
      <div class="flex items-center space-x-3">
        <div>
          <div class="font-bold text-white font-display">${stock.ticker}</div>
          <div class="text-xs text-gray-400">${stock.name}</div>
        </div>
      </div>
      <div class="flex items-center space-x-4">
        <div class="text-right">
          <div class="font-bold text-white">${formatCurrency(stock.price)}</div>
          <div class="text-xs ${stock.change >= 0 ? 'text-emerald-400' : 'text-red-400'} font-semibold">
            ${formatPercent(stock.changePercent)}
          </div>
        </div>
        <button class="watchlist-add-btn p-2 rounded-full hover:bg-gray-800 transition" data-ticker="${stock.ticker}">
          <i data-lucide="${isWatchlisted ? 'check-circle-2' : 'plus'}" class="${isWatchlisted ? 'text-indigo-400 stroke-[2.5]' : 'text-gray-400'} w-5 h-5"></i>
        </button>
      </div>
    `;
    container.appendChild(item);
  });

  // Re-run Lucide Icons to replace icons
  lucide.createIcons();

  // Add click listeners to plus buttons
  container.querySelectorAll('.watchlist-add-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const ticker = btn.getAttribute('data-ticker');
      toggleWatchlist(ticker);
      renderSearchResults(); // refresh state icons
    });
  });
}

// RENDER: Watchlist Screen
function renderWatchlist() {
  const container = document.getElementById('watchlist-items-list');
  container.innerHTML = '';

  if (state.watchlist.length === 0) {
    container.innerHTML = `
      <div class="text-center py-20 text-gray-500">
        <i data-lucide="star" class="w-12 h-12 mx-auto mb-3 stroke-gray-600"></i>
        <div class="text-lg font-semibold text-gray-400">Your Watchlist is Empty</div>
        <p class="text-xs text-gray-600 mt-1 max-w-[200px] mx-auto">Explore and press the '+' button on stock tickers to add favorites.</p>
        <button onclick="switchTab('search')" class="mt-4 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 transition text-white text-xs font-semibold rounded-xl">
          Search Tickers
        </button>
      </div>
    `;
    lucide.createIcons();
    return;
  }

  state.watchlist.forEach(ticker => {
    const stock = state.stocks[ticker];
    if (!stock) return;

    const item = document.createElement('div');
    item.className = 'glass-panel p-4 rounded-2xl flex items-center justify-between cursor-pointer hover:border-gray-700 transition duration-300';
    item.addEventListener('click', () => showStockDetail(ticker));
    item.innerHTML = `
      <div class="flex items-center space-x-3">
        <div>
          <div class="font-bold text-white font-display text-base">${stock.ticker}</div>
          <div class="text-xs text-gray-400">${stock.name}</div>
        </div>
      </div>
      <div class="flex items-center space-x-3" data-price-flash="${stock.ticker}">
        <div class="text-right">
          <div class="font-bold text-white text-base">${formatCurrency(stock.price)}</div>
          <div class="text-xs ${stock.change >= 0 ? 'text-emerald-400' : 'text-red-400'} font-semibold">
            ${formatPercent(stock.changePercent)}
          </div>
        </div>
      </div>
    `;
    container.appendChild(item);
  });
}

function updateWatchlistRealtime() {
  state.watchlist.forEach(ticker => {
    const stock = state.stocks[ticker];
    if (!stock) return;

    const cell = document.querySelector(`#watchlist-items-list [data-price-flash="${ticker}"]`);
    if (cell) {
      const priceText = cell.querySelector('.text-white');
      const pctText = cell.querySelector('.text-xs');
      if (priceText) priceText.innerText = formatCurrency(stock.price);
      if (pctText) {
        pctText.innerText = formatPercent(stock.changePercent);
        pctText.className = `text-xs ${stock.change >= 0 ? 'text-emerald-400' : 'text-red-400'} font-semibold`;
      }
    }
  });
}

// RENDER: Portfolio Screen
function renderPortfolioTab() {
  const buyingPowerEl = document.getElementById('portfolio-buying-power');
  const holdingsContainer = document.getElementById('portfolio-holdings-list');

  buyingPowerEl.innerText = formatCurrency(state.portfolio.balance);
  holdingsContainer.innerHTML = '';

  const holdingTickers = Object.keys(state.portfolio.holdings);

  if (holdingTickers.length === 0) {
    holdingsContainer.innerHTML = `
      <div class="text-center py-10 text-gray-500 text-sm">
        No active holdings. Try buying stock assets using mock funds!
      </div>
    `;
    updatePortfolioRealtime();
    return;
  }

  holdingTickers.forEach(ticker => {
    const holding = state.portfolio.holdings[ticker];
    const stock = state.stocks[ticker];
    if (!stock || holding.shares <= 0) return;

    const totalCost = holding.shares * holding.averagePrice;
    const currentEquity = holding.shares * stock.price;
    const returnVal = currentEquity - totalCost;
    const returnPct = (returnVal / totalCost) * 100;
    const isReturnPositive = returnVal >= 0;

    const item = document.createElement('div');
    item.className = 'glass-panel p-4 rounded-2xl flex items-center justify-between cursor-pointer hover:border-gray-700 transition duration-300';
    item.addEventListener('click', () => showStockDetail(ticker));
    item.innerHTML = `
      <div>
        <div class="font-bold text-white font-display text-base">${ticker}</div>
        <div class="text-xs text-gray-400">${holding.shares} Shares @ ${formatCurrency(holding.averagePrice)}</div>
      </div>
      <div class="text-right" data-portfolio-row="${ticker}">
        <div class="font-bold text-white text-base">${formatCurrency(currentEquity)}</div>
        <div class="text-xs ${isReturnPositive ? 'text-emerald-400' : 'text-red-400'} font-semibold">
          ${isReturnPositive ? '+' : ''}${formatCurrency(returnVal)} (${formatPercent(returnPct)})
        </div>
      </div>
    `;
    holdingsContainer.appendChild(item);
  });

  updatePortfolioRealtime();
}

function updatePortfolioRealtime() {
  let totalEquity = 0;
  let totalCost = 0;

  Object.keys(state.portfolio.holdings).forEach(ticker => {
    const holding = state.portfolio.holdings[ticker];
    const stock = state.stocks[ticker];
    if (stock && holding.shares > 0) {
      const currentPrice = stock.price;
      const currentEquity = holding.shares * currentPrice;
      totalEquity += currentEquity;
      totalCost += holding.shares * holding.averagePrice;

      // Update individual row on portfolio page if active
      const row = document.querySelector(`[data-portfolio-row="${ticker}"]`);
      if (row) {
        const equityText = row.querySelector('.text-base');
        const returnText = row.querySelector('.text-xs');
        const returnVal = currentEquity - (holding.shares * holding.averagePrice);
        const returnPct = (returnVal / (holding.shares * holding.averagePrice)) * 100;
        const isReturnPositive = returnVal >= 0;

        if (equityText) equityText.innerText = formatCurrency(currentEquity);
        if (returnText) {
          returnText.innerText = `${isReturnPositive ? '+' : ''}${formatCurrency(returnVal)} (${formatPercent(returnPct)})`;
          returnText.className = `text-xs ${isReturnPositive ? 'text-emerald-400' : 'text-red-400'} font-semibold`;
        }
      }
    }
  });

  const totalValue = state.portfolio.balance + totalEquity;
  const portfolioValEl = document.getElementById('portfolio-total-val');
  if (portfolioValEl) portfolioValEl.innerText = formatCurrency(totalValue);

  // Profit calculations
  const totalReturn = totalValue - 10000; // base starting cash
  const totalReturnPct = (totalReturn / 10000) * 100;
  const returnEl = document.getElementById('portfolio-total-return');
  if (returnEl) {
    returnEl.innerText = `${totalReturn >= 0 ? '+' : ''}${formatCurrency(totalReturn)} (${formatPercent(totalReturnPct)})`;
    returnEl.className = `text-sm font-semibold ${totalReturn >= 0 ? 'text-emerald-400' : 'text-red-400'}`;
  }
}

// RENDER: News tab
function renderGeneralNews() {
  const container = document.getElementById('news-articles-list');
  container.innerHTML = '';

  MARKET_NEWS.forEach(news => {
    const item = document.createElement('div');
    item.className = 'glass-panel p-4 rounded-2xl flex flex-col space-y-2';
    item.innerHTML = `
      <div class="flex justify-between items-center text-[10px] font-bold text-indigo-400 tracking-wide uppercase">
        <span>${news.category}</span>
        <span class="text-gray-500">${news.time} • ${news.source}</span>
      </div>
      <div class="flex space-x-3">
        <div class="flex-1">
          <h3 class="font-bold text-white text-sm font-display leading-snug">${news.title}</h3>
          <p class="text-xs text-gray-400 mt-1 line-clamp-2 leading-relaxed">${news.summary}</p>
        </div>
        <img class="w-16 h-16 object-cover rounded-xl border border-gray-800" src="${news.image}" alt="news image" />
      </div>
    `;
    container.appendChild(item);
  });
}

// Watchlist operations
function toggleWatchlist(ticker) {
  const idx = state.watchlist.indexOf(ticker);
  if (idx > -1) {
    state.watchlist.splice(idx, 1);
    showToast(`${ticker} removed from watchlist`);
  } else {
    state.watchlist.push(ticker);
    showToast(`${ticker} added to watchlist`);
  }
  localStorage.setItem('stockpulse_watchlist', JSON.stringify(state.watchlist));
}

// Detail page Watchlist button
function toggleWatchlistDetail() {
  const ticker = state.selectedTicker;
  toggleWatchlist(ticker);
  updateWatchlistBtnUI(ticker);
}

function updateWatchlistBtnUI(ticker) {
  const btn = document.getElementById('btn-watchlist-toggle');
  const icon = btn.querySelector('i');
  const isWatchlisted = state.watchlist.includes(ticker);
  
  if (isWatchlisted) {
    btn.innerHTML = `<i data-lucide="check-circle" class="w-5 h-5 text-indigo-400"></i>`;
  } else {
    btn.innerHTML = `<i data-lucide="star" class="w-5 h-5 text-gray-400"></i>`;
  }
  lucide.createIcons();
}

// RENDER: Detailed Stock Screen
function showStockDetail(ticker) {
  state.selectedTicker = ticker;
  
  // Hide current active tab screen, show detailed view
  document.getElementById(`screen-${state.activeTab}`).classList.add('hidden');
  document.getElementById('screen-detail').classList.remove('hidden');

  // Fill in ticker and company name
  const stock = state.stocks[ticker];
  document.getElementById('detail-ticker').innerText = stock.ticker;
  document.getElementById('detail-company-name').innerText = stock.name;

  // Watchlist status
  updateWatchlistBtnUI(ticker);

  // Timeframe selector default
  document.querySelectorAll('.timeframe-btn').forEach(btn => {
    if (btn.getAttribute('data-timeframe') === '1M') {
      btn.classList.add('bg-indigo-600', 'text-white');
      btn.classList.remove('text-gray-400');
    } else {
      btn.classList.remove('bg-indigo-600', 'text-white');
      btn.classList.add('text-gray-400');
    }
  });
  state.selectedTimeframe = '1M';

  // Render prices and chart
  updateDetailViewRealtime();
  renderChart(ticker, '1M');
  renderDetailedNews(ticker);

  // Prefill alert price input & render active alerts list
  document.getElementById('alert-price-input').value = stock.price;
  renderAlertsList();

  // Load real history if Twelve Data key is configured (excluding Binance crypto)
  if (state.apiKey && ticker !== 'BTC' && ticker !== 'ETH') {
    fetchTwelveDataHistory(ticker);
  }
}

function updateDetailViewRealtime() {
  const ticker = state.selectedTicker;
  if (!ticker) return;
  const stock = state.stocks[ticker];
  if (!stock) return;

  const isPositive = stock.change >= 0;
  
  document.getElementById('detail-price').innerText = formatCurrency(stock.price);
  
  const pctEl = document.getElementById('detail-change-percent');
  pctEl.innerText = `${formatPercent(stock.changePercent)}`;
  pctEl.className = `text-sm font-semibold ${isPositive ? 'text-emerald-400' : 'text-red-400'}`;

  // Fill Stats Grid
  document.getElementById('stat-open').innerText = formatCurrency(stock.prevClose); // using close as open approx
  document.getElementById('stat-high').innerText = formatCurrency(stock.price * 1.015);
  document.getElementById('stat-low').innerText = formatCurrency(stock.price * 0.985);
  document.getElementById('stat-vol').innerText = stock.volume;
  document.getElementById('stat-pe').innerText = stock.peRatio;
  document.getElementById('stat-cap').innerText = stock.marketCap;

  // Render owned holdings quantity inside details
  const holding = state.portfolio.holdings[ticker];
  const holdingInfoEl = document.getElementById('detail-holding-info');
  if (holding && holding.shares > 0) {
    const currentEquity = holding.shares * stock.price;
    holdingInfoEl.innerHTML = `
      <div class="flex justify-between items-center bg-indigo-950/40 border border-indigo-500/20 p-3 rounded-xl mt-3 text-xs text-indigo-200">
        <div>You own: <span class="font-bold text-white">${holding.shares} shares</span></div>
        <div>Avg Cost: <span class="font-bold text-white">${formatCurrency(holding.averagePrice)}</span></div>
        <div>Equity: <span class="font-bold text-white">${formatCurrency(currentEquity)}</span></div>
      </div>
    `;
  } else {
    holdingInfoEl.innerHTML = '';
  }
}

function renderDetailedNews(ticker) {
  const container = document.getElementById('detail-news-container');
  container.innerHTML = '';

  const articles = STOCK_SPECIFIC_NEWS[ticker] || [];
  if (articles.length === 0) {
    container.innerHTML = `
      <div class="text-xs text-gray-500 italic mt-2">
        No specific news articles for ${ticker} today. Check the general News tab.
      </div>
    `;
    return;
  }

  articles.forEach(art => {
    const el = document.createElement('div');
    el.className = 'glass-panel p-3 rounded-xl flex flex-col space-y-1';
    el.innerHTML = `
      <div class="flex justify-between items-center text-[9px] text-gray-500 font-bold">
        <span>${ticker} UPDATE</span>
        <span>${art.time} • ${art.source}</span>
      </div>
      <h4 class="font-bold text-white text-xs font-display leading-tight">${art.title}</h4>
    `;
    container.appendChild(el);
  });
}

// RENDER: Chart wrapper
function renderChart(ticker, timeframe) {
  const stock = state.stocks[ticker];
  if (!stock) return;

  const dataPoints = stock.history[timeframe] || stock.history['1M'];
  const labels = dataPoints.map(p => p.x);
  const values = dataPoints.map(p => p.y);

  // Setup gradient lines
  const ctx = document.getElementById('stock-detail-chart').getContext('2d');

  if (state.chartInstance) {
    state.chartInstance.destroy();
  }

  const isPositive = stock.change >= 0;
  const strokeColor = isPositive ? '#10b981' : '#ef4444';
  const fillColorStart = isPositive ? 'rgba(16, 185, 129, 0.2)' : 'rgba(239, 68, 68, 0.2)';
  
  // Custom gradient setup
  const gradient = ctx.createLinearGradient(0, 0, 0, 180);
  gradient.addColorStop(0, fillColorStart);
  gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');

  state.chartInstance = new Chart(ctx, {
    type: 'line',
    data: {
      labels: labels,
      datasets: [{
        data: values,
        borderColor: strokeColor,
        borderWidth: 2,
        pointRadius: 0,
        pointHoverRadius: 4,
        pointHoverBackgroundColor: strokeColor,
        tension: 0.2,
        fill: true,
        backgroundColor: gradient,
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          enabled: true,
          mode: 'index',
          intersect: false,
          backgroundColor: '#1f2937',
          titleColor: '#9ca3af',
          bodyColor: '#ffffff',
          borderColor: '#374151',
          borderWidth: 1,
          callbacks: {
            label: function(context) {
              return ` Price: ${formatCurrency(context.parsed.y)}`;
            },
            title: function() {
              return ''; // hide labels
            }
          }
        }
      },
      scales: {
        x: {
          display: false,
        },
        y: {
          grid: {
            color: 'rgba(255, 255, 255, 0.03)',
            drawBorder: false,
          },
          ticks: {
            color: '#6b7280',
            font: { size: 9 },
            callback: function(value) {
              return '$' + value;
            }
          }
        }
      }
    }
  });
}

// TRADE MODAL operations
let activeTradeType = 'BUY'; // or SELL

function openTradeModal(type) {
  const ticker = state.selectedTicker;
  const stock = state.stocks[ticker];
  if (!stock) return;

  activeTradeType = type;
  document.getElementById('trade-modal-title').innerText = `${type} ${ticker}`;
  document.getElementById('trade-price-display').innerText = formatCurrency(stock.price);
  
  const cashEl = document.getElementById('trade-cash-avail');
  const sharesOwned = state.portfolio.holdings[ticker] ? state.portfolio.holdings[ticker].shares : 0;
  
  if (type === 'BUY') {
    cashEl.innerText = `Buying Power: ${formatCurrency(state.portfolio.balance)}`;
  } else {
    cashEl.innerText = `Holdings: ${sharesOwned} shares owned`;
  }

  // Clear modal input fields
  document.getElementById('trade-shares-input').value = '';
  document.getElementById('trade-total-cost').innerText = '$0.00';

  // Toggle button styling inside modal
  const execBtn = document.getElementById('trade-execute-btn');
  if (type === 'BUY') {
    execBtn.className = 'w-full py-3 bg-emerald-600 hover:bg-emerald-500 transition text-white font-bold rounded-xl text-sm shadow-lg glow-green';
    execBtn.innerText = 'Confirm Purchase';
  } else {
    execBtn.className = 'w-full py-3 bg-red-600 hover:bg-red-500 transition text-white font-bold rounded-xl text-sm shadow-lg glow-red';
    execBtn.innerText = 'Confirm Sale';
  }

  // Bind input calculations
  const sharesInput = document.getElementById('trade-shares-input');
  sharesInput.oninput = () => {
    const qty = parseInt(sharesInput.value) || 0;
    const total = qty * stock.price;
    document.getElementById('trade-total-cost').innerText = formatCurrency(total);
  };

  document.getElementById('trade-modal').classList.remove('hidden');
}

function executeTrade() {
  const ticker = state.selectedTicker;
  const stock = state.stocks[ticker];
  const qty = parseInt(document.getElementById('trade-shares-input').value) || 0;

  if (qty <= 0) {
    showToast('Please enter a valid quantity of shares.');
    return;
  }

  const cost = qty * stock.price;

  if (activeTradeType === 'BUY') {
    if (cost > state.portfolio.balance) {
      showToast('Insufficient buying power for this transaction!');
      return;
    }

    // Deduct Balance
    state.portfolio.balance = parseFloat((state.portfolio.balance - cost).toFixed(2));

    // Update holdings
    if (!state.portfolio.holdings[ticker]) {
      state.portfolio.holdings[ticker] = { shares: 0, averagePrice: 0 };
    }

    const currentShares = state.portfolio.holdings[ticker].shares;
    const currentAvgPrice = state.portfolio.holdings[ticker].averagePrice;
    
    // Recalculate average price
    const newShares = currentShares + qty;
    const newAvgPrice = ((currentShares * currentAvgPrice) + cost) / newShares;

    state.portfolio.holdings[ticker].shares = newShares;
    state.portfolio.holdings[ticker].averagePrice = parseFloat(newAvgPrice.toFixed(2));

    showToast(`Successfully purchased ${qty} shares of ${ticker}!`);

  } else { // SELL
    const currentShares = state.portfolio.holdings[ticker] ? state.portfolio.holdings[ticker].shares : 0;
    if (qty > currentShares) {
      showToast('You do not own enough shares to sell!');
      return;
    }

    // Update Balance
    state.portfolio.balance = parseFloat((state.portfolio.balance + cost).toFixed(2));

    // Update holdings
    state.portfolio.holdings[ticker].shares -= qty;
    if (state.portfolio.holdings[ticker].shares === 0) {
      delete state.portfolio.holdings[ticker];
    }

    showToast(`Successfully sold ${qty} shares of ${ticker}!`);
  }

  // Save State
  localStorage.setItem('stockpulse_portfolio', JSON.stringify(state.portfolio));

  // Close modal and refresh UI
  document.getElementById('trade-modal').classList.add('hidden');
  updateDetailViewRealtime();
  renderPortfolioTab();
}

// Toast alerts helper
function showToast(message) {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = 'glass-panel px-4 py-3 rounded-2xl border border-indigo-500/30 text-white font-medium text-xs shadow-2xl flex items-center space-x-2 animate-bounce';
  toast.innerHTML = `
    <i data-lucide="info" class="w-4 h-4 text-indigo-400"></i>
    <span>${message}</span>
  `;
  container.appendChild(toast);
  
  lucide.createIcons();

  setTimeout(() => {
    toast.remove();
  }, 3500);
}

// Price Alerts Operations

function addPriceAlert() {
  const ticker = state.selectedTicker;
  const stock = state.stocks[ticker];
  if (!stock) return;

  const type = document.getElementById('alert-type-select').value;
  const targetVal = parseFloat(document.getElementById('alert-price-input').value);

  if (isNaN(targetVal) || targetVal <= 0) {
    showToast('Please enter a valid target price.');
    return;
  }

  const alert = {
    id: Date.now(),
    ticker: ticker,
    type: type,
    targetPrice: targetVal,
    active: true
  };

  state.alerts.push(alert);
  localStorage.setItem('stockpulse_alerts', JSON.stringify(state.alerts));
  
  showToast(`Alert set: ${ticker} goes ${type.toLowerCase()} ${formatCurrency(targetVal)}`);
  
  // Reset input
  document.getElementById('alert-price-input').value = stock.price;

  renderAlertsList();
}

function renderAlertsList() {
  const container = document.getElementById('detail-alerts-list');
  if (!container) return;

  container.innerHTML = '';
  const ticker = state.selectedTicker;
  const activeAlerts = state.alerts.filter(a => a.ticker === ticker && a.active);

  if (activeAlerts.length === 0) {
    container.innerHTML = `
      <div class="text-[10px] text-gray-500 italic py-2 text-center">
        No active price alerts set.
      </div>
    `;
    return;
  }

  activeAlerts.forEach(alert => {
    const row = document.createElement('div');
    row.className = 'flex justify-between items-center bg-gray-950/60 px-3 py-2 rounded-xl text-xs border border-gray-800 mt-2';
    row.innerHTML = `
      <span class="text-gray-300">
        Goes <span class="font-bold text-indigo-400">${alert.type === 'ABOVE' ? 'above' : 'below'}</span> ${formatCurrency(alert.targetPrice)}
      </span>
      <button class="delete-alert-btn p-1 rounded-lg hover:bg-gray-800 transition" data-id="${alert.id}">
        <i data-lucide="trash-2" class="w-3.5 h-3.5 text-red-400"></i>
      </button>
    `;
    container.appendChild(row);
  });

  lucide.createIcons();

  // Add delete listeners
  container.querySelectorAll('.delete-alert-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = parseInt(btn.getAttribute('data-id'));
      deletePriceAlert(id);
    });
  });
}

function deletePriceAlert(id) {
  state.alerts = state.alerts.filter(a => a.id !== id);
  localStorage.setItem('stockpulse_alerts', JSON.stringify(state.alerts));
  showToast('Price alert deleted');
  renderAlertsList();
}

function checkPriceAlerts() {
  let updated = false;

  state.alerts.forEach(alert => {
    if (!alert.active) return;
    const stock = state.stocks[alert.ticker];
    if (!stock) return;

    let triggered = false;
    if (alert.type === 'ABOVE' && stock.price >= alert.targetPrice) {
      triggered = true;
    } else if (alert.type === 'BELOW' && stock.price <= alert.targetPrice) {
      triggered = true;
    }

    if (triggered) {
      alert.active = false;
      updated = true;
      
      // Trigger notification toast
      showToast(`🚨 Alert: ${alert.ticker} reached ${formatCurrency(stock.price)} (Target: ${alert.type === 'ABOVE' ? '≥' : '≤'} ${formatCurrency(alert.targetPrice)})!`);
      
      // Play a premium synthesised notification chime
      playNotificationSound();
    }
  });

  if (updated) {
    localStorage.setItem('stockpulse_alerts', JSON.stringify(state.alerts));
    // If the user is currently viewing this ticker, refresh the alerts list
    if (state.selectedTicker) {
      renderAlertsList();
    }
  }
}

// Web Audio API Synthesised Notification Sound
function playNotificationSound() {
  try {
    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    
    osc.type = 'sine';
    // Arpeggio sound: E5 -> A5
    osc.frequency.setValueAtTime(659.25, audioCtx.currentTime); // E5
    osc.frequency.setValueAtTime(880, audioCtx.currentTime + 0.1); // A5
    
    gain.gain.setValueAtTime(0.12, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.45);
    
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    
    osc.start();
    osc.stop(audioCtx.currentTime + 0.5);
  } catch (e) {
    console.log("Audio feedback blocked by browser autoplay rules:", e);
  }
}

// REAL-WORLD API INTEGRATIONS

async function refreshRealWorldPrices() {
  // 1. Fetch real-world crypto from Binance (free, no-CORS, no-key)
  await fetchRealCryptoPrices();

  // 2. Fetch real-world stocks from Twelve Data (if user provided their key)
  if (state.apiKey) {
    await fetchTwelveDataPrices();
  }
}

// Binance real-time crypto price updater
async function fetchRealCryptoPrices() {
  try {
    const tickers = ['BTC', 'ETH'];
    for (let symbol of tickers) {
      const pair = symbol === 'BTC' ? 'BTCUSDT' : 'ETHUSDT';
      const response = await fetch(`https://api.binance.com/api/v3/ticker/price?symbol=${pair}`);
      const data = await response.json();
      
      if (data && data.price) {
        const newPrice = parseFloat(data.price);
        updateStockPrice(symbol, newPrice);
      }
    }
  } catch (err) {
    console.error("Error fetching crypto prices from Binance:", err);
  }
}

// Twelve Data multi-stock real-time price updater
async function fetchTwelveDataPrices() {
  if (!state.apiKey) return;
  try {
    const stockTickers = ['AAPL', 'MSFT', 'GOOGL', 'NVDA', 'TSLA', 'AMZN', 'META', 'NFLX', 'SPY', 'QQQ'];
    const response = await fetch(`https://api.twelvedata.com/price?symbol=${stockTickers.join(',')}&apikey=${state.apiKey}`);
    const data = await response.json();

    if (data) {
      stockTickers.forEach(ticker => {
        let item = data[ticker];
        // If data returned is single-symbol fallback object instead of multi-list
        if (!item && data.price && stockTickers.length === 1) {
          item = data;
        }
        if (item && item.price) {
          const newPrice = parseFloat(item.price);
          updateStockPrice(ticker, newPrice);
        } else if (data[ticker] && data[ticker].price) {
          const newPrice = parseFloat(data[ticker].price);
          updateStockPrice(ticker, newPrice);
        }
      });
    }
  } catch (err) {
    console.error("Error fetching stock prices from Twelve Data:", err);
  }
}

// Update single stock price metrics, trigger alerts, and flash cells
function updateStockPrice(ticker, newPrice) {
  const stock = state.stocks[ticker];
  if (!stock || stock.price === newPrice) return;

  const oldPrice = stock.price;
  stock.price = newPrice;
  stock.change = parseFloat((stock.price - stock.prevClose).toFixed(2));
  stock.changePercent = (stock.change / stock.prevClose) * 100;

  // Update history
  const oneDHist = stock.history['1D'];
  if (oneDHist && oneDHist.length > 0) {
    oneDHist.shift();
    oneDHist.push({ x: oneDHist.length, y: stock.price });
  }

  // Trigger UI flash animations
  triggerPriceFlash(ticker, newPrice >= oldPrice);
}

// Load real-world historical chart data when opening detail view
async function fetchTwelveDataHistory(ticker) {
  if (!state.apiKey) return;
  try {
    const response = await fetch(`https://api.twelvedata.com/time_series?symbol=${ticker}&interval=1day&outputsize=30&apikey=${state.apiKey}`);
    const data = await response.json();

    if (data && data.values && data.values.length > 0) {
      // Twelve Data returns in reverse chronological order. Reverse to chronological order.
      const formattedPoints = data.values.reverse().map((item, idx) => ({
        x: idx,
        y: parseFloat(parseFloat(item.close).toFixed(2))
      }));
      
      // Update state history
      state.stocks[ticker].history['1M'] = formattedPoints;
      
      // Re-render chart if still viewing this ticker
      if (state.selectedTicker === ticker && state.selectedTimeframe === '1M') {
        renderChart(ticker, '1M');
      }
    }
  } catch (err) {
    console.error("Error fetching historical charts from Twelve Data:", err);
  }
}

// Boot strap
window.onload = init;
