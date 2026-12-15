export const difficulties = ['Beginner', 'Intermediate', 'Advanced'];
export const worldNames = {
  sql: 'Database Detective City', python: 'Python Valley', java: 'Java Kingdom',
  frontend: 'Web Creator City', cpp: 'C++ Cyber Arena', backend: 'Server Fortress'
};

const renderers = {
  sql: [
    (a,b) => ['SELECT '+a+' + '+b+' AS total;', a+b, 'SELECT can evaluate an expression without a table.'],
    (a,b) => ['SELECT COUNT(*) FROM (VALUES '+Array.from({length: b}, (_,i) => '('+(i+a)+')').join(', ')+') AS scores(value) WHERE value > '+a+';', b-1, 'WHERE removes the first row before COUNT runs.'],
    (a,b) => ['WITH scores(value) AS (VALUES ('+a+'), ('+a+'), ('+b+')) SELECT SUM(DISTINCT value) FROM scores;', a+b, 'DISTINCT removes the duplicate before the sum.']
  ],
  python: [
    (a,b) => ['print('+a+' * '+b+')', a*b, 'The multiplication runs before print displays the result.'],
    (a,b) => ['print(sum(range('+a+', '+(a+b)+')))', b*(2*a+b-1)/2, 'range includes its start and excludes its end.'],
    (a,b) => ['values = ['+a+', '+b+']\ncopy = values\ncopy.append('+a+')\nprint(sum(values))', a+b+a, 'Both names refer to the same list. Appending through copy changes values too.']
  ],
  java: [
    (a,b) => ['System.out.println('+a+' + '+b+');', a+b, 'Both operands are integers, so Java adds them.'],
    (a,b) => ['int x = '+a+';\nx += '+b+' * 2;\nSystem.out.println(x);', a+2*b, 'Multiply before adding to x.'],
    (a,b) => ['int x = '+a+';\nint y = '+b+';\nSystem.out.println(x++ + ++y);', a+b+1, 'Post-increment contributes the old x. Pre-increment contributes the updated y.']
  ],
  frontend: [
    (a,b) => ['console.log('+a+' + '+b+');', a+b, 'JavaScript adds the two numbers.'],
    (a,b) => ['console.log(['+a+', '+b+'].map(n => n * 2).at(1));', 2*b, 'map doubles both values. Index 1 selects the second result.'],
    (a,b) => ['const state = { count: '+a+' };\nconst next = { ...state, count: state.count + '+b+' };\nconsole.log(state.count + next.count);', 2*a+b, 'The spread creates a new object. state still holds its original count.']
  ],
  cpp: [
    (a,b) => ['std::cout << '+a+' * '+b+';', a*b, 'Multiply the two integers before sending the result to cout.'],
    (a,b) => ['int x = '+a+';\nint& ref = x;\nref += '+b+';\nstd::cout << x;', a+b, 'ref is another name for x, so assigning through it changes x.'],
    (a,b) => ['std::vector<int> v{'+a+', '+b+'};\nauto copy = v;\ncopy[0] += '+b+';\nstd::cout << v[0] + copy[0];', 2*a+b, 'The vector copy owns separate elements. Changing copy leaves v unchanged.']
  ],
  backend: [
    (a,b) => ['// Read the count in the JSON response.\nres.status(200).json({ count: '+a+', page: '+b+' });', a, 'The response body contains both properties. Read the value of count.'],
    (a,b) => ['// req.query.limit is "'+a+'". What value is sent?\nres.send(String(Math.min(Number(req.query.limit), '+b+')));', Math.min(a,b), 'The query string is converted to a number, then capped.'],
    (a,b) => ['// What total is sent?\napp.use((req, res, next) => { req.count = '+a+'; next(); });\napp.get("/cases", (req, res) => res.json({ total: req.count + '+b+' }));\n// GET /cases', a+b, 'Middleware sets count before passing the request to the matching route.']
  ]
};

const alternateExamples = {
  sql: [
    (a,b) => ['SELECT '+a+' - '+b+' AS remaining;', a-b, 'Subtract the second value from the first.'],
    (a,b) => ['WITH scores(value) AS (VALUES ('+a+'), ('+(a+b)+')) SELECT MAX(value) - MIN(value) FROM scores;', b, 'MAX finds the larger score and MIN finds the smaller one.'],
    (a,b) => ['WITH scores(value) AS (VALUES ('+a+'), ('+a+'), ('+(a+b)+')) SELECT value FROM scores GROUP BY value HAVING COUNT(*) > 1;', a, 'GROUP BY puts the equal scores together. HAVING keeps only the group with multiple rows.']
  ],
  python: [
    (a,b) => ['print('+a+' - '+b+')', a-b, 'Subtract the second value before printing.'],
    (a,b) => ['values = ['+a+', '+b+']\nprint(sum(n for n in values if n > '+b+'))', a, 'Only the larger value satisfies the filter.'],
    (a,b) => ['values = ['+a+', '+b+']\ncopy = values[:]\ncopy[0] += '+b+'\nprint(sum(values))', a+b, 'A list slice creates a separate list, so changing copy leaves values unchanged.']
  ],
  java: [
    (a,b) => ['System.out.println('+a+' - '+b+');', a-b, 'Java subtracts the second integer.'],
    (a,b) => ['int[] scores = {'+a+', '+b+'};\nSystem.out.println(scores[0] - scores[1]);', a-b, 'Array indices start at zero.'],
    (a,b) => ['int[] scores = {'+a+', '+b+'};\nint[] alias = scores;\nalias[1] += '+b+';\nSystem.out.println(scores[0] + scores[1]);', a+2*b, 'Both variables refer to the same array. Updating alias changes scores.']
  ],
  frontend: [
    (a,b) => ['console.log('+a+' - '+b+');', a-b, 'JavaScript subtracts the second number.'],
    (a,b) => ['console.log(['+a+', '+b+'].filter(n => n > '+b+').at(0));', a, 'Only the larger number passes the filter.'],
    (a,b) => ['const state = { nested: { count: '+a+' } };\nconst next = { ...state };\nnext.nested.count += '+b+';\nconsole.log(state.nested.count);', a+b, 'The spread copies the outer object. Both objects still share the same nested object.']
  ],
  cpp: [
    (a,b) => ['std::cout << '+a+' - '+b+';', a-b, 'Subtract the second integer before writing it.'],
    (a,b) => ['int x = '+a+';\nint copy = x;\ncopy -= '+b+';\nstd::cout << x;', a, 'copy is a separate integer, so assigning to it leaves x alone.'],
    (a,b) => ['std::vector<int> v{'+a+', '+b+'};\nauto& ref = v;\nref[0] -= '+b+';\nstd::cout << v[0] + v[1];', a, 'ref aliases v. Subtracting the second value from the first and adding it back gives the original first value.']
  ],
  backend: [
    (a,b) => ['// Read the remaining field.\nres.json({ remaining: '+a+' - '+b+' });', a-b, 'The subtraction runs before Express sends the JSON response.'],
    (a,b) => ['// req.params.id is "'+a+'". What value is sent?\nres.json(Number(req.params.id) + '+b+');', a+b, 'Number converts the URL parameter before addition.'],
    (a,b) => ['// GET /cases\napp.use((req, res, next) => { req.limit = '+a+'; next(); });\napp.get("/cases", (req, res) => res.json(Math.min(req.limit, '+(a-b)+')));', a-b, 'Middleware runs first. The route then caps the value at the smaller number.']
  ]
};

function chapterExample(world, chapter, level, a, b) {
  if (world === 'sql' && chapter >= 2 && chapter <= 4) {
    const rows = 'WITH evidence(age) AS (VALUES ('+a+'), ('+(a+b)+'), ('+(a+b+2)+'))\n';
    if (chapter === 4) {
      const offset = level === 0 ? 0 : 1;
      const direction = level < 2 ? 'DESC' : 'ASC';
      return [rows + 'SELECT age FROM evidence ORDER BY age '+direction+' LIMIT 1 OFFSET '+offset+';',
        offset ? a+b : a+b+2, 'ORDER BY sorts the ages. OFFSET skips rows before LIMIT takes one.'];
    }
    const condition = level === 0 ? 'age = '+(a+b)
      : level === 1 ? 'age > '+a+' AND age < '+(a+b+2)
      : 'NOT (age <= '+(a+b)+') OR age = '+(a+b);
    return [rows + 'SELECT COUNT(*) FROM evidence WHERE '+condition+';',
      level === 2 ? 2 : 1, 'Count only the supplied rows that satisfy the WHERE clause.'];
  }
  if (world === 'python' && chapter === 5) {
    const step = level === 0 ? 1 : 2;
    const last = a + b * step;
    const code = 'total = '+a+'\nfor n in range('+a+', '+last+', '+step+'):\n    ';
    return level < 2
      ? [code + 'total += n\nprint(total)', a + b*a + step*b*(b-1)/2, 'The stop value is excluded. Add each visited value to the starting total.']
      : [code + 'if n > '+a+':\n        total += n\nprint(total)', b*a + b*(b-1), 'The first iteration is excluded by the condition. Add the remaining values to the starting total.'];
  }
  if (world === 'frontend' && chapter >= 3 && chapter <= 6) {
    const sizing = level === 0 ? 'content-box' : 'border-box';
    const border = level === 2 ? b : 0;
    return ['/* What is the outer width in pixels? */\n.card {\n  box-sizing: '+sizing+';\n  width: '+a+'px;\n  padding: '+b+'px;\n  border: '+border+'px solid;\n}',
      level === 0 ? a+2*b : a, 'With content-box, padding and borders add to width. With border-box, they are included in it.'];
  }
  return null;
}

function hash(seed) {
  let state = 2166136261;
  for (const char of seed) state = Math.imul(state ^ char.charCodeAt(0), 16777619);
  return state >>> 0;
}

export function assignChapterMission(world, difficulty, account, mission, chapter, caseValue) {
  if (!account || !mission?.options?.length) return mission;
  const seed = hash(world + '/' + mission.id + '/' + account + '/' + difficulty);
  const bank = seed % 2 ? renderers : alternateExamples;
  const level = difficulties.indexOf(difficulty);
  const render = bank[world]?.[level];
  if (!render) return mission;
  const a = caseValue ?? 10 + seed % 100000;
  const b = 2 + Math.floor(seed / 100000) % 6;
  const [example, answer, explanation] = chapterExample(world, chapter, level, a, b) || render(a, b);
  const variants = [answer, answer + 1, answer + b + 1, answer - 1];
  const answerIndex = Math.floor(seed / 8) % variants.length;
  const options = variants.map((_, i) => String(variants[(i - answerIndex + variants.length) % variants.length]));
  return {
    ...mission,
    type: 'multiple_choice',
    title: difficulty + ' case question',
    story: world === 'backend' ? 'Read the route and predict the value sent in the response.' : 'Trace the code and predict its output.',
    conceptExplanation: undefined,
    example,
    options,
    answerIndex,
    hints: [explanation]
  };
}

export function buildWorldPlan(world, difficulty, number, chapters) {
  if (!Number.isInteger(number) || number < 1 || number > 1_000_000) {
    throw new Error('World assignment counter is out of range.');
  }
  const questions = {};
  let slot = 0;
  for (const chapter of chapters) {
    for (const mission of chapter.missions) {
      if (!mission.options?.length) continue;
      if (slot >= 256) throw new Error('World has too many MCQ missions for this assignment version.');
      const caseValue = 1_000_000 + number * 256 + slot++;
      const { type, title, story, example, options, answerIndex, hints } =
        assignChapterMission(world, difficulty, String(number), mission, chapter.id, caseValue);
      questions[mission.id] = { type, title, story, example, options, answerIndex, hints };
    }
  }
  return { difficulty, questions };
}

