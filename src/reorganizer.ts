import * as vscode from 'vscode';

type Access = 'public' | 'protected' | 'private' | 'package';
type Kind = 'nestedType' | 'field' | 'constructor' | 'property' | 'method' | 'explicitInterface' | 'other';

interface Member {
  kind: Kind;
  access: Access;
  isStatic: boolean;
  name: string;
  propertyName?: string;
  text: string;
  isDefaultConstructor: boolean;
  originalIndex: number;
}

export interface ReorganizeResult {
  text: string;
  changed: boolean;
  changeCount: number;
}

export interface ClassReorganizeResult {
  className: string;
  changed: boolean;
  changeCount: number;
}

interface ClassSpan {
  name: string;
  bodyStart: number;
  bodyEnd: number;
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

function findTopLevelClasses(text: string): ClassSpan[] {
  const spans: ClassSpan[] = [];
  const classRegex = /(?:^|\n)\s*(?:public|private|protected|static|final|abstract|\s)*class\s+(\w+)/g;
  let match: RegExpExecArray | null;

  while ((match = classRegex.exec(text)) !== null) {
    const name = match[1];
    let bracePos = text.indexOf('{', match.index + match[0].length - 1);
    if (bracePos === -1) continue;

    let braceCount = 1;
    let end = bracePos + 1;
    for (let i = end; i < text.length && braceCount > 0; i++) {
      if (text[i] === '{') braceCount++;
      else if (text[i] === '}') braceCount--;
      end = i;
    }

    spans.push({
      name,
      bodyStart: bracePos + 1,
      bodyEnd: end
    });
  }

  return spans;
}

function parseMembers(body: string, className?: string): Member[] {
  const members: Member[] = [];
  const lines = body.split(/\r?\n/);
  let i = 0;
  let memberIndex = 0;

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
      const member = classifyMember(memberText, className);
      if (member) {
        member.originalIndex = memberIndex++;
        members.push(member);
      }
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
  const declarationLines = codeLines.filter(l => {
    const t = l.trim();
    return t && !isLeadingForClassify(l) &&
      /^(public|private|protected|static|final|abstract|synchronized|native|strictfp|\w+)/.test(t);
  });

  const linesToSearch = declarationLines.length > 0 ? declarationLines : codeLines;

  for (const line of linesToSearch) {
    const t = line.trim();
    if (!t || isLeadingForClassify(line)) continue;

    if (isField) {
      const m = t.match(/\b([A-Za-z_]\w*)\s*[=;]/);
      if (m) return m[1];
    } else {
      const m = t.match(/(?<!@)\b([A-Za-z_]\w*)\s*\(/);
      if (m) return m[1];
    }
  }
  return 'unknown';
}

function isConstructorLine(firstLine: string, className?: string): boolean {
  if (!className) {
    return /^(?:public|private|protected|\s)*[A-Z]\w*\s*\(/.test(firstLine);
  }
  const stripped = firstLine
    .replace(/^(?:public|private|protected|static|final|abstract|synchronized|native|strictfp)\s+/g, '')
    .trim();
  return stripped.startsWith(className + '(') || stripped.startsWith(className + ' (');
}

function classifyMember(text: string, className?: string): Member | null {
  const lines = text.split(/\r?\n/);
  const codeLines = lines.filter(l => !isLeadingForClassify(l));
  const codeText = codeLines.join('\n').trim();
  if (!codeText) return null;

  const access = getAccess(codeText);
  const isStatic = /\bstatic\b/.test(codeText);
  const firstLine = codeLines[0]?.trim() || '';
  const lastLine = codeLines[codeLines.length - 1]?.trim() || '';

  const isNestedType = /\b(class|enum|interface|record)\b/.test(firstLine) && !firstLine.includes('(');
  const isConstructor = isConstructorLine(firstLine, className);

  const looksLikeMethodDecl = /\w+\s*\([^)]*\)\s*(\{|;)/.test(codeText);
  const isField = lastLine.endsWith(';') && !looksLikeMethodDecl && !isNestedType && !isConstructor;

  const isMethod = looksLikeMethodDecl && !isConstructor && !isNestedType && !isField;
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
    name = className || 'ctor';
    isDefaultConstructor = /\(\s*\)/.test(codeText);
  } else if (isExplicit) {
    kind = 'explicitInterface';
    const m = firstLine.match(/(\w+\.\w+)/);
    name = m ? m[1] : 'explicit';
  } else if (isField) {
    kind = 'field';
    name = extractName(codeLines, true);
  } else if (isMethod) {
    kind = 'method';
    name = extractName(codeLines, false);
  } else {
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
    isDefaultConstructor,
    originalIndex: 0
  };
}

function promoteProperties(members: Member[]): Member[] {
  const privateFields = new Set(
    members
      .filter(m => m.kind === 'field' && m.access === 'private')
      .map(m => m.name.toLowerCase())
  );

  return members.map(m => {
    if (m.kind !== 'method') return m;

    const match = m.name.match(/^(get|set)([A-Z]\w*)$/);
    if (!match) return m;

    const base = match[2];
    const baseLower = base.charAt(0).toLowerCase() + base.slice(1);
    if (!privateFields.has(baseLower)) return m;

    return {
      ...m,
      kind: 'property' as Kind,
      propertyName: baseLower
    };
  });
}

function orderMembers(members: Member[]): Member[] {
  const withProps = promoteProperties(members);

  const accessOrder: Access[] = ['public', 'protected', 'package', 'private'];

  const sortFn = (a: Member, b: Member) => {
    if (a.isStatic !== b.isStatic) return a.isStatic ? -1 : 1;
    const ai = accessOrder.indexOf(a.access);
    const bi = accessOrder.indexOf(b.access);
    if (ai !== bi) return ai - bi;
    return a.name.localeCompare(b.name);
  };

  const nested = withProps.filter(m => m.kind === 'nestedType').sort(sortFn);
  const fields = withProps.filter(m => m.kind === 'field').sort(sortFn);
  const constructors = withProps.filter(m => m.kind === 'constructor').sort((a, b) => {
    if (a.isDefaultConstructor && !b.isDefaultConstructor) return -1;
    if (!a.isDefaultConstructor && b.isDefaultConstructor) return 1;
    return a.text.localeCompare(b.text);
  });

  const propertyMap = new Map<string, Member[]>();
  for (const m of withProps.filter(x => x.kind === 'property')) {
    const key = m.propertyName || m.name;
    if (!propertyMap.has(key)) propertyMap.set(key, []);
    propertyMap.get(key)!.push(m);
  }
  const propertyGroups = Array.from(propertyMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .flatMap(([, group]) => group.sort((a, b) => a.name.localeCompare(b.name)));

  const methods = withProps.filter(m => m.kind === 'method').sort(sortFn);
  const explicit = withProps.filter(m => m.kind === 'explicitInterface').sort(sortFn);
  const other = withProps.filter(m => m.kind === 'other');

  return [
    ...nested,
    ...fields,
    ...constructors,
    ...propertyGroups,
    ...methods,
    ...explicit,
    ...other
  ];
}

function countMovedMembers(original: Member[], ordered: Member[]): number {
  let moved = 0;
  for (let i = 0; i < ordered.length; i++) {
    if (ordered[i].originalIndex !== i) moved++;
  }
  return moved;
}

/** Pure function for testing: reorganizes a class body and reports changes. */
export function reorganizeClassBody(classBody: string, className?: string): ReorganizeResult {
  const members = parseMembers(classBody, className);
  const ordered = orderMembers(members);
  const text = ordered.map(m => m.text).join('\n\n') + '\n';
  const changeCount = countMovedMembers(members, ordered);
  return {
    text,
    changed: changeCount > 0,
    changeCount
  };
}

/** Pure function for testing: reorganizes every top-level class and returns per-class results. */
export function reorganizeAllClasses(fullText: string): ClassReorganizeResult[] {
  const classes = findTopLevelClasses(fullText);
  return classes.map(cls => {
    const body = fullText.substring(cls.bodyStart, cls.bodyEnd);
    const result = reorganizeClassBody(body, cls.name);
    return {
      className: cls.name,
      changed: result.changed,
      changeCount: result.changeCount
    };
  });
}

export async function reorganizeMembers(editor: vscode.TextEditor): Promise<void> {
  const doc = editor.document;
  let text = doc.getText();

  const classes = findTopLevelClasses(text);
  if (classes.length === 0) {
    vscode.window.showWarningMessage('Could not find a class to reorganize.');
    return;
  }

  let totalChanges = 0;
  for (let i = classes.length - 1; i >= 0; i--) {
    const cls = classes[i];
    const body = text.substring(cls.bodyStart, cls.bodyEnd);
    const result = reorganizeClassBody(body, cls.name);
    if (result.changed) {
      text = text.substring(0, cls.bodyStart) + '\n' + result.text + text.substring(cls.bodyEnd);
      totalChanges += result.changeCount;
    }
  }

  if (totalChanges === 0) {
    vscode.window.showInformationMessage('No changes needed — members are already organized.');
    return;
  }

  const fullRange = new vscode.Range(doc.positionAt(0), doc.positionAt(doc.getText().length));
  await editor.edit(edit => {
    edit.replace(fullRange, text);
  });

  const noun = totalChanges === 1 ? 'member' : 'members';
  const classNoun = classes.length === 1 ? 'class' : 'classes';
  vscode.window.showInformationMessage(`Reorganized ${totalChanges} ${noun} across ${classes.length} ${classNoun}.`);
}
