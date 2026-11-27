import { describe, expect, it } from "vitest";
import {
  FinnhubError,
  parseFinnhubCandles,
  parseFinnhubQuote,
  parseFinnhubSearch,
  rangeToCandleParams,
} from "@/lib/services/finnhub.service";

describe("Finnhub response parsers", () => {
  it("parses valid quote payload", () => {
    const quote = parseFinnhubQuote("aapl", {
      c: 228.5,
      d: 3.1,
      dp: 1.38,
      h: 230.0,
      l: 225.1,
      o: 226.0,
      pc: 225.4,
      t: 1730000000,
    });

    expect(quote.symbol).toBe("AAPL");
    expect(quote.currentPrice).toBe(228.5);
    expect(quote.change).toBe(3.1);
    expect(quote.percentChange).toBe(1.38);
  });

  it("throws FinnhubError on malformed quote payload", () => {
    expect(() =>
      parseFinnhubQuote("AAPL", { c: "not-a-number" })
    ).toThrow(FinnhubError);
  });

  it("filters colon-prefixed foreign exchange symbols in search results", () => {
    const results = parseFinnhubSearch({
      count: 2,
      result: [
        {
          description: "APPLE INC",
          displaySymbol: "AAPL",
          symbol: "AAPL",
          type: "Common Stock",
        },
        {
          description: "APPLE INC XETRA",
          displaySymbol: "APC.DE",
          symbol: "XETR:APC",
          type: "Common Stock",
        },
      ],
    });

    expect(results).toHaveLength(1);
    expect(results[0]?.symbol).toBe("AAPL");
  });

  it("parses valid OHLCV candles and handles no_data", () => {
    const ok = parseFinnhubCandles("NVDA", "D", {
      s: "ok",
      t: [1730000000, 1730086400],
      o: [135, 137],
      h: [139, 141],
      l: [134, 136],
      c: [138, 140],
      v: [45000000, 52000000],
    });

    expect(ok).not.toBeNull();
    expect(ok?.points).toHaveLength(2);
    expect(ok?.points[1]?.close).toBe(140);
    expect(ok?.source).toBe("finnhub");

    const empty = parseFinnhubCandles("NVDA", "D", { s: "no_data" });
    expect(empty).toBeNull();
  });

  it("maps chart ranges to Finnhub resolutions", () => {
    expect(rangeToCandleParams("1D").resolution).toBe("15");
    expect(rangeToCandleParams("1W").resolution).toBe("60");
    expect(rangeToCandleParams("1M").resolution).toBe("D");
    expect(rangeToCandleParams("5Y").resolution).toBe("W");
  });
});
