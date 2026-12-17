import * as assert from 'assert';
import * as fs from 'fs';
import * as path from 'path';
import { reorganizeClassBody } from '../reorganizer';

suite('Reorganizer', () => {
  test('reorders mixed members and preserves Javadoc', () => {
    const fixturePath = path.join(__dirname, 'fixtures', 'unorganized-person.txt');
    const input = fs.readFileSync(fixturePath, 'utf8');
    const result = reorganizeClassBody(input);

    // Fields should come first (alphabetized: age, name)
    assert.ok(result.indexOf('private int age') < result.indexOf('private String name'));
    assert.ok(result.indexOf('private String name') < result.indexOf('public Person()'));

    // Default constructor before parameterized
    assert.ok(result.indexOf('public Person()') < result.indexOf('public Person(String name)'));

    // Public methods before private
    assert.ok(result.indexOf('public void doSomething') < result.indexOf('private void validate'));

    // Javadoc preserved with getAge
    assert.ok(result.includes('/**\n * Gets the age.\n */\npublic int getAge()'));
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
