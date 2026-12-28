import { useState, useMemo } from "react";
import { Wallet, PieChart, Activity } from "lucide-react";
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { SummaryCard } from "../components/ui/SummaryCard";
import { CURRENCY_SYMBOLS, normalizeQuote, getFxRate, formatCurrencyNumber } from "../services/marketData";
import { usePortfolioStore } from "../store/usePortfolioStore";

function formatCurrency(value: number, currency: string, symbol: string): string {
  const abs = Math.abs(value);
  const formatted = formatCurrencyNumber(abs, currency);
  return `${value < 0 ? "-" : ""}${formatted} ${symbol}`;
}

const yAxisFormatter = (value: number, currency: string, symbol: string) => {
  if (value >= 1000000) {
    return `${formatCurrencyNumber(value / 1000000, currency, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}M ${symbol}`;
  }
  if (value >= 1000) {
    return `${formatCurrencyNumber(value / 1000, currency, { minimumFractionDigits: 1, maximumFractionDigits: 1 })}k ${symbol}`;
  }
  return `${formatCurrencyNumber(value, currency, { maximumFractionDigits: 2 })} ${symbol}`;
};

const CHART_COLOR = "var(--color-success)";

export function DashboardPage() {
  const {
    transactions,
    holdings,
    quotes,
    fxRates,
    baseCurrency,
    portfolioValue,
    totalCost,
    portfolioHistory,
    isPrivacyModeEnabled,
  } = usePortfolioStore();
  const mask = "*****";

  const [timeRange, setTimeRange] = useState<'3M' | '6M' | 'YTD' | '1Y' | '5Y'>('3M');

  const filteredHistory = useMemo(() => {
    if (!portfolioHistory) return [];
    const now = Date.now();
    let cutoff = 0;
    switch (timeRange) {
      case '3M': cutoff = now - 90 * 24 * 60 * 60 * 1000; break;
      case '6M': cutoff = now - 180 * 24 * 60 * 60 * 1000; break;
      case '1Y': cutoff = now - 365 * 24 * 60 * 60 * 1000; break;
      case '5Y': cutoff = now - 5 * 365 * 24 * 60 * 60 * 1000; break;
      case 'YTD':
        cutoff = new Date(new Date().getFullYear(), 0, 1).getTime();
        break;
    }
    return portfolioHistory
      .filter(d => d.timestamp >= cutoff)
      .map(d => ({
        ...d,
        date: new Date(d.timestamp).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      }));
  }, [portfolioHistory, timeRange]);

  const baseSymbol = CURRENCY_SYMBOLS[baseCurrency] ?? baseCurrency;
  const baseRate = getFxRate(baseCurrency, fxRates) || 1.0;
  const displayPortfolioValue = portfolioValue / baseRate;
  const displayTotalCost = totalCost / baseRate;
  const unrealizedPL = displayPortfolioValue - displayTotalCost;
  const unrealizedPLPercent = displayTotalCost > 0 ? (unrealizedPL / displayTotalCost) * 100 : 0;

  const { weightedDailyChange, dailyChangeValue } = (() => {
    if (!holdings.length || !quotes.length) return { weightedDailyChange: 0, dailyChangeValue: 0 };
    const priceMap = new Map(quotes.map(q => [q.symbol, normalizeQuote(q)]));
    let totalOldValue = 0, totalChangeValue = 0;
    for (const h of holdings) {
      const q = priceMap.get(h.symbol);
      if (q) {
        const denom = 1 + q.change_percent / 100;
        if (denom <= 0) continue;

        const rate = getFxRate(q.currency, fxRates);
        const currentValue = h.quantity * q.price * rate;
        const oldValue = currentValue / denom;
        totalOldValue += oldValue;
        totalChangeValue += currentValue - oldValue;
      }
    }
    return {
      weightedDailyChange: totalOldValue > 0 ? (totalChangeValue / totalOldValue) * 100 : 0,
      dailyChangeValue: totalChangeValue
    };
  })();

  const absChangeValue = Math.abs(dailyChangeValue / baseRate);
  const displayChangeVal = formatCurrency(absChangeValue, baseCurrency, baseSymbol);
  const displayChangeStr = `${displayChangeVal} ${weightedDailyChange >= 0 ? "+" : ""}${weightedDailyChange.toFixed(2)}%`;
  const displayValue = formatCurrency(displayPortfolioValue, baseCurrency, baseSymbol);
  const displayPL = `${unrealizedPL >= 0 ? "+" : ""}${formatCurrency(unrealizedPL, baseCurrency, baseSymbol)}`;
  const displayPLPct = `${unrealizedPLPercent >= 0 ? "+" : ""}${unrealizedPLPercent.toFixed(1)}%`;

  return (
    <>
      {/* summary cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <SummaryCard title={`Total Value (${baseCurrency})`} value={displayValue}
          changePrefix="Daily P/L " change={displayChangeStr} isPositive={weightedDailyChange >= 0} icon={<Wallet size={18} />} />
        <SummaryCard title={`Unrealized P/L (${baseCurrency})`} value={displayPL}
          change={displayPLPct} isPositive={unrealizedPL >= 0} icon={<PieChart size={18} />} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* performance chart */}
        <div className="lg:col-span-7 xl:col-span-8">
          <div
            className="rounded-xl flex flex-col h-[650px]"
            style={{ background: "var(--bg-panel)", border: "1px solid var(--border-primary)", boxShadow: "var(--card-shadow)" }}
          >
            <div
              className="flex items-center justify-between px-6 py-4 shrink-0"
              style={{ borderBottom: "1px solid var(--border-primary)" }}
            >
              <span className="text-xs font-semibold uppercase tracking-widest" style={{ color: "var(--text-tertiary)" }}>
                Portfolio Value Over Time
              </span>
              <div className="flex bg-[var(--segmented-bg)] rounded-lg p-1">
                {(['3M', '6M', 'YTD', '1Y', '5Y'] as const).map(range => (
                  <button
                    key={range}
                    onClick={() => setTimeRange(range)}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${timeRange === range
                      ? 'bg-[var(--segmented-active)] text-[var(--segmented-text)] shadow'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover-darker)]'
                      }`}
                  >
                    {range}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex-1 w-full h-full p-4 pt-6">
              {filteredHistory && filteredHistory.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={filteredHistory} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={CHART_COLOR} stopOpacity={0.4} />
                        <stop offset="95%" stopColor={CHART_COLOR} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <XAxis
                      dataKey="date"
                      stroke="var(--text-tertiary)"
                      tick={{ fill: 'var(--text-tertiary)', fontSize: 13 }}
                      tickLine={false}
                      axisLine={false}
                      minTickGap={30}
                    />
                    <YAxis
                      domain={['auto', 'auto']}
                      tickFormatter={(value) => (isPrivacyModeEnabled ? mask : yAxisFormatter(value, baseCurrency, baseSymbol))}
                      stroke="var(--text-tertiary)"
                      tick={{ fill: 'var(--text-tertiary)', fontSize: 13 }}
                      tickLine={false}
                      axisLine={false}
                      width={85}
                    />
                    <Tooltip
                      contentStyle={{ backgroundColor: 'var(--bg-panel)', borderColor: 'var(--border-primary)', color: '#fff', borderRadius: '8px', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.5)' }}
                      itemStyle={{ color: CHART_COLOR, fontWeight: 600 }}
                      labelStyle={{ color: 'var(--text-muted)', marginBottom: '4px' }}
                      formatter={(value: any) => [isPrivacyModeEnabled ? mask : `${formatCurrency(Number(value), baseCurrency, baseSymbol)}`, 'Value']}
                    />
                    <Area
                      type="monotone"
                      dataKey="value"
                      stroke={CHART_COLOR}
                      strokeWidth={2}
                      fillOpacity={1}
                      fill="url(#colorValue)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <span className="text-sm" style={{ color: "var(--text-muted)" }}>
                    No historical data available
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* transactions column */}
        <div className="lg:col-span-5 xl:col-span-4">
          {/* transactions panel */}
          <div
            className="rounded-xl flex flex-col overflow-hidden h-[650px]"
            style={{ background: "var(--bg-panel)", border: "1px solid var(--border-primary)", boxShadow: "var(--card-shadow)" }}
          >
            {/* panel header */}
            <div
              className="flex items-center justify-between px-6 py-4 shrink-0"
              style={{ borderBottom: "1px solid var(--border-primary)" }}
            >
              <span className="text-xs font-semibold uppercase tracking-widest" style={{ color: "var(--text-tertiary)" }}>
                Recent Transactions
              </span>
              <span className="text-xs font-mono" style={{ color: "var(--text-muted)" }}>
                {transactions.length} entries
              </span>
            </div>

            {/* transaction list */}
            <div className="flex-1 overflow-y-auto overflow-x-hidden">
              {transactions.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center gap-3">
                  <div
                    className="w-12 h-12 rounded-xl flex items-center justify-center"
                    style={{ background: "var(--border-primary)" }}
                  >
                    <Activity size={22} style={{ color: "var(--text-muted)" }} />
                  </div>
                  <p className="text-sm font-medium" style={{ color: "var(--text-tertiary)" }}>No transactions yet</p>
                  <p className="text-xs" style={{ color: "var(--text-muted)" }}>Use "Add Transaction" to get started</p>
                </div>
              ) : (
                <div>
                  {transactions.map((tx) => {
                    const sym = CURRENCY_SYMBOLS[tx.currency] || tx.currency;
                    const isBuy = tx.side === "BUY";
                    const quote = quotes.find(q => q.symbol === tx.symbol);
                    const displayName = quote?.name ? `${quote.name} (${tx.symbol})` : tx.symbol;

                    return (
                      <div
                        key={tx.id}
                        className="flex items-center justify-between px-6 py-5 transition-colors shrink-0 border-b border-[var(--border-primary)] last:border-b-0"
                        onMouseEnter={e => (e.currentTarget.style.background = "var(--bg-hover)")}
                        onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
                      >
                        {/* transaction left side */}
                        <div className="flex items-center gap-4 flex-1 min-w-0">
                          <div
                            className="w-9 h-9 rounded-lg flex items-center justify-center text-xs font-bold shrink-0"
                            style={isBuy
                              ? { background: "rgba(16,185,129,0.1)", color: "var(--color-success)", border: "1px solid rgba(16,185,129,0.2)" }
                              : { background: "rgba(244,63,94,0.08)", color: "var(--color-danger)", border: "1px solid rgba(244,63,94,0.15)" }
                            }
                          >
                            {isBuy ? "B" : "S"}
                          </div>
                          <div className="flex flex-col min-w-0 w-full">
                            <div className="text-sm font-semibold font-mono truncate w-full block" style={{ color: "var(--text-primary)" }}>{displayName}</div>
                            <div className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
                              {new Date(tx.date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                            </div>
                          </div>
                        </div>

                        {/* transaction right side */}
                        <div className="flex flex-col items-end shrink-0 ml-4">
                          <div className="text-sm font-semibold font-mono" style={{ color: "var(--text-primary)" }}>
                            {isPrivacyModeEnabled ? mask : `${sym}${formatCurrencyNumber(tx.price, tx.currency)}`}
                          </div>
                          <div className="text-xs mt-0.5" style={{ color: "var(--text-muted)" }}>
                            x{isPrivacyModeEnabled ? mask : tx.quantity} shares
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
