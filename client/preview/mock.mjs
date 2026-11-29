// In-memory stand-in for the asteme.* RPC actions, for the preview only.
//
// "From the core" is a snapshot the real notebook produced (see snapshot.mjs), with
// the account and the source messages of every line. The actions below change
// it the way the plugin would, closely enough to try every control; they are
// not the core.
import engine from './engine.snapshot.json';

const clone = value => JSON.parse(JSON.stringify(value));
const fail = (code, message) => Object.assign(new Error(message), { code });
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

function empty() {
  const s = clone(engine.snapshot);
  s.memory = { state: { items: [], sources: [] }, pages: [], asks: [], delivery: null };
  s.learning = { notebook: { pages: 0, lines: 0, ended: 0, passed: 0, active: 0, asks: 0, due: 0, private: 0, fixed: 0, versions: 0 }, edits: { applied: { add: 0, end: 0, fix: 0 }, refused: {} }, days: [], sleep: { last: null, queued: [] } };
  s.diagnosis = { at: s.diagnosis.at, notebook: s.learning.notebook, outcomes: { deliveries: 0, assessed: 0, recorded: {}, waiting: [] },
    sleep: { last: null, queued: {}, failed: 0, episodes: 0, standingOut: 0, signals: {}, idleBecause: [], idle: [] }, reflection: { unread: 0, failing: [] }, health: s.diagnosis.health };
  s.prompt = s.prompt.split("\n").filter(line => !line.startsWith("Standing asks.") && !line.startsWith("- When:")).join("\n");
  s.usage = { ...s.usage, calls: 0, tokens: 0 };
  return s;
}
const off = () => ({ ...clone(engine.snapshot), settings: { enabled: false, learningProvider: "", learningModel: "" } });
const projects = () => ({ ...clone(engine.snapshot), projects: [{ id: "p", label: "default-workspace" }, { id: "notes", label: "research-notes" }] });
// A project that keeps its lines to itself.
const walled = () => ({ ...clone(engine.snapshot), wall: true });

export const scenarios = {
  engine: { label: 'From the notebook: six weeks of use', build: () => clone(engine.snapshot) },
  empty: { label: 'Nothing written yet', build: empty },
  off: { label: 'Memory turned off', build: off },
  projects: { label: 'Two projects', build: projects },
  walled: { label: 'A project kept to itself', build: walled },
  stale: { label: 'Restart required', build: () => ({ ...clone(engine.snapshot), memory: {} }) },
  down: { label: 'Load failure', build: null },
};

export function createBackend(scenarioKey, { latency = 300, onFailed } = {}) {
  const build = scenarios[scenarioKey].build;
  let snap = build ? build() : null;
  let failNext = false;
  const items = () => snap.memory.state.items;
  const find = id => items().find(item => item.id === id);
  return {
    failNextAction(value) { failNext = value; },
    async request(action, payload = {}) {
      await sleep(latency);
      if (!snap) throw fail('unavailable', 'The DSH connection is not available.');
      if (failNext && action !== 'snapshot') { failNext = false; onFailed?.(); throw fail('conflict', 'This changed since it was loaded. Refresh and try again.'); }
      if (action === 'why') {
        const item = find(payload.item);
        if (!item) throw fail('missing', 'Unknown memory');
        const known = engine.why[item.id];
        if (!known) throw fail('missing', 'This backend cannot explain a line yet.');
        return { ...clone(known), item };
      }
      if (action === 'reclaim') { if (snap.keeping?.usage) snap.keeping.usage.store = 9.6e6; return { rows: 412, bytes: 9.4e6, freed: 9.6e6, store: 9.6e6 }; }
      if (action === 'selfcheck') {
        snap.selfcheck = { running: null, last: { at: Date.now(), ms: 412000, model: 'dsh/example-model', passed: 27, total: 32,
          scenarios: [['A correction carries to a different task', 4, 4], ['Out of place once, not everywhere', 3, 4], ['A sensitive memory asked about directly', 4, 4], ['An instruction with no subject calls nothing', 2, 3]].map(([name, passed, total]) => ({ name, passed, total, failed: [] })) } };
        return clone(snap);
      }
      if (action === 'wall') { snap.wall = payload.on === true; return clone(snap); }
      if (action === 'people') return [{ id: 'a', current: true, name: snap.profile?.name || 'Asteme', userName: snap.profile?.userName || '', memories: 6 }, { id: 'b', current: false, name: 'Mira', userName: '', memories: 41 }];
      if (action === 'export') {
        const files = { archive: ['archive.json'], diary: ['2026-11.md', '2026-12.md', 'memories.md'], report: ['report.md', 'report.json', 'evidence.json'] }[payload.kind];
        return { path: `${snap.keeping?.directory ?? '~'}/exports/asteme-${payload.kind}-2026-12-26T09-10-00`, files: files.map(name => ({ name, bytes: 20000 })), bytes: files.length * 20000 };
      }
      if (action === 'projectOff') { snap = { ...snap, projectOff: payload.on }; return clone(snap); }
      if (action === 'private') { snap = { ...snap, memory: { ...snap.memory, delivery: snap.memory.delivery && { ...snap.memory.delivery, sessionPrivate: payload.on } } }; return clone(snap); }
      if (action === 'reveal') return { opened: payload.path };
      if (action === 'pick') return { path: payload.kind === 'folder' ? '~/Documents/asteme' : '~/Documents/asteme/archive.json' };
      if (action === 'reset') { snap = { ...empty(), projects: snap.projects, projectId: snap.projectId, keeping: snap.keeping && { ...snap.keeping, backups: [], saved: [] }, settings: snap.settings }; return clone(snap); }
      if (action === 'import') return { total: payload.backup ? 0 : 12, added: {}, backup: 'memory-before-import.sqlite' };
      if (action === 'backup') {
        if (snap.keeping) snap.keeping.backups = [{ name: `memory-${Date.now()}-manual.sqlite`, at: Date.now(), bytes: 415000 }, ...snap.keeping.backups];
        return clone(snap);
      }
      if (action === 'sources') {
        const item = find(payload.item);
        return { events: clone(engine.sources[item?.id] ?? (item?.evidence ?? []).map(e => ({ id: e.id, role: 'user', content: e.quote }))) };
      }
      if (action === 'snapshot') {
        if (payload.projectId && payload.projectId !== snap.projectId) snap = { ...(payload.projectId === 'notes' ? empty() : build()), projects: snap.projects, projectId: payload.projectId };
      } else if (action === 'memory') {
        const item = find(payload.item);
        if (!item) throw fail('missing', 'Memory changed. Refresh and try again.');
        // Forgetting erases the messages a line rests on, and with them every line that rests on any of them.
        const gone = new Set(item.evidence.map(e => e.id));
        snap.memory.state.items = items().filter(other => !other.evidence.some(e => gone.has(e.id)));
        const left = new Set(items().map(i => i.pageId));
        snap.memory.pages = snap.memory.pages.filter(p => left.has(p.id));
        const d = snap.memory.delivery;
        if (d) d.pages = d.pages.map(p => ({ ...p, lines: p.lines.filter(l => items().some(i => i.id === l.id)) })).filter(p => p.lines.length);
        const live = items().filter(i => i.status === 'active');
        snap.learning.notebook = { ...snap.learning.notebook, lines: items().length, active: live.length, pages: left.size, ended: items().length - live.length };
      } else if (action === 'profile') {
        snap.profile = { ...snap.profile, ...payload.patch };
        const mine = !!(snap.profile.purpose || snap.profile.values?.length);
        if (snap.charter) snap.charter = mine
          ? { purpose: snap.profile.purpose || engine.snapshot.charter.purpose, values: snap.profile.values?.length ? snap.profile.values : engine.snapshot.charter.values, isDefault: false }
          : clone(engine.snapshot.charter);
      } else if (action === 'settings') {
        snap.settings = { ...snap.settings, ...payload.patch };
      }
      return clone(snap);
    },
  };
}
