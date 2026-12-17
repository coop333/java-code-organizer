import * as assert from 'assert';
import * as fs from 'fs';
import * as path from 'path';
import { reorganizeClassBody, reorganizeAllClasses } from '../reorganizer';

function extractClassBody(fullJava: string): string {
  const match = fullJava.match(/class\s+\w+\s*(?:extends\s+\w+)?\s*(?:implements\s+[^{]+)?\s*\{/);
  if (!match || match.index === undefined) {
    throw new Error('No class found in fixture');
  }
  const start = match.index + match[0].length;
  let braceCount = 1;
  let end = start;
  for (let i = start; i < fullJava.length && braceCount > 0; i++) {
    if (fullJava[i] === '{') braceCount++;
    else if (fullJava[i] === '}') braceCount--;
    end = i;
  }
  return fullJava.substring(start, end);
}

suite('Reorganizer', () => {
  test('reorders every top-level class and reports per-class change counts', () => {
    const fixturePath = path.join(__dirname, 'fixtures', 'UnorganizedPerson.java');
    const full = fs.readFileSync(fixturePath, 'utf8');
    const results = reorganizeAllClasses(full);

    assert.strictEqual(results.length, 3);

    const byName = Object.fromEntries(results.map(r => [r.className, r]));

    // Adjust these numbers after the first run if the parser reports different counts.
    assert.strictEqual(byName['UnorganizedPerson'].changeCount, 18);
    assert.ok(byName['PersonHelper'].changeCount > 0);
    assert.ok(byName['PersonValidator'].changeCount > 0);

    const total = results.reduce((sum, r) => sum + r.changeCount, 0);
    assert.ok(total > 18);
  });

  test('reports no changes for already organized class', () => {
    const fixturePath = path.join(__dirname, 'fixtures', 'AlreadyOrganized.java');
    const full = fs.readFileSync(fixturePath, 'utf8');
    const classBody = extractClassBody(full);
    const result = reorganizeClassBody(classBody, 'AlreadyOrganized');

    assert.strictEqual(result.changed, false);
    assert.strictEqual(result.changeCount, 0);
  });

  test('handles static members first within groups', () => {
    const input = `
public void instanceMethod() {}
public static void staticMethod() {}
private int field;
private static int staticField;
`;
    const result = reorganizeClassBody(input);
    assert.ok(result.changed);
    assert.ok(result.changeCount >= 2);
    assert.ok(result.text.indexOf('private static int staticField') < result.text.indexOf('private int field'));
    assert.ok(result.text.indexOf('public static void staticMethod') < result.text.indexOf('public void instanceMethod'));
  });
});
