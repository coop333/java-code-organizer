import * as vscode from 'vscode';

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

function isSimpleLeadingLine(line: string): boolean {
  const t = line.trim();
  return !t ||
    t.startsWith('//') ||
    t.startsWith('/*') ||
    t.startsWith('*') ||
    t.startsWith('*/');
}

function startsAnnotation(line: string): boolean {
  return line.trim().startsWith('@');
}

function getAccess(text: string): Access {
  if (/\bprivate\b/.test(text)) return 'private';
  if (/\bprotected\b/.test(text)) return 'protected';
  if (/\bpublic\b/.test(text)) return 'public';
  return 'package';
}

function parseMembers(body: string): Member[] {
  const members: Member[] = [];
  const lines = body.split(/\r?\n/);
  let i = 0;

  while (i < lines.length) {
    const leading: string[] = [];

    while (i < lines.length) {
      const line = lines[i];
      const trimmed = line.trim();

      if (isSimpleLeadingLine(line)) {
        leading.push(line);
        i++;
        continue;
      }

      if (startsAnnotation(line)) {
        let paren = 0;
        let brace = 0;
        let bracket = 0;
        let started = false;

        while (i < lines.length) {
          const l = lines[i];
          leading.push(l);
          for (const ch of l) {
            if (ch === '(') { paren++; started = true; }
            else if (ch === ')') paren--;
            else if (ch === '{') { brace++; started = true; }
            else if (ch === '}') brace--;
            else if (ch === '[') { bracket++; started = true; }
            else if (ch === ']') bracket--;
          }
          i++;
          if (!started && !l.trim().endsWith('(') && !l.trim().endsWith('{') && !l.trim().endsWith('[')) {
            break;
          }
          if (started && paren <= 0 && brace <= 0 && bracket <= 0) {
            break;
          }
        }
        continue;
      }

      break;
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
      i++;
    }
  }

  return members;
}

function isLeadingForClassify(line: string): boolean {
  const t = line.trim();
  return !t || t.startsWith('//') || t.startsWith('/*') || t.startsWith('*') || t.startsWith('*/') || t.startsWith('@');
}

function extractName(codeLines: string[], isField: boolean): string {
  // Prefer the first non-annotation, non-comment line
  for (const line of codeLines) {
    const t = line.trim();
    if (!t || isLeadingForClassify(line)) continue;

    if (isField) {
      // Field: last identifier before = or ;
      const m = t.match(/\b([A-Za-z_]\w*)\s*[=;]/);
      if (m) return m[1];
    } else {
      // Method / constructor: identifier immediately before (
      const m = t.match(/\b([A-Za-z_]\w*)\s*\(/);
      if (m) return m[1];
    }
  }
  return 'unknown';
}

function classifyMember(text: string): Member | null {
  const lines = text.split(/\r?\n/);
  const codeLines = lines.filter(l => !isLeadingForClassify(l));
  const codeText = codeLines.join('\n').trim();
  if (!codeText) return null;

  const access = getAccess(codeText);
  const isStatic = /\bstatic\b/.test(codeText);
  const firstLine = codeLines[0]?.trim() || '';
  const lastLine = codeLines[codeLines.length - 1]?.trim() || '';

  const isNestedType = /\b(class|enum|interface|record)\b/.test(firstLine) && !firstLine.includes('(');
  const isConstructor = /^[A-Z]\w*\s*\(/.test(firstLine) && !/\b(void|int|String|boolean|long|double|float|char|byte|short|Object)\b/.test(firstLine.split('(')[0]);

  // Field: ends with ; and does not look like a method declaration (no parameter list followed by { or method-style ;)
  const looksLikeMethodDecl = /\w+\s*\([^)]*\)\s*(\{|;)/.test(codeText);
  const isField = lastLine.endsWith(';') && !looksLikeMethodDecl && !isNestedType && !isConstructor;

  const isMethod = looksLikeMethodDecl && !isConstructor && !isNestedType && !isField;
  const isProperty = /\b(get|set)\s*\(/.test(codeText) || /\{[^}]*\b(get|set)\b/.test(codeText);
  const isExplicit = /^\w+\.\w+\s*\(/.test(firstLine);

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
  } else if (isField) {
    kind = 'field';
    name = extractName(codeLines, true);
  } else if (isProperty) {
    kind = 'property';
    name = extractName(codeLines, false);
  } else if (isMethod) {
    kind = 'method';
    name = extractName(codeLines, false);
  } else {
    // Fallback: if it ends with ; treat as field
    if (lastLine.endsWith(';')) {
      kind = 'field';
      name = extractName(codeLines, true);
    }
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
    // Static first within the same kind
    if (a.isStatic !== b.isStatic) return a.isStatic ? -1 : 1;
    // Then by access
    const ai = accessOrder.indexOf(a.access);
    const bi = accessOrder.indexOf(b.access);
    if (ai !== bi) return ai - bi;
    // Then alphabetically by name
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
    ...fields,          // fields (incl. private static / final constants) at the top
    ...constructors,
    ...properties,
    ...methods,         // alphabetized within access/static groups
    ...explicit,
    ...other
  ];
}

/** Pure function for testing: reorganizes a class body string. */
export function reorganizeClassBody(classBody: string): string {
  const members = parseMembers(classBody);
  const ordered = orderMembers(members);
  return ordered.map(m => m.text).join('\n\n') + '\n';
}

export async function reorganizeMembers(editor: vscode.TextEditor): Promise<void> {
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

  const newBody = reorganizeClassBody(classBody);

  const newText = before + '\n' + newBody + after;

  const fullRange = new vscode.Range(doc.positionAt(0), doc.positionAt(text.length));
  await editor.edit(edit => {
    edit.replace(fullRange, newText);
  });
}
