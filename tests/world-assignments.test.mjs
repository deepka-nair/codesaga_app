import assert from 'node:assert/strict';
import { test } from 'node:test';
import User from '../models/User.js';
import { getOrAssignWorldPlan } from '../routes/worldAssignments.js';

test('world plans are unique across learners and restored after switching difficulty', async (t) => {
  const assignments = new Map();
  const profiles = new Map([['a',{}], ['b',{}]]);
  let counter = 0;
  const database = {
    collection(name) {
      if (name === 'codesaga_counters') return {
        async findOneAndUpdate() { return { number: ++counter }; }
      };
      assert.equal(name,'codesaga_world_assignments');
      return {
        async findOne({ _id }) { return assignments.get(_id) || null; },
        async insertOne(record) {
          if (assignments.has(record._id)) throw Object.assign(new Error('duplicate'), { code: 11000 });
          assignments.set(record._id, record);
        }
      };
    }
  };
  const savedDb = User.db.db;
  User.db.db = database;
  t.after(() => { User.db.db = savedDb; });
  t.mock.method(User,'updateOne',async ({_id},update) => {
    Object.assign(profiles.get(_id),{sql:update.$set['worldDifficulties.sql']});
  });
  async function load(id, difficulty) {
    const res = { code: 200, status(code) { this.code = code; return this; }, json(data) { this.data = data; return this; } };
    await getOrAssignWorldPlan({ params: { world:'sql' }, authUser:{ _id:id, worldDifficulties:{...profiles.get(id)} }, body:{ difficulty } },res);
    assert.equal(res.code,200);
    return res.data.plan;
  }

  assert.equal(await load('a'),null);
  const [first,duplicate,second] = await Promise.all([load('a','Advanced'),load('a','Advanced'),load('b','Advanced')]);
  assert.deepEqual(first,duplicate);
  assert.equal(assignments.size,2);
  assert.equal(first.difficulty,'Advanced');
  for (const [mission, question] of Object.entries(first.questions)) {
    assert.notEqual(question.example,second.questions[mission].example);
  }
  const beginner = await load('a','Beginner');
  assert.equal(beginner.difficulty,'Beginner');
  assert.deepEqual(await load('a'),beginner);
  assert.deepEqual(await load('a','Advanced'),first);
  assert.deepEqual(await load('a'),first);
  assert.deepEqual(await load('b'),second);
  assert.equal(assignments.size,3);
});
