import * as vscode from 'vscode';

export function activate(context: vscode.ExtensionContext) {
  const cleanupCmd = vscode.commands.registerCommand('javaCodeOrganizer.cleanup', async () => {
    const editor = vscode.window.activeTextEditor;
    if (!editor || editor.document.languageId !== 'java') {
      vscode.window.showWarningMessage('Open a Java file first.');
      return;
    }

    await organizeImports(editor);
    await reorganizeMembers(editor);
    await reformatDocument(editor);
    vscode.window.showInformationMessage('Java file cleaned up and organized.');
  });

  const reformatCmd = vscode.commands.registerCommand('javaCodeOrganizer.reformat', async () => {
    const editor = vscode.window.activeTextEditor;
    if (!editor || editor.document.languageId !== 'java') {
      vscode.window.showWarningMessage('Open a Java file first.');
      return;
    }
    await reformatDocument(editor);
    vscode.window.showInformationMessage('Java file reformatted.');
  });

  const organizeImportsCmd = vscode.commands.registerCommand('javaCodeOrganizer.organizeImports', async () => {
    const editor = vscode.window.activeTextEditor;
    if (!editor || editor.document.languageId !== 'java') {
      vscode.window.showWarningMessage('Open a Java file first.');
      return;
    }
    await organizeImports(editor);
    vscode.window.showInformationMessage('Imports organized.');
  });

  const reorganizeCmd = vscode.commands.registerCommand('javaCodeOrganizer.reorganize', async () => {
    const editor = vscode.window.activeTextEditor;
    if (!editor || editor.document.languageId !== 'java') {
      vscode.window.showWarningMessage('Open a Java file first.');
      return;
    }
    await reorganizeMembers(editor);
    vscode.window.showInformationMessage('Members reorganized.');
  });

  context.subscriptions.push(cleanupCmd, reformatCmd, organizeImportsCmd, reorganizeCmd);
}

async function reformatDocument(editor: vscode.TextEditor) {
  await vscode.commands.executeCommand('editor.action.formatDocument');
}

async function organizeImports(editor: vscode.TextEditor) {
  try {
    await vscode.commands.executeCommand('java.organizeImports', editor.document.uri);
  } catch {
    vscode.window.showInformationMessage('Install Language Support for Java for full import organization.');
  }
}

async function reorganizeMembers(editor: vscode.TextEditor) {
  const doc = editor.document;
  const text = doc.getText();

  // Basic class body extraction (handles simple single-class files)
  const classMatch = text.match(/class\s+\w+\s*(?:extends\s+\w+)?\s*(?:implements\s+[^{]+)?\s*\{/);
  if (!classMatch || classMatch.index === undefined) {
    vscode.window.showWarningMessage('Could not find a class to reorganize.');
    return;
  }

  const classStart = classMatch.index + classMatch[0].length;
  let braceCount = 1;
  let classEnd = classStart;

  for (let i = classStart; i < text.length && braceCount > 0; i++) {
    if (text[i] === '{') braceCount++;
    else if (text[i] === '}') braceCount--;
    classEnd = i;
  }

  const before = text.substring(0, classStart);
  const classBody = text.substring(classStart, classEnd);
  const after = text.substring(classEnd);

  const members = parseMembers(classBody);
  const ordered = orderMembers(members);
  const newBody = ordered.map(m => m.text).join('\n\n') + '\n';

  const newText = before + '\n' + newBody + after;

  const fullRange = new vscode.Range(doc.positionAt(0), doc.positionAt(text.length));
  await editor.edit(edit => {
    edit.replace(fullRange, newText);
  });
}

interface Member {
  kind: 'privateField' | 'constructor' | 'publicProperty' | 'publicMethod' | 'privateMethod' | 'other';
  name: string;
  text: string;
  isDefaultConstructor: boolean;
}

function parseMembers(body: string): Member[] {
  const members: Member[] = [];
  const lines = body.split(/\r?\n/);
  let i = 0;

  while (i < lines.length) {
    const line = lines[i].trim();
    if (!line || line.startsWith('//') || line.startsWith('/*') || line.startsWith('*')) {
      i++;
      continue;
    }

    // Detect start of a member (field, method, constructor)
    if (/^(public|private|protected|static|final|abstract|synchronized|native|transient|volatile)\s+/.test(line) ||
        /^[A-Z]/.test(line) || // constructor
        line.includes('(')) {

      let memberLines: string[] = [];
      let braceCount = 0;
      let started = false;

      while (i < lines.length) {
        const l = lines[i];
        memberLines.push(l);
        braceCount += (l.match(/\{/g) || []).length;
        braceCount -= (l.match(/\}/g) || []).length;
        if (l.includes('{')) started = true;
        i++;
        if (started && braceCount <= 0 && l.includes('}')) break;
        if (!started && l.trim().endsWith(';')) break;
      }

      const memberText = memberLines.join('\n');
      const member = classifyMember(memberText);
      if (member) members.push(member);
    } else {
      i++;
    }
  }

  return members;
}

function classifyMember(text: string): Member | null {
  const trimmed = text.trim();
  const isPrivate = /\bprivate\b/.test(trimmed);
  const isPublic = /\bpublic\b/.test(trimmed) || (!/\b(private|protected)\b/.test(trimmed) && !trimmed.startsWith('class '));
  const hasGetSet = /\b(get|set)\s*\(/.test(trimmed) || /\{[^}]*get\s*\(/s.test(trimmed) || /\{[^}]*set\s*\(/s.test(trimmed);
  const isConstructor = /^[A-Z]\w*\s*\(/.test(trimmed.split('\n')[0].trim()) && !/\b(void|int|String|boolean|long|double|float|char|byte|short)\b/.test(trimmed.split('(')[0]);
  const isMethod = /\w+\s*\([^)]*\)\s*\{/.test(trimmed) && !isConstructor;
  const isField = /;\s*$/.test(trimmed.split('\n').pop()?.trim() || '') && !isMethod && !isConstructor;

  let kind: Member['kind'] = 'other';
  let name = 'unknown';
  let isDefaultConstructor = false;

  if (isField && isPrivate) {
    kind = 'privateField';
    const match = trimmed.match(/\b(\w+)\s*[=;]/);
    name = match ? match[1] : 'field';
  } else if (isConstructor) {
    kind = 'constructor';
    name = 'constructor';
    isDefaultConstructor = /\(\s*\)/.test(trimmed);
  } else if (hasGetSet && isPublic) {
    kind = 'publicProperty';
    const match = trimmed.match(/\b(\w+)\s*\(/);
    name = match ? match[1] : 'prop';
  } else if (isMethod && isPublic) {
    kind = 'publicMethod';
    const match = trimmed.match(/\b(\w+)\s*\(/);
    name = match ? match[1] : 'method';
  } else if (isMethod && isPrivate) {
    kind = 'privateMethod';
    const match = trimmed.match(/\b(\w+)\s*\(/);
    name = match ? match[1] : 'method';
  } else if (isField) {
    kind = 'privateField'; // treat package-private as private for now
    const match = trimmed.match(/\b(\w+)\s*[=;]/);
    name = match ? match[1] : 'field';
  }

  return { kind, name, text: text.trimEnd(), isDefaultConstructor };
}

function orderMembers(members: Member[]): Member[] {
  const groups: Record<Member['kind'], Member[]> = {
    privateField: [],
    constructor: [],
    publicProperty: [],
    publicMethod: [],
    privateMethod: [],
    other: []
  };

  for (const m of members) {
    groups[m.kind].push(m);
  }

  // Alphabetize within groups (except constructors handled specially)
  const sortByName = (a: Member, b: Member) => a.name.localeCompare(b.name);
  groups.privateField.sort(sortByName);
  groups.publicProperty.sort(sortByName);
  groups.publicMethod.sort(sortByName);
  groups.privateMethod.sort(sortByName);

  // Constructors: default first, then others alphabetically by signature if possible
  groups.constructor.sort((a, b) => {
    if (a.isDefaultConstructor && !b.isDefaultConstructor) return -1;
    if (!a.isDefaultConstructor && b.isDefaultConstructor) return 1;
    return a.text.localeCompare(b.text);
  });

  return [
    ...groups.privateField,
    ...groups.constructor,
    ...groups.publicProperty,
    ...groups.publicMethod,
    ...groups.privateMethod,
    ...groups.other
  ];
}

export function deactivate() {}
