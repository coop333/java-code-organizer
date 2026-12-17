import * as assert from 'assert';
import * as fs from 'fs';
import * as path from 'path';
import { reorganizeClassBody } from '../reorganizer';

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
  test('reorders complex mixed members and reports exact change count', () => {
    const fixturePath = path.join(__dirname, 'fixtures', 'UnorganizedPerson.java');
    const full = fs.readFileSync(fixturePath, 'utf8');
    const classBody = extractClassBody(full);
    const result = reorganizeClassBody(classBody, 'UnorganizedPerson');

    assert.ok(result.changed);
    // Adjust this number after the first green run if the parser moves a different count.
    assert.strictEqual(result.changeCount, 18);

    const text = result.text;

    // Fields before constructors
    assert.ok(text.indexOf('private int age') < text.indexOf('public UnorganizedPerson()'));
    assert.ok(text.indexOf('private String name') < text.indexOf('public UnorganizedPerson()'));

    // Default constructor first
    assert.ok(text.indexOf('public UnorganizedPerson()') < text.indexOf('public UnorganizedPerson(String name)'));

    // Public methods before private
    assert.ok(text.indexOf('public void doSomething') < text.indexOf('private void validate'));

    // Static method before instance methods of same access
    assert.ok(text.indexOf('public static void resetCounter') < text.indexOf('public void doSomething'));

    // Annotations preserved on getStuff
    assert.ok(text.includes('@GET'));
    assert.ok(text.includes('Fetches stuff with annotations.'));
    const annot = text.indexOf('@GET');
    const method = text.indexOf('public Response getStuff');
    assert.ok(annot !== -1 && method !== -1 && annot < method);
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
