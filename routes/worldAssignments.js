import { SQL_CURRICULUM } from '../src/data/sqlCurriculum.js';
import { PYTHON_CURRICULUM } from '../src/data/pythonCurriculum.js';
import { JAVA_CURRICULUM } from '../src/data/javaCurriculum.js';
import { FRONTEND_CURRICULUM } from '../src/data/frontendCurriculum.js';
import { CPP_CURRICULUM } from '../src/data/cppCurriculum.js';
import { BACKEND_CURRICULUM } from '../src/data/backendCurriculum.js';
import { buildWorldPlan, difficulties } from '../src/services/worldPractice.js';
import User from '../models/User.js';

const curricula = {
  sql: SQL_CURRICULUM, python: PYTHON_CURRICULUM, java: JAVA_CURRICULUM,
  frontend: FRONTEND_CURRICULUM, cpp: CPP_CURRICULUM, backend: BACKEND_CURRICULUM
};

export async function getOrAssignWorldPlan(req, res) {
  const { world } = req.params;
  if (!Object.hasOwn(curricula, world)) return res.status(404).json({ message: 'World not found.' });
  const desired = req.body?.difficulty;
  if (desired !== undefined && !difficulties.includes(desired)) {
    return res.status(400).json({ message: 'Choose a valid difficulty.' });
  }
  try {
    const account = req.authUser;
    const database = User.db.db;
    const assignments = database.collection('codesaga_world_assignments');
    const difficulty = desired || account.worldDifficulties?.[world];
    if (!difficulties.includes(difficulty)) return res.json({ plan: null });
    const assignmentId = account._id.toString() + '/' + world + '/' + difficulty;
    let record = await assignments.findOne({ _id: assignmentId });
    if (!record) {
      const counter = await database.collection('codesaga_counters').findOneAndUpdate(
        { _id: 'world-assignment-v1' },
        { $inc: { number: 1 } },
        { upsert: true, returnDocument: 'after' }
      );
      record = { _id: assignmentId, plan: buildWorldPlan(world, difficulty, counter.number, curricula[world]) };
      try {
        await assignments.insertOne(record);
      } catch (error) {
        if (error.code !== 11000) throw error;
        record = await assignments.findOne({ _id: assignmentId });
        if (!record) throw error;
      }
    }
    if (desired && desired !== account.worldDifficulties?.[world]) {
      await User.updateOne({ _id: account._id }, { $set: { ['worldDifficulties.' + world]: desired } });
    }
    return res.json({ plan: record.plan });
  } catch (error) {
    console.error('Unable to assign chapter MCQs:', error.name);
    return res.status(503).json({ message: 'Could not load your saved questions. Try again.' });
  }
}
