const topics = [
  ['Loops', 'Trace one iteration by hand. Check the starting value, the condition, and which line changes that value.', [
    'why does my loop never stop', 'infinite while loop condition', 'how do i repeat a task', 'for loop iteration range', 'counter does not increment', 'loop skips the last item'
  ]],
  ['Variables and types', 'Write down the value and type of each variable before the failing line. Check whether you need a number, text, or a Boolean.', [
    'how do i declare a variable', 'why is this integer a string', 'convert text to a number', 'type mismatch boolean', 'cannot add these numbers', 'variable assignment is wrong'
  ]],
  ['Conditions', 'Try inputs on both sides of the condition, including the exact boundary. Note which branch runs for each input.', [
    'my if else takes the wrong branch', 'how do i compare values', 'boolean condition always true', 'what happens at the boundary', 'if statement comparison operator', 'else never runs'
  ]],
  ['Functions', 'Trace the arguments into the function. Check whether it returns a value and whether the caller actually uses that value.', [
    'function returns nothing', 'how to pass arguments to a function', 'method return value is missing', 'parameters and function calls', 'why does my function return undefined', 'calling a function with arguments'
  ]],
  ['Lists and arrays', 'Try a collection with one or two items. Check the first and last valid indices before reading or changing an item.', [
    'array index out of bounds', 'how to append to a list', 'list index starts at zero', 'get item from array', 'vector indexing and length', 'list has missing elements'
  ]],
  ['Output and syntax', 'Read the first error or output difference. Check the indicated line and the line just above it for punctuation, indentation, or spelling.', [
    'syntax error unexpected token', 'missing bracket parenthesis', 'python indentation error', 'printed output looks wrong', 'why does my output differ', 'semicolon compile error'
  ]],
  ['SQL queries', 'Start by selecting a few rows. Add the filter, join, or grouping one step at a time and inspect the rows at each step.', [
    'select records from a table', 'sql where filter missing rows', 'join two tables', 'group by count results', 'query returns duplicates', 'sql order by sorting'
  ]],
  ['Web pages', 'Check whether the HTML element exists and whether your CSS selector or JavaScript event handler matches it.', [
    'css styles do not apply', 'html element does not show', 'dom selector cannot find button', 'click event handler not working', 'flexbox layout alignment', 'javascript button click listener'
  ]],
  ['Backend requests', 'Check the HTTP method, URL, and request body against the route. Then inspect the status code and response body.', [
    'api endpoint gives 404', 'http request body is missing', 'express route not found', 'get versus post request', 'server response status code', 'json response from endpoint'
  ]],
  ['Classes and objects', 'Separate the class definition from the object you create. Trace which values the constructor sets and which object receives the method call.', [
    'how do i create a class', 'why does my constructor fail', 'object instance field is empty', 'class inheritance and overriding', 'call a method on an object', 'this instance property'
  ]]
];

const stopWords = new Set('a an and are can do does for from how i in is it my of on the these this to what when why with you'.split(' '));
const tokenize = text => (text.toLowerCase().match(/[a-z]+/g) || []).filter(word => !stopWords.has(word));

const vocabulary = new Set();
const models = topics.map(([topic, hint, examples]) => {
  const counts = new Map();
  let total = 0;
  for (const word of examples.flatMap(tokenize)) {
    vocabulary.add(word);
    counts.set(word, (counts.get(word) || 0) + 1);
    total++;
  }
  return { topic, hint, counts, total };
});

export function findTutorHint(question, missionHint) {
  const words = [...new Set(tokenize(question))].filter(word => vocabulary.has(word));
  const ranked = models.map(({ topic, hint, counts, total }) => ({
    topic, hint,
    score: words.reduce((score, word) => score + Math.log(((counts.get(word) || 0) + 1) / (total + vocabulary.size)), 0)
  })).sort((a, b) => b.score - a.score);

  // Equal class priors and Laplace smoothing. Fall back on overlapping intents.
  if (words.length && ranked[0].score - ranked[1].score > 0.48) {
    const { topic, hint } = ranked[0];
    return { topic, hint };
  }
  return { topic: 'Mission hint', hint: missionHint || 'Try naming the concept or pasting the error message so I can find a more specific hint.' };
}
