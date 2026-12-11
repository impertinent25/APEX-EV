import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseBoardFromSearchParams,
  parseStudySpotFromSearchParams
} from '../src/ui/deeplinkParse.js';

test('parseBoardFromSearchParams accepts flop', () => {
  const q = new URLSearchParams('board=2h,7d,Jc');
  assert.deepEqual(parseBoardFromSearchParams(q), ['2h', '7d', 'Jc']);
});

test('parseBoardFromSearchParams rejects invalid count', () => {
  const q = new URLSearchParams('board=Ah,Kd');
  assert.deepEqual(parseBoardFromSearchParams(q), []);
});

test('parseStudySpotFromSearchParams pot and tocall', () => {
  const q = new URLSearchParams('board=2h,7d,Jc&pot=12&tocall=3');
  const s = parseStudySpotFromSearchParams(q);
  assert.equal(s.boardCards.length, 3);
  assert.equal(s.studyPotBB, 12);
  assert.equal(s.studyToCallBB, 3);
});