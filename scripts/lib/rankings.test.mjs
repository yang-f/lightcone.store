import test from 'node:test';
import assert from 'node:assert/strict';
import { buildRankings } from './rankings.mjs';

function model(
  id,
  {
    inputPerM,
    outputPerM,
    blendedPerM,
    tokens = null,
    contextLength,
    created,
    intelligenceIndex = null,
    codingAgentIndex = null,
  },
) {
  return {
    id,
    name: id,
    provider: 'Provider',
    pricing: { inputPerM, outputPerM, blendedPerM },
    usage: tokens === null ? null : { tokens, requests: 1 },
    contextLength,
    created,
    benchmarks: { intelligenceIndex, codingAgentIndex },
  };
}

const models = [
  model('a/model', { inputPerM: 1, outputPerM: 2, blendedPerM: 1.25, tokens: 100, contextLength: 1000, created: '2026-01-01' }),
  model('b/free-high', { inputPerM: 0, outputPerM: 0, blendedPerM: 0, tokens: 300, contextLength: 500, created: '2026-06-01' }),
  model('c/free-null', { inputPerM: 0, outputPerM: 0, blendedPerM: 0, tokens: null, contextLength: 2000, created: '2026-03-01' }),
  model('d/cheap', { inputPerM: 0.1, outputPerM: 0.4, blendedPerM: 0.175, tokens: 0, contextLength: 4000, created: '2026-05-01' }),
  model('e/mid', { inputPerM: 0.5, outputPerM: 1, blendedPerM: 0.625, tokens: 50, contextLength: 8000, created: '2026-02-01' }),
  model('f/expensive', { inputPerM: 2, outputPerM: 8, blendedPerM: 3.5, tokens: 200, contextLength: 100, created: '2026-04-01' }),
  model('g/smart', { inputPerM: 1, outputPerM: 1, blendedPerM: 1, tokens: 10, contextLength: 500, created: '2026-02-01', intelligenceIndex: 60, codingAgentIndex: 55 }),
  model('h/smart', { inputPerM: 1, outputPerM: 1, blendedPerM: 1, tokens: 10, contextLength: 500, created: '2026-02-01', intelligenceIndex: 70, codingAgentIndex: null }),
];

const hf = [
  { id: 'org/a', trendingScore: 10 },
  { id: 'org/b', trendingScore: 50 },
  { id: 'org/c', trendingScore: 50 },
];

test('buildRankings orders boards by their stated metrics', () => {
  const r = buildRankings(models, hf);
  assert.deepEqual(r.usage, ['b/free-high', 'f/expensive', 'a/model', 'e/mid', 'g/smart', 'h/smart']);
  assert.deepEqual(r.lowPrice, ['d/cheap', 'e/mid', 'g/smart', 'h/smart', 'a/model', 'f/expensive']);
  assert.deepEqual(r.free, ['b/free-high', 'c/free-null']);
  assert.deepEqual(r.longContext, ['e/mid', 'd/cheap', 'c/free-null', 'a/model', 'b/free-high', 'g/smart', 'h/smart', 'f/expensive']);
  assert.deepEqual(r.newest, ['b/free-high', 'd/cheap', 'f/expensive', 'c/free-null', 'e/mid', 'g/smart', 'h/smart', 'a/model']);
  assert.deepEqual(r.openSourceTrending, ['org/b', 'org/c', 'org/a']);
  assert.deepEqual(r.intelligence, ['h/smart', 'g/smart']);
  assert.deepEqual(r.coding, ['g/smart']);
});

test('buildRankings respects limit and tie breaks by id', () => {
  const r = buildRankings(models, hf, 2);
  assert.deepEqual(r.usage, ['b/free-high', 'f/expensive']);
  assert.deepEqual(r.lowPrice, ['d/cheap', 'e/mid']);
  assert.deepEqual(r.free, ['b/free-high', 'c/free-null']);
  assert.deepEqual(r.longContext, ['e/mid', 'd/cheap']);
  assert.deepEqual(r.newest, ['b/free-high', 'd/cheap']);
  assert.deepEqual(r.openSourceTrending, ['org/b', 'org/c']);
  assert.deepEqual(r.intelligence, ['h/smart', 'g/smart']);
  assert.deepEqual(r.coding, ['g/smart']);
});

test('buildRankings handles empty inputs', () => {
  const r = buildRankings([], []);
  assert.deepEqual(r, {
    usage: [],
    lowPrice: [],
    free: [],
    longContext: [],
    newest: [],
    openSourceTrending: [],
    intelligence: [],
    coding: [],
  });
});
