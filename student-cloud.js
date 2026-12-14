// Each device appends a private change under a unique key. Two devices can save
// different notes or tasks at the same time without replacing the whole plan.
const records = ['done', 'answers', 'links'];
const lists = ['notes', 'logs', 'attempts'];
const chunkLength = 24000;

function fields(plan) {
  const result = new Map([['created', plan.created]]);
  plan.goals.forEach((value, i) => result.set('goal/' + i, value));
  for (const name of records) {
    for (const [id, value] of Object.entries(plan[name])) result.set(name + '/' + id, value);
  }
  for (const name of lists) {
    const items = name === 'notes' ? [...plan.notes].reverse() : plan[name];
    for (const item of items) result.set(name + '/' + item.id, item);
  }
  for (const [day, tasks] of Object.entries(plan.plans)) {
    result.set('day/' + day, true);
    tasks.forEach((task, position) => result.set('task/' + day + '/' + task.id, {position, task}));
  }
  return result;
}

function makePlan(values, empty) {
  const plan = empty();
  const tasks = new Map();
  for (const [path, value] of values) {
    const [name, id] = path.split('/');
    if (name === 'created') plan.created = value;
    if (name === 'goal') plan.goals[Number(id)] = value;
    if (records.includes(name)) Object.defineProperty(plan[name], id, {value, enumerable:true, configurable:true, writable:true});
    if (lists.includes(name)) plan[name].push(value);
    if (name === 'day') plan.plans[id] = [];
    if (name === 'task') {
      if (!tasks.has(id)) tasks.set(id, []);
      tasks.get(id).push(value);
    }
  }
  plan.notes.reverse();
  for (const [day, entries] of tasks) {
    if (Object.hasOwn(plan.plans, day)) {
      plan.plans[day] = entries.sort((a,b) => a.position - b.position || a.task.id.localeCompare(b.task.id)).map(entry => entry.task);
    }
  }
  return plan;
}

export function studentStore(puter, user, empty, isValid) {
  const prefix = 'pythonmaster.v1.' + user.uuid + '.';
  const changes = prefix + 'change.';
  const session = puter.authToken;
  let baseline = new Map();
  let clock = 0;
  const known = new Map();

  function checkSession() {
    if (!session || puter.authToken !== session || !puter.auth.isSignedIn()) {
      throw Error('Your sign-in changed. Export any unsaved work and reopen the student dashboard.');
    }
  }
  async function read() {
    checkSession();
    const keys = (await puter.kv.list(changes + '*')).sort();
    const unseen = keys.filter(key => !known.has(key));
    for (let i = 0; i < unseen.length; i += 40) {
      checkSession();
      const batch = unseen.slice(i, i + 40);
      const entries = await Promise.all(batch.map(async key => {
        const entry = await puter.kv.get(key);
        if (!entry || typeof entry !== 'object') throw Error('Could not read a saved change. Try again.');
        if (Array.isArray(entry.edits)) return [key, entry.edits];
        if (!Number.isInteger(entry.parts) || entry.parts < 1 || entry.parts > 500) throw Error('Invalid saved change.');
        const id = key.slice(changes.length);
        const parts = await Promise.all(Array.from({length:entry.parts}, (_, n) => puter.kv.get(prefix + 'part.' + id + '.' + n)));
        if (!parts.every(part => typeof part === 'string')) throw Error('A saved change is incomplete. Try again.');
        return [key, JSON.parse(parts.join(''))];
      }));
      for (const [key, edits] of entries) known.set(key, edits);
    }
    checkSession();
    const values = new Map();
    for (const key of keys) {
      for (const [path, value] of known.get(key)) {
        if (value === null) values.delete(path);
        else values.set(path, value);
      }
    }
    const data = makePlan(values, empty);
    if (!isValid(data)) throw Error('Could not open this saved plan.');
    const last = keys.at(-1);
    const version = last ? Number(last.slice(changes.length).split('-')[0]) : 0;
    // The UI edits nested task and note objects in place.
    return {data:structuredClone(data), values, version};
  }
  function accept(snapshot) {
    baseline = snapshot.values;
    clock = Math.max(clock, snapshot.version);
  }
  async function write(plan) {
    checkSession();
    // Freeze the values at the time of the edit, including mutable task arrays.
    const next = fields(JSON.parse(JSON.stringify(plan)));
    const edits = [];
    for (const [key, value] of next) {
      if (JSON.stringify(baseline.get(key)) !== JSON.stringify(value)) edits.push([key, value]);
    }
    for (const key of baseline.keys()) if (!next.has(key)) edits.push([key, null]);
    if (!edits.length) return;
    const stamp = Math.max(Date.now(), clock + 1);
    const id = String(stamp).padStart(16, '0') + '-' + crypto.randomUUID();
    const key = changes + id;
    const options = {disableSharing:true};
    const raw = JSON.stringify(edits);
    let entry = {edits};
    if (new Blob([raw]).size > 180000) {
      const parts = Math.ceil(raw.length / chunkLength);
      if (parts > 500) throw Error('This update is too large. Export a backup and shorten the imported notes.');
      for (let n = 0; n < parts; n++) {
        checkSession();
        await puter.kv.set(prefix + 'part.' + id + '.' + n, raw.slice(n * chunkLength, (n + 1) * chunkLength), options);
      }
      entry = {parts};
    }
    checkSession();
    await puter.kv.set(key, entry, options);
    checkSession();
    known.set(key, edits);
    baseline = next;
    clock = stamp;
  }
  return {read, accept, write, checkSession};
}
