import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ACCESS, FREE, PERIODS, ROLES, TAGS, brief, inWindow, isoDay, makeProfile, monthsBack, score
} from '../src/engine.js';
import { edition, entries, validate } from '../scripts/catalog.js';

// Fixed dates keep the behavioral tests independent of the current publication.
const issue = { coverageStart: '2024-01-01', asOf: '2024-03-31' };
const profile = (options = {}) => makeProfile({ months: 1, ...options }, issue);
const ids = rows => rows.map(row => row.id);
const isFree = row => ['free', 'unlocked'].includes(row.access);
const event = (id, changes = {}) => ({
  id, date: issue.asOf, roles: ['office'], tags: ['meetings'],
  product: id, access: 'limited', ...changes
});

test('日期必须是有效日历日期，拒绝隐式转换、越界日期和时间戳', () => {
  for (const value of ['2000-02-29', '2024-02-29', '2026-12-31']) {
    assert.equal(isoDay(value), true, value);
  }
  for (const value of [null, undefined, '', 20240229, {}, '1900-02-29', '2025-02-29',
    '2024-04-31', '2024-13-01', '2024-01-00', '2024-2-09', '2024-02-09T00:00Z']) {
    assert.equal(isoDay(value), false, String(value));
  }
});

test('回溯整月时跨年、平闰年和月末均截到有效日期', () => {
  for (const [end, months, start] of [
    ['2024-03-31', 0, '2024-03-31'], ['2024-03-31', 1, '2024-02-29'],
    ['2023-03-31', 1, '2023-02-28'], ['2024-02-29', 12, '2023-02-28'],
    ['2025-01-31', 3, '2024-10-31'], ['2026-12-31', 6, '2026-06-30'],
    ['2026-01-12', 120, '2016-01-12']
  ]) assert.equal(monthsBack(end, months), start);
  for (const months of [-1, 1.5, '1', NaN, 121]) assert.throws(() => monthsBack(issue.asOf, months));
  assert.throws(() => monthsBack('2026-02-29', 3));
});

test('连续四年每个有效日期回溯后均落在指定月份，并尽量保留原日期', () => {
  const day = 86_400_000;
  for (let t = Date.UTC(2023, 0, 1); t < Date.UTC(2027, 0, 1); t += day) {
    const end = new Date(t).toISOString().slice(0, 10);
    const [year, month, date] = end.split('-').map(Number);
    for (const n of [1, 3, 6, 12]) {
      const result = monthsBack(end, n);
      const [y, m, d] = result.split('-').map(Number);
      assert.equal(isoDay(result), true);
      assert.equal(12 * (year - y) + month - m, n);
      assert.ok(d <= date);
      if (d < date) assert.equal(new Date(Date.parse(result) + day).getUTCDate(), 1);
    }
  }
});

test('缺省或未知职业、任务和时段使用安全默认值，原型属性不是合法选项', () => {
  const expected = {
    role: 'office', task: '', since: '', months: 3, start: '2023-12-31', end: issue.asOf, partial: true
  };
  for (const opts of [undefined, null, {}, { role: 'unknown', task: 'bogus', months: '2' },
    { role: '__proto__', task: 'constructor', months: 'toString' }]) {
    assert.deepEqual(makeProfile(opts, issue), expected);
  }
  assert.equal(makeProfile({ months: '1' }, issue).start, '2024-02-29');
});

test('自选日期优先于预设时段，覆盖边界当天完整，过早提示覆盖不全', () => {
  assert.equal(profile({ since: issue.asOf }).start, issue.asOf);
  assert.equal(profile({ since: issue.coverageStart }).partial, false);
  const early = profile({ since: '2023-12-31' });
  assert.equal(early.start, '2023-12-31');
  assert.equal(early.partial, true);
  for (const since of ['2024-02-30', '2024-04-01', 'invalid']) assert.throws(() => profile({ since }));
});

test('时间窗口包含首尾两天，同日按 ID 稳定排序，输入顺序不变', () => {
  const rows = Object.freeze([
    event('older', { date: '2024-02-28' }), event('start', { date: '2024-02-29' }),
    event('newer', { date: '2024-04-01' }), event('beta'), event('alpha')
  ]);
  assert.deepEqual(ids(inWindow(rows, profile())), ['alpha', 'beta', 'start']);
  assert.deepEqual(ids(inWindow(rows, profile({ since: issue.asOf }))), ['alpha', 'beta']);
});

test('同等条件下优先主任务、较新和有免费入口的条目，品牌与 ID 不影响得分', () => {
  const p = profile({ task: 'docs' });
  const rank = changes => score(event('item', { tags: ['docs'], ...changes }), p);
  assert.ok(rank({}) > rank({ tags: ['meetings', 'docs'] }));
  assert.ok(rank({}) > rank({ date: '2024-03-01' }));
  assert.ok(rank({ access: 'free' }) > rank({ access: 'paid' }));
  assert.equal(rank({}), rank({ product: 'Another', id: 'another' }));
});

test('前三优先覆盖不同产品，同产品补位不丢失其余候选', () => {
  const rows = [event('aa'), event('ab', { product: 'aa' }), event('ac'), event('ad')];
  const full = brief(rows, profile());
  assert.deepEqual(ids(full.picks), ['aa', 'ac', 'ad']);
  assert.deepEqual(ids(full.all), ['aa', 'ac', 'ad', 'ab']);
  const fewer = brief(rows.slice(0, 3), profile());
  assert.deepEqual(ids(fewer.picks), ['aa', 'ac', 'ab']);
  assert.deepEqual(ids(brief(rows.slice(0, 2), profile()).picks), ['aa', 'ab']);
});

test('有免费入口与从付费到免费分别统计，未知和付费均不能冒充免费', () => {
  const rows = ['free', 'unlocked', 'limited', 'paid'].map(access => event(access, { access }));
  const result = brief(rows, profile(), true);
  assert.equal(result.matched.length, 4);
  assert.deepEqual(ids(result.unlocked), ['unlocked']);
  assert.deepEqual(ids(result.freebies), ['free', 'unlocked']);
  assert.deepEqual(ids(result.all).sort(), ['free', 'unlocked']);
  assert.deepEqual(brief(rows.slice(2), profile(), true).picks, []);
});

test('任务可以命中次标签，跳过建议避开所选任务、本人职业和职业常用主标签', () => {
  const rows = [
    event('match', { tags: ['meetings', 'code'] }),
    event('other-task'), event('wanted', { roles: ['dev'], tags: ['code'] }),
    event('secondary', { roles: ['dev'], tags: ['images', 'code'] }),
    event('shared', { roles: ['dev'], tags: ['docs'] }),
    event('skip', { roles: ['life'], tags: ['shopping'] })
  ];
  const result = brief(rows, profile({ task: 'code' }));
  assert.deepEqual(ids(result.picks), ['match']);
  assert.deepEqual(ids(result.skip), ['skip']);
});

test('即使未选任务，前三项的主任务也不会被建议跳过', () => {
  const rows = [
    event('offer', { tags: ['code'] }),
    event('same-topic', { roles: ['dev'], tags: ['code'] }),
    event('different', { roles: ['creator'], tags: ['video'] })
  ];
  const result = brief(rows, profile());
  assert.deepEqual(ids(result.picks), ['offer']);
  assert.deepEqual(ids(result.skip), ['different']);
});

test('无数据或无匹配职业时不改用其他职业的条目填充', () => {
  for (const values of Object.values(brief([], profile()))) assert.deepEqual(values, []);
  const result = brief([event('other', { roles: ['dev'], tags: ['code'], access: 'free' })], profile());
  for (const key of ['picks', 'all', 'matched', 'freebies', 'unlocked']) assert.deepEqual(result[key], []);
});

test('公开条目满足元数据约定，角色、任务与费用分类都有数据', () => {
  assert.deepEqual(validate(entries, edition), []);
  assert.deepEqual(FREE, new Set(['free', 'unlocked']));
  for (const [key, definitions] of [['roles', ROLES], ['tags', TAGS], ['access', ACCESS]]) {
    assert.deepEqual(new Set(entries.flatMap(e => e[key])), new Set(Object.keys(definitions)), key);
  }
  for (const [, ...tasks] of Object.values(ROLES)) {
    for (const task of tasks) assert.ok(Object.hasOwn(TAGS, task), task);
  }
  for (const row of entries) {
    for (const value of [row.id, row.access, ...row.roles, ...row.tags]) {
      assert.equal(typeof value, 'string', String(row.id));
    }
    assert.ok(row.roles.length <= 4 && row.tags.length <= 3, row.id);
    if (row.access === 'unlocked') {
      assert.ok(row.previousSource && row.previousSource !== row.source, row.id);
    }
  }
});

test('拒绝空目录、无效编辑日期和重复条目', () => {
  const row = entries[0];
  assert.ok(validate([]).includes('empty catalog'));
  assert.ok(validate([null]).includes('invalid row'));
  for (const invalid of [{}, { ...issue, asOf: '2024-02-30' }, { ...issue, asOf: '2023-12-01' }]) {
    assert.ok(validate([row], invalid).includes('edition'));
  }
  const errors = validate([row, { ...row }]);
  for (const name of ['id', 'duplicate title']) assert.ok(errors.includes(row.id + ' / ' + name));
});

test('拒绝无效字段、不安全链接、练习缺项以及缺乏历史证据的转免声明', () => {
  const row = { ...entries[0], id: 'valid-entry', date: issue.asOf, access: 'limited' };
  const check = (changes, field) => {
    const input = { ...row, ...changes };
    assert.ok(validate([input], issue).includes(input.id + ' / ' + field), JSON.stringify(changes));
  };
  for (const field of ['product', 'title', 'summary', 'before', 'after', 'limit', 'publisher', 'sample']) {
    for (const value of [undefined, ' ', '<script>']) check({ [field]: value }, field);
  }
  for (const id of ['Bad_ID', '', 'a'.repeat(72), ['valid-entry']]) check({ id }, 'id');
  for (const date of ['2023-12-31', '2024-04-01', '2024-02-30']) check({ date }, 'date');
  for (const field of ['roles', 'tags']) {
    const token = row[field][0];
    for (const value of [null, [], [token, token], ['__proto__'], token, [[token]]]) check({ [field]: value }, field);
  }
  check({ access: 'unknown' }, 'access');
  check({ access: ['free'] }, 'access');
  for (const source of [null, 'http://example.org', 'javascript:void(0)', 'https://user:pass@example.org',
    '//example.org', 'https://localhost/']) check({ source }, 'source');
  for (const previousSource of [undefined, row.source]) check({ access: 'unlocked', previousSource }, 'previousSource');
  check({ previousSource: 'http://example.org' }, 'previousSource format');
  check({ currentSource: 'http://example.org' }, 'currentSource format');
  for (const steps of [null, [], ['a', 'b'], ['a', '', 'c']]) check({ try: steps }, 'try');
});

test('遍历所有职业、时段、任务和免费选项，验证覆盖、顺序、去重及跳过约束', () => {
  const before = structuredClone(entries);
  const reversed = [...entries].reverse();
  for (const role of Object.keys(ROLES)) {
    for (const months of Object.keys(PERIODS)) {
      for (const task of ['', ...Object.keys(TAGS)]) {
        const p = makeProfile({ role, months, task }, edition);
        const visible = entries.filter(e => e.date >= p.start && e.date <= p.end);
        const matches = visible.filter(e => e.roles.includes(role) && (!task || e.tags.includes(task)));
        for (const freeOnly of [false, true]) {
          const label = JSON.stringify({ role, months, task, freeOnly });
          const eligible = matches.filter(e => !freeOnly || isFree(e));
          const report = brief(entries, p, freeOnly);
          assert.deepEqual(ids(report.events), ids(visible), label);
          assert.deepEqual(ids(report.matched), ids(matches), label);
          assert.deepEqual(ids(report.all).sort(), ids(eligible).sort(), label);
          assert.deepEqual(ids(report.picks), ids(report.all.slice(0, 3)), label);
          assert.deepEqual(ids(report.all), ids(brief(reversed, p, freeOnly).all), label);
          assert.deepEqual(ids(report.freebies), ids(matches.filter(isFree)), label);
          assert.deepEqual(ids(report.unlocked), ids(matches.filter(e => e.access === 'unlocked')), label);
          const products = rows => new Set(rows.map(e => e.product)).size;
          assert.equal(products(report.picks), Math.min(3, products(eligible)), label);
          for (const e of report.skip) {
            assert.ok(visible.includes(e) && !e.roles.includes(role), label);
            assert.ok(!ROLES[role].includes(e.tags[0]) && !e.tags.includes(task), label + ' ' + e.id);
            assert.ok(!report.picks.some(pick => pick.tags[0] === e.tags[0]), label + ' ' + e.id);
          }
        }
      }
    }
  }
  assert.deepEqual(entries, before);
});
