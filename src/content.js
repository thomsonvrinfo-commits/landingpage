// All copy for the five scroll stops. [text, isItalic] pairs make up each headline.
export const STOPS = [
  {
    id: 'start',
    a: -0.1,
    b: 0.125,
    title: [['Replay synthetics '], ['candle by candle.', true]],
    text: 'Practice Volatility, Boom, Crash, Step and forex with no future data. Journal every trade. Find your edge.',
  },
  {
    id: 'replay',
    a: 0.125,
    b: 0.375,
    title: [['Candles form '], ['one at a time.', true]],
    text: 'Select any market, any timeframe. Watch candles form in real time, with no future data and no shortcuts.',
  },
  {
    id: 'journal',
    a: 0.375,
    b: 0.625,
    title: [['Journal it '], ['while it’s fresh.', true]],
    text: 'Document trades, review performance, and build structured trading habits over time.',
  },
  {
    id: 'edge',
    a: 0.625,
    b: 0.875,
    title: [['See what '], ['actually makes you money.', true]],
  },
  {
    id: 'begin',
    a: 0.875,
    b: 1.2,
    title: [['Be ready '], ['before the next trade.', true]],
  },
]

export const MARKETS = [
  'Volatility',
  'Boom',
  'Crash',
  'Step',
  'Jump',
  'Forex',
  'More brokers soon',
  'Free forever · $10/mo · $99/yr',
]

// Number shown on the "Edge" stop (win rate from the live dashboard screenshot)
export const EDGE_STAT = { value: 68, label: 'win rate this month · sample dashboard' }

export const EDGE_NOTE = 'Sample dashboard data. Past or simulated results do not guarantee future results.'

export const RISK_NOTE =
  'Trading involves risk. SynthEdge is a training and analytics tool, not financial advice. Official channels only: this site and the accounts above. SynthEdge never asks for your password, broker login or API token.'
