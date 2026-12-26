// No connection strings, network clients, shared storage or real rubric data.
import { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const suite = process.argv[2];
assert(['compact','legacy_migration','upgrade20','awards'].includes(suite));
const read = path => readFileSync(path, 'utf8');
const migration = name => read('backend/supabase/migrations/' + name + '.sql');
const db = new PGlite();
let stage = 'mock-auth';
async function apply(name) {
  stage = name;
  await db.exec(migration(name));
}

// Only use the ID allowlist of the current batch, never the fallback routes.
async function fixtures(name, count) {
  stage = name;
  const sql = migration(name);
  const block = name === 'batch1' ? sql : sql.split('where (r->>0)::uuid in (')[1]?.split(');')[0];
  assert(block);
  const ids = [...block.matchAll(/'([a-f0-9-]{36})'/g)].map(m => m[1]);
  assert.equal(new Set(ids).size, count);
  assert.equal(ids.length, count);
  const rows = ids.map((id, i) => [id, Array.from({length:5}, (_,j)=>(i+j)%3),
    [1,2,3,4], [1,2,3,4].map(n => 'fixture-' + i + '-' + n)]);
  if (name === 'batch1') {
    await apply(name);
    await db.query('insert into pypath_private.batch1 select (r->>0)::uuid,r->1,r->2,r->3 from jsonb_array_elements($1::jsonb) r', [JSON.stringify(rows)]);
  } else {
    await db.query('select set_config($1,$2,false)', ['pypath.' + name + '_seed', JSON.stringify(rows)]);
    if (suite !== 'upgrade20' || name !== 'upgrade20') await apply(name);
  }
}

try {
  await db.exec(read('.github/ci/mock-auth.sql'));
  for (const name of ['schema','quizzes','hub','awards','google-profile','public-profile',
                      'resource-links','learning-events']) await apply(name);
  if (suite !== 'awards') await apply('compact');
  // hub.sql assigns random IDs to added lessons. Align only these empty local
  // fixture rows with the snapshot before the assessment foreign keys exist.
  stage = 'fixture-ids';
  const lessons = JSON.parse(read('frontend/content/course.json')).filter(l => l.kind === 'lesson')
    .map(({id,parent_id,title}) => ({id,parent_id,title}));
  assert.equal(lessons.length, 74);
  await db.query(`update public.lessons l set id=c.id
    from jsonb_to_recordset($1::jsonb) as c(id uuid, parent_id uuid, title text)
    where l.kind='lesson' and l.title=c.title and l.parent_id=c.parent_id and l.id<>c.id`,
    [JSON.stringify(lessons)]);
  const actual = await db.query("select id from public.lessons where kind='lesson'");
  assert.deepEqual(actual.rows.map(l=>l.id).sort(), lessons.map(l=>l.id).sort());
  if (suite === 'upgrade20' || suite === 'awards') {
    await apply('assessed-awards');
    for (const [name, count] of Object.entries({batch1:14,batch2:14,batch3:14,batch4:12,upgrade20:20}))
      await fixtures(name, count);
  }
  if (suite === 'awards') {
    stage = 'prior-records';
    await db.exec("set pypath.synthetic_drill = 'disposable'");
    await db.exec(read('backend/tests/prior_records.sql'));
    for (const name of ['compact','certificate-verification']) {
      await apply(name);
      stage = 'preserve-' + name;
      const diff = await db.query(`
        (select * from prior_records except all select * from current_records)
        union all
        (select * from current_records except all select * from prior_records)
        limit 1`);
      assert.equal(diff.rows.length, 0);
      assert.equal((await db.query('select 1 from public.learning_events_archive limit 1')).rows.length, 0);
      console.log(name, 'preserved synthetic records');
    }
    stage = 'certificate-privacy';
    await db.exec(read('backend/tests/test_certificate_privacy.sql'));
  }
  stage = suite;
  // Expand only the two relative includes used by the existing rollback tests.
  const test = read('backend/tests/test_' + suite + '.sql')
    .replace(/^\\set ON_ERROR_STOP on\r?$/gm, '')
    .replace(/^\\ir \.\.\/supabase\/migrations\/(assessed-awards|upgrade20)\.sql\r?$/gm,
      (_, name) => migration(name));
  assert(!/^\\/m.test(test) && /rollback;\s*$/i.test(test));
  await db.exec(test);
  console.log(suite, 'passed with synthetic data');
} catch (error) {
  const code = /^[0-9A-Z]{5}$/.test(error.code) ? error.code : 'LOCAL';
  console.error('CI_SQL', stage, code);
  process.exitCode = 1;
} finally {
  await db.close();
}
