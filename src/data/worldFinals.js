// Original practice questions based on publicly described interview skills.
// Each row contains the question, the correct answer, and two distractors.
export const interviews = {
  sql: [
    ['Which clause filters grouped totals?', 'HAVING', 'WHERE', 'ORDER BY'],
    ['How do you preserve every row from the left table?', 'LEFT JOIN', 'INNER JOIN', 'CROSS JOIN'],
    ['Which count excludes NULL in a column?', 'COUNT(column)', 'COUNT(*)', 'SUM(column)'],
    ['Which constraint prevents orphaned references?', 'FOREIGN KEY', 'DEFAULT', 'CHECK on an unrelated column'],
    ['What groups multiple writes into one all-or-nothing operation?', 'A transaction', 'A view', 'An index'],
    ['Which expression ranks rows without collapsing them?', 'ROW_NUMBER() OVER (...)', 'GROUP BY', 'DISTINCT'],
    ['Which tool shows how the database plans to execute a query?', 'EXPLAIN', 'TRUNCATE', 'COMMIT'],
    ['Which operator tests whether a value is missing?', 'IS NULL', '= NULL', 'LIKE NULL'],
    ['Which operator combines results and preserves duplicates?', 'UNION ALL', 'UNION', 'INTERSECT'],
    ['Which design reduces duplicated facts across related tables?', 'Normalization', 'Sorting', 'Pagination']
  ],
  python: [
    ['Which built-in type removes duplicate hashable items?', 'set', 'list', 'tuple'],
    ['Which expression iterates items with their indexes?', 'enumerate(items)', 'sorted(items)', 'reversed(items)'],
    ['What does a generator produce?', 'Values lazily as requested', 'All values before iteration', 'Only strings'],
    ['How should a function avoid sharing a mutable default list?', 'Use None and create a list inside', 'Use [] as its default', 'Make the list global'],
    ['What ensures a file is closed after a block?', 'A with statement', 'A list comprehension', 'An assert statement'],
    ['Which structure provides key-based lookup?', 'dict', 'tuple', 'range'],
    ['What does finally provide?', 'Cleanup even if an exception occurs', 'A block that runs only on success', 'A replacement for return'],
    ['Which standard module provides an efficient double-ended queue?', 'collections.deque', 'math', 'pathlib'],
    ['What does list.copy() create?', 'A shallow copy', 'A recursive deep copy', 'An alias of the list'],
    ['Which module parses a JSON string?', 'json', 'csv', 'datetime']
  ],
  java: [
    ['Which declaration defines a contract that classes implement?', 'interface', 'package', 'import'],
    ['Which collection stores key-value pairs?', 'HashMap', 'ArrayList', 'HashSet'],
    ['Which method normally compares String contents?', 'equals()', '==', 'hashCode() alone'],
    ['What does overriding change?', 'An inherited method implementation', 'The class package', 'The number of constructor arguments'],
    ['Which block keeps resources from staying open?', 'try-with-resources', 'switch', 'do-while'],
    ['Why use List<String>?', 'To check element types at compile time', 'To make the list immutable', 'To store only unique strings'],
    ['Which keyword prevents subclassing a class?', 'final', 'static', 'abstract'],
    ['What is the normal pair to override for hash collections?', 'equals and hashCode', 'toString and clone', 'wait and notify'],
    ['Which collection keeps only unique elements?', 'Set', 'List', 'ArrayList'],
    ['Which type represents a fixed set of named values?', 'enum', 'double', 'StringBuilder']
  ],
  frontend: [
    ['Which HTML element should invoke an in-page action?', 'button', 'div', 'span'],
    ['What connects a visible label to an input?', 'Matching for and id values', 'Matching colors', 'Matching class names only'],
    ['Which property defines columns in a CSS grid?', 'grid-template-columns', 'flex-direction', 'object-fit'],
    ['What is a media query used for?', 'Applying styles by viewport or device conditions', 'Downloading JSON', 'Storing form values'],
    ['Which check detects an HTTP error after fetch resolves?', 'response.ok', 'typeof response === "string"', 'navigator.onLine alone'],
    ['How can an event handler intercept a form’s default navigation?', 'event.preventDefault()', 'event.stopPropagation() alone', 'event.target.reset()'],
    ['What should be used as a stable list key when items reorder?', 'A unique item ID', 'The current array index', 'Math.random()'],
    ['Which layout is designed for one primary axis?', 'Flexbox', 'A media query', 'Absolute positioning'],
    ['Which rule makes a keyboard focus outline visible?', ':focus-visible', ':visited', '::placeholder'],
    ['Which storage survives a page refresh on the same origin?', 'localStorage', 'A function-local variable', 'A temporary DOM node']
  ],
  cpp: [
    ['What does RAII tie resource cleanup to?', 'Object lifetime', 'A global timer', 'The next loop iteration'],
    ['Which pointer type expresses exclusive ownership?', 'std::unique_ptr', 'std::shared_ptr', 'A raw reference'],
    ['Which container stores elements contiguously?', 'std::vector', 'std::list', 'std::map'],
    ['Which parameter can read a large object without copying it?', 'const T&', 'T by value', 'T* with ownership transfer'],
    ['Which keyword checks that a virtual function overrides a base method?', 'override', 'constexpr', 'mutable'],
    ['What is required to delete a derived object through a base pointer?', 'A virtual base destructor', 'A private constructor', 'A static method'],
    ['Which standard algorithm sorts a range?', 'std::sort', 'std::find', 'std::reverse'],
    ['Which operation can invalidate vector iterators when capacity grows?', 'push_back', 'size', 'empty'],
    ['What does std::move do by itself?', 'Casts to enable a move', 'Deep-copies the object', 'Deletes the object'],
    ['Which container provides key-value lookup with hashing?', 'std::unordered_map', 'std::stack', 'std::array']
  ],
  backend: [
    ['Which status signals successful resource creation?', '201', '204', '404'],
    ['Which method is intended to be safe and read-only?', 'GET', 'POST', 'DELETE'],
    ['Which status indicates a valid identity lacks permission?', '403', '201', '502'],
    ['Where should input constraints be enforced for an API?', 'On the server', 'Only in the browser', 'Only in the documentation'],
    ['What limits how many requests a caller can make?', 'Rate limiting', 'Pagination alone', 'Compression'],
    ['Which tool reduces repeated expensive reads?', 'A cache', 'A request body parser', 'A status page'],
    ['How can a retried create request be handled without duplicating work?', 'Use an idempotency key', 'Generate a different resource each retry', 'Disable response bodies'],
    ['Which approach helps handle work outside the request-response cycle?', 'A job queue', 'A larger cookie', 'A longer URL'],
    ['Which response should include a Retry-After hint when available?', '429 Too Many Requests', '200 OK', '404 Not Found'],
    ['Where should a service’s API secret be stored?', 'Server-side secret configuration', 'In browser source', 'In a public repository']
  ]
};

export const projects = {
  sql: { title: 'Evidence Registry', file: 'registry.sql', run: 'Run with SQLite using sqlite3 evidence.db < registry.sql.', tasks: ['Create related cases and evidence tables with a foreign key.', 'Add sample data for open and closed cases.', 'Build a report that lists open cases and their evidence totals.'], starter: 'PRAGMA foreign_keys = ON;\n-- Create your cases and evidence tables here.\n' },
  python: { title: 'Case Log Manager', file: 'case_log.py', run: 'Run with python case_log.py.', tasks: ['Add and list cases through a terminal menu.', 'Save and load cases using a JSON file.', 'Handle invalid menu choices and missing files.'], starter: 'import json\n\ndef main():\n    # Add your case menu here.\n    pass\n\nif __name__ == "__main__":\n    main()\n' },
  java: { title: 'Detective Assignment Desk', file: 'Main.java', run: 'Run javac Main.java, then java Main.', tasks: ['Model cases and detectives as classes.', 'Assign and close cases from a console menu.', 'Reject invalid IDs and list open assignments.'], starter: 'public class Main {\n    public static void main(String[] args) {\n        // Build the assignment desk here.\n    }\n}\n' },
  frontend: { title: 'Case Board', file: 'index.html', run: 'Open index.html in a browser.', tasks: ['Let users create and close case cards.', 'Filter active and completed cases.', 'Store changes locally and make the layout keyboard-friendly.'], starter: '<!doctype html>\n<html lang="en">\n<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Case Board</title></head>\n<body><h1>Case Board</h1><!-- Build your interface here. --></body>\n</html>\n' },
  cpp: { title: 'Evidence Inventory', file: 'main.cpp', run: 'Compile with g++ -std=c++17 main.cpp -o inventory, then run the executable.', tasks: ['Represent inventory items with IDs and quantities.', 'Use a standard container to add, find, and list items.', 'Handle duplicate IDs and invalid quantities.'], starter: '#include <iostream>\n#include <vector>\n\nint main() {\n    // Build your evidence inventory here.\n    return 0;\n}\n' },
  backend: { title: 'Case Tracker API', file: 'server.cjs', run: 'Run node server.cjs and test it on http://localhost:3000.', tasks: ['Create GET and POST routes for cases.', 'Validate new cases and return appropriate status codes.', 'Add a route to close a case and handle unknown IDs.'], starter: "const http = require('node:http');\n\nhttp.createServer((req, res) => {\n    // Add your case routes here.\n    res.writeHead(404);\n    res.end();\n}).listen(3000);\n" }
};

export function interviewOptions(row, index) {
  const choices = row.slice(1);
  const offset = (index * 2 + Math.floor(index / 3)) % choices.length;
  return [...choices.slice(offset), ...choices.slice(0, offset)];
}

export function interviewScore(world, answers) {
  return interviews[world].reduce((score, row, index) => score + Number(interviewOptions(row, index)[answers[index]] === row[1]), 0);
}
