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
  test('reorders mixed members and preserves Javadoc and annotations', () => {
    const fixturePath = path.join(__dirname, 'fixtures', 'UnorganizedPerson.java');
    const full = fs.readFileSync(fixturePath, 'utf8');
    const classBody = extractClassBody(full);
    const result = reorganizeClassBody(classBody);

    // Fields should come first (alphabetized: age, name)
    assert.ok(result.indexOf('private int age') < result.indexOf('private String name'));
    assert.ok(result.indexOf('private String name') < result.indexOf('public UnorganizedPerson()'));

    // Default constructor before parameterized
    assert.ok(result.indexOf('public UnorganizedPerson()') < result.indexOf('public UnorganizedPerson(String name)'));

    // Public methods before private
    assert.ok(result.indexOf('public void doSomething') < result.indexOf('private void validate'));

    // Javadoc preserved with getAge
    assert.ok(result.includes('/**\n     * Gets the age.\n     */\n    public int getAge()'));

    // Annotations and their Javadoc preserved with getStuff
    assert.ok(result.includes('@GET'));
    assert.ok(result.includes('@Produces(MediaType.APPLICATION_JSON)'));
    assert.ok(result.includes('@Path("/get-stuff")'));
    assert.ok(result.includes('Fetches stuff with annotations.'));
    // Annotations appear immediately before the method
    const annotIndex = result.indexOf('@GET');
    const methodIndex = result.indexOf('public String getStuff()');
    assert.ok(annotIndex !== -1 && methodIndex !== -1 && annotIndex < methodIndex);
  });

  test('handles static members first within groups', () => {
    const input = `
public void instanceMethod() {}
public static void staticMethod() {}
private int field;
private static int staticField;
`;
    const result = reorganizeClassBody(input);
    assert.ok(result.indexOf('private static int staticField') < result.indexOf('private int field'));
    assert.ok(result.indexOf('public static void staticMethod') < result.indexOf('public void instanceMethod'));
  });
});
