import { useMemo } from "react";
import { PieChart as PieChartIcon } from "lucide-react";
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { CURRENCY_SYMBOLS, normalizeQuote, getFxRate, getMajorCurrency, formatCurrencyNumber } from "../services/marketData";
import { usePortfolioStore } from "../store/usePortfolioStore";

const COLORS = [
  "#60A5FA", "#A78BFA", "#2DD4BF", "#FBBF24", "#FB7185",
  "#818CF8", "#F472B6", "#34D399", "#38BDF8", "#C084FC",
  "#A3E635", "#F87171", "#22D3EE", "#FB923C", "#E879F9",
  "#FACC15", "#4ADE80", "#94A3B8", "#A8A29E", "#3B82F6",
  "#8B5CF6", "#14B8A6", "#F59E0B", "#F43F5E", "#86EFAC",
  "#6366F1", "#EC4899", "#10B981", "#0EA5E9", "#A855F7",
  "#84CC16", "#EF4444", "#06B6D4", "#F97316", "#D946EF",
  "#EAB308", "#22C55E", "#64748B", "#78716C", "#F0ABFC",
  "#7DD3FC", "#A5B4FC", "#5EEAD4", "#FCD34D", "#FDA4AF",
  "#6EE7B7", "#D8B4FE", "#FCA5A5", "#67E8F9", "#FDBA74",
];

const CURRENCY_COLORS: Record<string, string> = {
  PLN: "#AC8CF0",
  EUR: "#36CBB4",
  USD: "#599DF5",
  GBP: "#F0A875",
};


const panel: React.CSSProperties = {
  background: "var(--bg-panel)",
  border: "1px solid var(--border-primary)",
  borderRadius: "12px",
  overflow: "hidden",
  display: "flex",
  flexDirection: "column",
  boxShadow: "var(--card-shadow)",
};

const panelHeader: React.CSSProperties = {
  padding: "14px 24px",
  borderBottom: "1px solid var(--border-primary)",
};

const openPlGridStyle: React.CSSProperties = {
  gridTemplateColumns: "minmax(0, 2.5fr) minmax(0, 1.7fr) minmax(0, 1.9fr) minmax(0, 1.9fr) minmax(0, 2fr)",
};

function formatAmount(value: number, currency?: string): string {
  return formatCurrencyNumber(value, currency);
}

function formatSignedCurrency(value: number, currency: string, symbol: string): string {
  const clean = Math.abs(value) < 0.005 ? 0 : value;
  const prefix = clean > 0 ? "+" : clean < 0 ? "-" : "";
  return `${prefix}${formatAmount(Math.abs(clean), currency)} ${symbol}`;
}

function formatSignedPercent(value: number): string {
  const clean = Math.abs(value) < 0.005 ? 0 : value;
  const prefix = clean > 0 ? "+" : clean < 0 ? "-" : "";
  return `${prefix}${Math.abs(clean).toFixed(2)}%`;
}

function getPlColor(value: number): string {
  const clean = Math.abs(value) < 0.005 ? 0 : value;
  if (clean > 0) return "var(--color-success)";
  if (clean < 0) return "var(--color-danger)";
  return "var(--text-secondary)";
}

export function AllocationPage() {
  const { holdings, quotes, fxRates, baseCurrency, isPrivacyModeEnabled } = usePortfolioStore();
  const baseSymbol = CURRENCY_SYMBOLS[baseCurrency] ?? baseCurrency;
  const baseRate = getFxRate(baseCurrency, fxRates) || 1.0;
  const mask = "*****";

  const { holdingsData, currencyData, totalValue, totalCostBase } = useMemo(() => {
    const hData = holdings.map(h => {
      const rawQuote = quotes.find(q => q.symbol === h.symbol);
      const quote = rawQuote ? normalizeQuote(rawQuote) : undefined;
      let valueBase = 0;
      if (quote) {
        const vIntermediate = h.quantity * quote.price * getFxRate(quote.currency, fxRates);
        valueBase = vIntermediate / baseRate;
      }
      const cIntermediate = h.totalCost * getFxRate(h.currency, fxRates);
      const costBase = cIntermediate / baseRate;
      const avgCostBase = h.quantity > 0 ? costBase / h.quantity : 0;
      const plBase = valueBase - costBase;
      const plPercent = costBase > 0 ? (plBase / costBase) * 100 : 0;

      return {
        name: h.symbol,
        symbol: h.symbol,
        stockName: quote?.name || h.symbol,
        price: quote?.price || 0,
        priceCurrency: quote?.currency || getMajorCurrency(h.currency),
        avgCost: h.quantity > 0 ? h.totalCost / h.quantity : 0,
        costCurrency: getMajorCurrency(h.currency),
        avgCostBase,
        totalCostBase: costBase,
        plBase,
        plPercent,
        value: valueBase,
        quantity: h.quantity,
      };
    }).filter(d => d.value > 0).sort((a, b) => b.value - a.value);

    const tValue = hData.reduce((sum, d) => sum + d.value, 0);
    const tCost = hData.reduce((sum, d) => sum + d.totalCostBase, 0);

    const currencyMap = new Map<string, number>();
    for (const item of hData) {
      const curr = getMajorCurrency(item.priceCurrency || baseCurrency);
      currencyMap.set(curr, (currencyMap.get(curr) ?? 0) + item.value);
    }
    const cData = Array.from(currencyMap.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);

    return { holdingsData: hData, currencyData: cData, totalValue: tValue, totalCostBase: tCost };
  }, [holdings, quotes, fxRates, baseCurrency, baseRate]);

  const totalPlBase = totalValue - totalCostBase;
  const totalPlPercent = totalCostBase > 0 ? (totalPlBase / totalCostBase) * 100 : 0;

  if (holdings.length === 0) {
    return (
      <div className="flex flex-col items-center py-4 w-full" style={{ minHeight: "88vh" }}>
        <div className="w-full max-w-6xl space-y-6 flex-1 flex flex-col">
          <div className="flex items-end justify-between">
            <h1 className="text-2xl font-semibold tracking-tight" style={{ color: "var(--text-primary)" }}>Allocation</h1>
            <div className="flex flex-col items-end">
              <span className="text-sm font-medium" style={{ color: "var(--text-tertiary)" }}>Total Value</span>
              <span className="text-2xl font-semibold font-mono tracking-tight" style={{ color: "var(--text-primary)" }}>
                {isPrivacyModeEnabled ? mask : formatAmount(0, baseCurrency)} <span className="text-xl text-[var(--text-muted)] font-sans ml-1">{baseSymbol}</span>
              </span>
            </div>
          </div>
          <div className="flex-1 flex flex-col items-center justify-center">
            <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-4" style={{ background: "var(--border-primary)" }}>
              <PieChartIcon size={22} style={{ color: "var(--text-quaternary)" }} />
            </div>
            <p className="text-sm font-medium" style={{ color: "var(--text-tertiary)" }}>No data to display. Add transactions to see your allocation.</p>
          </div>
        </div>
      </div>
    );
  }

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      const percent = totalValue > 0 ? ((data.value / totalValue) * 100).toFixed(1) : "0.0";
      const formattedValue = formatAmount(data.value, baseCurrency);

      return (
        <div className="p-3 rounded-lg shadow-xl border" style={{ background: "var(--bg-base)", borderColor: "var(--border-primary)" }}>
          <p className="text-sm font-medium mb-2" style={{ color: "var(--text-secondary)" }}>{data.name}</p>
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-6">
              <span className="text-xs" style={{ color: "var(--text-muted)" }}>Value</span>
              <span className="text-xs font-mono font-medium" style={{ color: "var(--text-secondary)" }}>
                {isPrivacyModeEnabled ? mask : `${formattedValue} ${baseSymbol}`}
              </span>
            </div>
            <div className="flex items-center justify-between gap-6">
              <span className="text-xs" style={{ color: "var(--text-muted)" }}>Allocation</span>
              <span className="text-xs font-mono font-medium" style={{ color: "var(--text-secondary)" }}>
                {percent}%
              </span>
            </div>
          </div>
        </div>
      );
    }
    return null;
  };

  const renderLegend = (props: any) => {
    const { payload } = props;
    return (
      <ul className="flex flex-wrap justify-center gap-x-5 gap-y-2 mt-2">
        {payload.map((entry: any, index: number) => {
          const data = entry.payload;
          const percent = totalValue > 0 ? ((data.value / totalValue) * 100).toFixed(1) : "0.0";
          return (
            <li key={`item-${index}`} className="flex items-center gap-2">
              <span style={{ width: 8, height: 8, borderRadius: "50%", backgroundColor: entry.color, display: "inline-block" }} />
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-medium" style={{ color: "var(--text-muted)" }}>{entry.value}</span>
                <span className="text-[11px]" style={{ color: "var(--text-tertiary)" }}>{percent}%</span>
              </div>
            </li>
          );
        })}
      </ul>
    );
  };

  const renderCurrencyLegend = (props: any) => {
    const { payload } = props;
    return (
      <ul className="grid grid-cols-2 gap-x-6 gap-y-2.5 w-fit mx-auto mt-3">
        {payload.map((entry: any, index: number) => {
          const data = entry.payload;
          const percent = totalValue > 0 ? ((data.value / totalValue) * 100).toFixed(1) : "0.0";
          return (
            <li key={`currency-item-${index}`} className="flex items-center gap-2">
              <span style={{ width: 8, height: 8, borderRadius: "50%", backgroundColor: entry.color, display: "inline-block", flexShrink: 0 }} />
              <div className="flex items-center gap-1.5">
                <span className="text-xs font-medium" style={{ color: "var(--text-muted)" }}>{entry.value}</span>
                <span className="text-[11px]" style={{ color: "var(--text-tertiary)" }}>{percent}%</span>
              </div>
            </li>
          );
        })}
      </ul>
    );
  };

  return (
    <div className="flex flex-col items-center py-4 w-full" style={{ minHeight: "88vh" }}>
      <div className="w-full max-w-6xl space-y-6 flex-1">
        <div className="flex items-end justify-between">
          <h1 className="text-2xl font-semibold tracking-tight" style={{ color: "var(--text-primary)" }}>Allocation</h1>
          <div className="flex flex-col items-end">
            <span className="text-sm font-medium" style={{ color: "var(--text-tertiary)" }}>Total Value</span>
            <span className="text-2xl font-semibold font-mono tracking-tight" style={{ color: "var(--text-primary)" }}>
              {isPrivacyModeEnabled ? mask : formatAmount(totalValue, baseCurrency)} <span className="text-xl text-[var(--text-muted)] font-sans ml-1">{baseSymbol}</span>
            </span>
          </div>
        </div>

        <div style={panel}>
          <div style={panelHeader}>
            <span className="text-sm font-semibold uppercase tracking-widest" style={{ color: "var(--text-tertiary)" }}>
              Holdings by ticker
            </span>
          </div>
          <div className="p-6 flex-1 flex flex-col justify-center min-h-[460px] select-none cursor-default" style={{ userSelect: "none", WebkitUserSelect: "none" }}>
            <ResponsiveContainer width="100%" height={420} className="allocation-chart" style={{ userSelect: "none" }}>
              <PieChart style={{ userSelect: "none", outline: "none" }}>
                <Pie
                  data={holdingsData}
                  cx="50%"
                  cy="45%"
                  innerRadius={100}
                  outerRadius={165}
                  paddingAngle={1}
                  dataKey="value"
                  stroke="var(--bg-panel)"
                  strokeWidth={3}
                  isAnimationActive={false}
                >
                  {holdingsData.map((_entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip content={<CustomTooltip />} isAnimationActive={false} />
                <Legend content={renderLegend} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div style={panel}>
          <div style={panelHeader}>
            <span className="text-sm font-semibold uppercase tracking-widest" style={{ color: "var(--text-tertiary)" }}>
              Assets Breakdown
            </span>
          </div>
          <div className="flex flex-col">
            <div className="grid grid-cols-12 gap-4 px-6 py-3 border-b border-[var(--border-primary)] text-xs font-medium text-[var(--text-tertiary)] uppercase tracking-wider">
              <div className="col-span-4">Name / ticker</div>
              <div className="col-span-3 text-right">Current Price / Average Cost</div>
              <div className="col-span-3 text-right">Market Value</div>
              <div className="col-span-2 text-right">Allocation</div>
            </div>
            <div className="flex flex-col">
              {holdingsData.map((item, index) => {
                const percent = totalValue > 0 ? ((item.value / totalValue) * 100).toFixed(1) : "0.0";
                const color = COLORS[index % COLORS.length];

                return (
                  <div key={item.symbol} className="grid grid-cols-12 gap-4 px-6 py-4 border-b border-[var(--border-primary)] last:border-0 items-center hover:bg-[var(--border-primary)] transition-colors">
                    <div className="col-span-4 flex flex-col overflow-hidden">
                      <span className="text-sm font-medium text-[var(--text-secondary)] truncate" title={item.stockName}>{item.stockName}</span>
                      <span className="text-xs text-[var(--text-tertiary)] mt-0.5 truncate">{item.symbol}</span>
                    </div>
                    <div className="col-span-3 flex flex-col items-end overflow-hidden">
                      <span
                        className="text-sm font-mono text-[var(--text-secondary)] truncate w-full text-right"
                        title={isPrivacyModeEnabled ? undefined : `${formatAmount(item.price, item.priceCurrency)} ${item.priceCurrency}`}
                      >
                        {isPrivacyModeEnabled ? mask : formatAmount(item.price, item.priceCurrency)} {item.priceCurrency}
                      </span>
                      <span
                        className="text-xs font-mono text-[var(--text-tertiary)] mt-0.5 truncate w-full text-right"
                        title={isPrivacyModeEnabled ? undefined : `Avg: ${formatAmount(item.avgCost, item.costCurrency)} ${item.costCurrency}`}
                      >
                        Avg Cost: {isPrivacyModeEnabled ? mask : formatAmount(item.avgCost, item.costCurrency)} {item.costCurrency}
                      </span>
                    </div>
                    <div className="col-span-3 flex flex-col items-end overflow-hidden">
                      <span
                        className="text-sm font-mono text-[var(--text-secondary)] truncate w-full text-right"
                        title={isPrivacyModeEnabled ? undefined : `${formatAmount(item.value, baseCurrency)} ${baseCurrency}`}
                      >
                        {isPrivacyModeEnabled ? mask : formatAmount(item.value, baseCurrency)} {baseSymbol}
                      </span>
                      <span
                        className="text-xs font-mono text-[var(--text-tertiary)] mt-0.5 truncate w-full text-right"
                        title={isPrivacyModeEnabled ? undefined : `${item.quantity} shares x ${formatAmount(item.price, item.priceCurrency)} ${item.priceCurrency}`}
                      >
                        {isPrivacyModeEnabled ? mask : item.quantity.toLocaleString(undefined, { maximumFractionDigits: 4 })} shares x {isPrivacyModeEnabled ? mask : formatAmount(item.price, item.priceCurrency)} {item.priceCurrency}
                      </span>
                    </div>
                    <div className="col-span-2 flex flex-col items-end justify-center overflow-hidden">
                      <span className="text-sm font-mono font-medium text-right mb-1.5" style={{ color }}>
                        {percent}%
                      </span>
                      <div className="w-28 h-1.5 bg-[var(--border-primary)] rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${percent}%`, backgroundColor: color }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-8" style={panel}>
            <div style={panelHeader}>
              <span className="text-sm font-semibold uppercase tracking-widest" style={{ color: "var(--text-tertiary)" }}>
                Open Positions P/L
              </span>
            </div>
            <div className="overflow-x-auto flex-1 flex flex-col">
              <div className="min-w-[640px] flex flex-col flex-1">
                <div
                  className="grid gap-3 px-6 py-3 border-b border-[var(--border-primary)] text-xs font-medium text-[var(--text-tertiary)] uppercase tracking-wider whitespace-nowrap shrink-0"
                  style={{
                    ...openPlGridStyle,
                    paddingRight: holdingsData.length > 4 ? "calc(1.5rem + 12px)" : undefined,
                  }}
                >
                  <div>Name / ticker</div>
                  <div className="text-right">Avg Price</div>
                  <div className="text-right">Total Cost</div>
                  <div className="text-right">Market Value</div>
                  <div className="text-right">Profit / Loss</div>
                </div>

                <div className="flex flex-col max-h-[18rem] overflow-y-auto overflow-x-hidden">
                  {holdingsData.map((item) => {
                    const avgStr = formatAmount(item.avgCostBase, baseCurrency);
                    const costStr = formatAmount(item.totalCostBase, baseCurrency);
                    const valStr = formatAmount(item.value, baseCurrency);
                    const plValueStr = formatSignedCurrency(item.plBase, baseCurrency, baseSymbol);
                    const plPctStr = formatSignedPercent(item.plPercent);
                    const plColor = getPlColor(item.plBase);

                    return (
                      <div
                        key={`pl-${item.symbol}`}
                        className="grid gap-3 px-6 h-[4.5rem] shrink-0 border-b border-[var(--border-primary)] last:border-b-0 items-center hover:bg-[var(--border-primary)] transition-colors"
                        style={openPlGridStyle}
                      >
                        <div className="flex flex-col overflow-hidden">
                          <span className="text-sm font-medium text-[var(--text-secondary)] truncate" title={item.stockName}>
                            {item.stockName}
                          </span>
                          <span className="text-xs text-[var(--text-tertiary)] mt-0.5 truncate">
                            {item.symbol}
                          </span>
                        </div>

                        <div className="flex flex-col items-end overflow-hidden">
                          <span
                            className="text-sm font-mono text-[var(--text-secondary)] truncate w-full text-right"
                            title={isPrivacyModeEnabled ? undefined : `${avgStr} ${baseSymbol}`}
                          >
                            {isPrivacyModeEnabled ? mask : avgStr} {baseSymbol}
                          </span>
                        </div>

                        <div className="flex flex-col items-end overflow-hidden">
                          <span
                            className="text-sm font-mono text-[var(--text-secondary)] truncate w-full text-right"
                            title={isPrivacyModeEnabled ? undefined : `${costStr} ${baseSymbol}`}
                          >
                            {isPrivacyModeEnabled ? mask : costStr} {baseSymbol}
                          </span>
                        </div>

                        <div className="flex flex-col items-end overflow-hidden">
                          <span
                            className="text-sm font-mono text-[var(--text-secondary)] truncate w-full text-right"
                            title={isPrivacyModeEnabled ? undefined : `${valStr} ${baseSymbol}`}
                          >
                            {isPrivacyModeEnabled ? mask : valStr} {baseSymbol}
                          </span>
                        </div>

                        <div className="flex flex-col items-end overflow-hidden">
                          <span
                            className="text-sm font-mono font-medium truncate w-full text-right"
                            style={{ color: plColor }}
                            title={isPrivacyModeEnabled ? undefined : plValueStr}
                          >
                            {isPrivacyModeEnabled ? `${mask} ${baseSymbol}` : plValueStr}
                          </span>
                          <span
                            className="text-xs font-mono mt-0.5 truncate w-full text-right"
                            style={{ color: plColor }}
                          >
                            {plPctStr}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div
                  className="grid gap-3 px-6 py-4 border-t border-[var(--border-primary)] items-center shrink-0 mt-auto"
                  style={{
                    ...openPlGridStyle,
                    background: "var(--bg-hover)",
                    paddingRight: holdingsData.length > 4 ? "calc(1.5rem + 12px)" : undefined,
                  }}
                >
                  <div className="flex flex-col overflow-hidden">
                    <span className="text-sm font-semibold uppercase tracking-wider" style={{ color: "var(--text-primary)" }}>
                      Total
                    </span>
                    <span className="text-xs text-[var(--text-tertiary)] mt-0.5">
                      {holdingsData.length} {holdingsData.length === 1 ? "position" : "positions"}
                    </span>
                  </div>

                  <div className="flex flex-col items-end overflow-hidden">
                    <span className="text-sm font-mono text-[var(--text-tertiary)] text-right">—</span>
                  </div>

                  <div className="flex flex-col items-end overflow-hidden">
                    <span
                      className="text-sm font-mono font-semibold truncate w-full text-right"
                      style={{ color: "var(--text-primary)" }}
                      title={isPrivacyModeEnabled ? undefined : `${formatAmount(totalCostBase, baseCurrency)} ${baseSymbol}`}
                    >
                      {isPrivacyModeEnabled ? mask : formatAmount(totalCostBase, baseCurrency)} {baseSymbol}
                    </span>
                  </div>

                  <div className="flex flex-col items-end overflow-hidden">
                    <span
                      className="text-sm font-mono font-semibold truncate w-full text-right"
                      style={{ color: "var(--text-primary)" }}
                      title={isPrivacyModeEnabled ? undefined : `${formatAmount(totalValue, baseCurrency)} ${baseSymbol}`}
                    >
                      {isPrivacyModeEnabled ? mask : formatAmount(totalValue, baseCurrency)} {baseSymbol}
                    </span>
                  </div>

                  <div className="flex flex-col items-end overflow-hidden">
                    <span
                      className="text-sm font-mono font-semibold truncate w-full text-right"
                      style={{ color: getPlColor(totalPlBase) }}
                      title={isPrivacyModeEnabled ? undefined : formatSignedCurrency(totalPlBase, baseCurrency, baseSymbol)}
                    >
                      {isPrivacyModeEnabled ? `${mask} ${baseSymbol}` : formatSignedCurrency(totalPlBase, baseCurrency, baseSymbol)}
                    </span>
                    <span
                      className="text-xs font-mono font-medium mt-0.5 truncate w-full text-right"
                      style={{ color: getPlColor(totalPlBase) }}
                    >
                      {formatSignedPercent(totalPlPercent)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-4" style={panel}>
            <div style={panelHeader}>
              <span className="text-sm font-semibold uppercase tracking-widest" style={{ color: "var(--text-tertiary)" }}>
                Currency Exposure
              </span>
            </div>
            <div className="p-6 flex-1 flex flex-col justify-center min-h-[340px] select-none cursor-default" style={{ userSelect: "none", WebkitUserSelect: "none" }}>
              <ResponsiveContainer width="100%" height={300} className="allocation-chart" style={{ userSelect: "none" }}>
                <PieChart style={{ userSelect: "none", outline: "none" }}>
                  <Pie
                    data={currencyData}
                    cx="50%"
                    cy="44%"
                    innerRadius={60}
                    outerRadius={98}
                    paddingAngle={1}
                    dataKey="value"
                    stroke="var(--bg-panel)"
                    strokeWidth={3}
                    isAnimationActive={false}
                  >
                    {currencyData.map((entry, index) => (
                      <Cell
                        key={`currency-cell-${entry.name}`}
                        fill={CURRENCY_COLORS[entry.name] ?? COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} isAnimationActive={false} />
                  <Legend content={renderCurrencyLegend} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
