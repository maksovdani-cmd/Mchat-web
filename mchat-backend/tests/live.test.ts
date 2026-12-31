import assert from 'node:assert/strict';
import test from 'node:test';
import { HttpError } from '../src/utils/errors';
import { cleanChatText, cleanNick, cleanTitle, liveTokenPayload, secondsBetween, totalsOf } from '../src/services/liveRules';

const code = (fn: () => unknown) => { try { fn(); } catch (e) { return (e as HttpError).message; } return 'no-error'; };

test('ник MLive: 3–20 символов, буквы любых языков, не только цифры, без зарезервированных', () => {
  assert.equal(cleanNick('  Данияр_01 '), 'Данияр_01');
  assert.equal(cleanNick('stream.master'), 'stream.master');
  assert.equal(code(() => cleanNick('ab')), 'live_bad_nick');
  assert.equal(code(() => cleanNick('12345')), 'live_bad_nick');
  assert.equal(code(() => cleanNick('bad nick')), 'live_bad_nick');
  assert.equal(code(() => cleanNick('a'.repeat(21))), 'live_bad_nick');
  assert.equal(code(() => cleanNick('Mchat')), 'live_nick_reserved');
  assert.equal(code(() => cleanNick('Админ')), 'live_nick_reserved');
  assert.equal(cleanNick('mlive', true), 'mlive'); // админ может
});

test('чат: невидимые символы вырезаются, 200 символов максимум, пустое нельзя', () => {
  assert.equal(cleanChatText('  привет\u200b   мир \n '), 'привет мир');
  assert.equal(cleanChatText('x'.repeat(500)).length, 200);
  assert.equal(code(() => cleanChatText(' \u200b ')), 'live_empty_message');
});

test('название эфира: 1–60 символов', () => {
  assert.equal(cleanTitle(' Играем  в шахматы '), 'Играем в шахматы');
  assert.equal(cleanTitle('t'.repeat(90)).length, 60);
  assert.equal(code(() => cleanTitle('   ')), 'live_title_required');
});

test('токен ZEGO: зритель не может публиковать, стример — только свой поток', () => {
  const v = liveTokenPayload('live_1', false, 'live_1_host');
  assert.deepEqual(v.privilege, { 1: 1, 2: 0 });
  const h = liveTokenPayload('live_1', true, 'live_1_host');
  assert.deepEqual(h.privilege, { 1: 1, 2: 1 });
  assert.deepEqual(h.stream_id_list, ['live_1_host']);
  assert.equal(v.room_id, 'live_1');
});

test('аналитика: суммы, максимум пика, длительность', () => {
  const d = (s: string) => new Date(s);
  const rows = [
    { id: 'a', title: 'A', startedAt: d('2026-12-01T10:00:00Z'), endedAt: d('2026-12-01T11:00:00Z'), durationSec: 3600, peakViewers: 12, uniqueViewers: 30, likes: 100, messages: 40, newFollowers: 5, status: 'ENDED' },
    { id: 'b', title: 'B', startedAt: d('2026-12-02T10:00:00Z'), endedAt: d('2026-12-02T10:30:00Z'), durationSec: 1800, peakViewers: 20, uniqueViewers: 25, likes: 50, messages: 10, newFollowers: 2, status: 'ENDED' },
  ];
  assert.deepEqual(totalsOf(rows), { streams: 2, seconds: 5400, likes: 150, uniqueViewers: 55, peakViewers: 20, newFollowers: 7, messages: 50 });
  assert.equal(secondsBetween(d('2026-12-01T10:00:00Z'), d('2026-12-01T10:01:30Z')), 90);
  assert.equal(secondsBetween(d('2026-12-01T10:01:30Z'), d('2026-12-01T10:00:00Z')), 0);
});
