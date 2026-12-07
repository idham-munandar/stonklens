# StonkLens — the research agent that shows its work

A **non-trading** research agent for tokenized stocks on Base, built for the
Base Builder Quest (Stocks Maxxing Season), **Agentic Stock Finance** track.

It never places orders, never recommends buying or selling, and promises no
returns. It explains, simulates on paper, checks your own guardrails, and
writes an audit memo.

## Run it (one command)

```bash
cd app && python3 -m http.server 8000
```

Then open <http://localhost:8000>. No build step, no dependencies, no wallet.

(Any static file server works: `npx serve app`, etc. Opening `index.html`
directly also works; the live Base check needs http(s) in some browsers.)

## What it does

1. **Multiplier explainer** — pick a sample B20-style token (AAPLc, NVDAc,
   GOOGLc, SNDKc, MSFTc, TSLAc), see its `uiMultiplier`, what it means in
   underlying shares, and simulate a cash dividend, a 2-for-1 split, or a
   1-for-5 reverse split on a paper position — with a step-by-step agent trace.
2. **Paper portfolio simulator** — allocate paper dollars, run scenarios
   (market-open day, weekend stale NAV, −12% tech shock, dividend day), and
   see outcomes, concentration (largest name + HHI), and NAV staleness.
3. **Guardrail checker** — your own limits for concentration, extreme
   multipliers, NAV staleness, and shock drawdown; every flag is explained
   in plain language.
4. **Decision memo** — a copyable audit trail: what was checked, on what
   data, what was found, and its limits.
5. **Base integration panel** — honest labelling of what is live vs modelled.

## Data honesty

- Token prices and multipliers are **sample data**, labelled as such in the
  UI, used to teach B20 mechanics (uiMultiplier adjustments for dividends
  and splits, 24/7 on-chain movement vs US market hours, stale weekend NAV).
  This build never invents live quotes.
- The only live data is a **read-only** Base mainnet check from your browser:
  `eth_chainId` + `eth_blockNumber` against `https://mainnet.base.org` (fallback: `https://base.drpc.org`); the UI shows which endpoint answered.
  No wallet, no signing, no transactions. If the RPC is unreachable, the UI
  says so and claims no live values.
- Documented next step: read real B20 token contracts (uiMultiplier / NAV)
  via the same read-only RPC path.

## Model simplifications

Dividends are reinvested into the multiplier; the ex-dividend price drop is
modelled as equal to the dividend; taxes, fees, spreads, and slippage are
excluded. Education only — not financial advice.
