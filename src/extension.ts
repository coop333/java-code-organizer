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

type Access = 'public' | 'protected' | 'private' | 'package';
type Kind = 'nestedType' | 'field' | 'constructor' | 'property' | 'method' | 'explicitInterface' | 'other';

interface Member {
  kind: Kind;
  access: Access;
  isStatic: boolean;
  name: string;
  text: string;
  isDefaultConstructor: boolean;
}

function isCommentOrBlank(line: string): boolean {
  const t = line.trim();
  return !t || t.startsWith('//') || t.startsWith('/*') || t.startsWith('*') || t.startsWith('*/');
}

function parseMembers(body: string): Member[] {
  const members: Member[] = [];
  const lines = body.split(/\r?\n/);
  let i = 0;

  while (i < lines.length) {
    // Collect leading comments / blank lines that belong to the next member
    const leading: string[] = [];
    while (i < lines.length && isCommentOrBlank(lines[i])) {
      leading.push(lines[i]);
      i++;
    }
    if (i >= lines.length) break;

    const line = lines[i].trim();

    if (/^(public|private|protected|static|final|abstract|class|enum|interface|record)\s+/.test(line) ||
        /^[A-Z]/.test(line) ||
        line.includes('(') ||
        line.includes('class ') || line.includes('enum ') || line.includes('interface ')) {

      let memberLines: string[] = [...leading];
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
      // Not a member — discard the leading comments for now (or could treat as other)
      i++;
    }
  }

  return members;
}

function getAccess(text: string): Access {
  if (/\bprivate\b/.test(text)) return 'private';
  if (/\bprotected\b/.test(text)) return 'protected';
  if (/\bpublic\b/.test(text)) return 'public';
  return 'package';
}

function classifyMember(text: string): Member | null {
  // Strip leading comments for classification, but keep full text for output
  const lines = text.split(/\r?\n/);
  const codeLines = lines.filter(l => !isCommentOrBlank(l));
  const codeText = codeLines.join('\n').trim();
  if (!codeText) return null;

  const access = getAccess(codeText);
  const isStatic = /\bstatic\b/.test(codeText);
  const firstLine = codeLines[0]?.trim() || '';

  const isNestedType = /\b(class|enum|interface|record)\b/.test(firstLine) && !firstLine.includes('(');
  const isConstructor = /^[A-Z]\w*\s*\(/.test(firstLine) && !/\b(void|int|String|boolean|long|double|float|char|byte|short|Object)\b/.test(firstLine.split('(')[0]);
  const isProperty = /\b(get|set)\s*\(/.test(codeText) || /\{[^}]*\b(get|set)\b/.test(codeText);
  const isMethod = /\w+\s*\([^)]*\)\s*(\{|;)/.test(codeText) && !isConstructor && !isNestedType;
  const isField = /;\s*$/.test(codeLines[codeLines.length - 1]?.trim() || '') && !isMethod && !isConstructor && !isNestedType;
  const isExplicit = /^\w+\.\w+\s*\(/.test(firstLine) || /\b\w+\.\w+\s*\(/.test(firstLine);

  let kind: Kind = 'other';
  let name = 'unknown';
  let isDefaultConstructor = false;

  if (isNestedType) {
    kind = 'nestedType';
    const m = firstLine.match(/\b(class|enum|interface|record)\s+(\w+)/);
    name = m ? m[2] : 'type';
  } else if (isConstructor) {
    kind = 'constructor';
    name = 'ctor';
    isDefaultConstructor = /\(\s*\)/.test(codeText);
  } else if (isExplicit) {
    kind = 'explicitInterface';
    const m = firstLine.match(/(\w+\.\w+)/);
    name = m ? m[1] : 'explicit';
  } else if (isProperty) {
    kind = 'property';
    const m = firstLine.match(/\b(\w+)\s*\(/);
    name = m ? m[1] : 'prop';
  } else if (isMethod) {
    kind = 'method';
    const m = firstLine.match(/\b(\w+)\s*\(/);
    name = m ? m[1] : 'method';
  } else if (isField) {
    kind = 'field';
    const m = firstLine.match(/\b(\w+)\s*[=;]/);
    name = m ? m[1] : 'field';
  }

  return {
    kind,
    access,
    isStatic,
    name,
    text: text.trimEnd(),
    isDefaultConstructor
  };
}

function orderMembers(members: Member[]): Member[] {
  const accessOrder: Access[] = ['public', 'protected', 'package', 'private'];

  const sortFn = (a: Member, b: Member) => {
    if (a.isStatic !== b.isStatic) return a.isStatic ? -1 : 1;
    const ai = accessOrder.indexOf(a.access);
    const bi = accessOrder.indexOf(b.access);
    if (ai !== bi) return ai - bi;
    return a.name.localeCompare(b.name);
  };

  const nested = members.filter(m => m.kind === 'nestedType').sort(sortFn);
  const fields = members.filter(m => m.kind === 'field').sort(sortFn);
  const constructors = members.filter(m => m.kind === 'constructor').sort((a, b) => {
    if (a.isDefaultConstructor && !b.isDefaultConstructor) return -1;
    if (!a.isDefaultConstructor && b.isDefaultConstructor) return 1;
    return a.text.localeCompare(b.text);
  });
  const properties = members.filter(m => m.kind === 'property').sort(sortFn);
  const methods = members.filter(m => m.kind === 'method').sort(sortFn);
  const explicit = members.filter(m => m.kind === 'explicitInterface').sort(sortFn);
  const other = members.filter(m => m.kind === 'other');

  return [
    ...nested,
    ...fields,
    ...constructors,
    ...properties,
    ...methods,
    ...explicit,
    ...other
  ];
}

export function deactivate() {}
