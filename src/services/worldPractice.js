export const difficulties = ['Beginner', 'Intermediate', 'Advanced'];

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
    (a,b) => ['// req.query.limit is "'+b+'". What value is sent?\nres.send(String(Math.min(Number(req.query.limit), '+a+')));', Math.min(a,b), 'The query string is converted to a number, then capped.'],
    (a,b) => ['// What total is sent?\napp.use((req, res, next) => { req.count = '+a+'; next(); });\napp.get("/cases", (req, res) => res.json({ total: req.count + '+b+' }));\n// GET /cases', a+b, 'Middleware sets count before passing the request to the matching route.']
  ]
};

function seededRandom(seed) {
  let state = 2166136261;
  for (const char of seed) state = Math.imul(state ^ char.charCodeAt(0), 16777619);
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4294967296;
  };
}

export function createPractice(world, difficulty, seed) {
  const render = renderers[world]?.[difficulties.indexOf(difficulty)];
  if (!render) return [];
  const random = seededRandom(seed + '/' + world + '/' + difficulty);
  return Array.from({ length: 3 }, (_, index) => {
    const a = 10 + index * 20 + Math.floor(random() * 20);
    const b = 2 + Math.floor(random() * 6);
    const [code, answer, explanation] = render(a,b);
    const options = [answer, answer + 1, answer + b + 1];
    for (let i = options.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [options[i],options[j]] = [options[j],options[i]];
    }
    return { code, options, answer, explanation };
  });
}

