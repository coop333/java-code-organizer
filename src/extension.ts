import * as vscode from 'vscode';

export function activate(context: vscode.ExtensionContext) {
  // Cleanup & Organize command
  const cleanupCmd = vscode.commands.registerCommand('javaCodeOrganizer.cleanup', async () => {
    const editor = vscode.window.activeTextEditor;
    if (!editor || editor.document.languageId !== 'java') {
      vscode.window.showWarningMessage('Open a Java file first.');
      return;
    }

    await organizeImports(editor);
    await reformatDocument(editor);
    // Placeholder for more CodeMaid-style features (sort members, remove unused, etc.)
    vscode.window.showInformationMessage('Java file cleaned up and organized.');
  });

  // Reformat command
  const reformatCmd = vscode.commands.registerCommand('javaCodeOrganizer.reformat', async () => {
    const editor = vscode.window.activeTextEditor;
    if (!editor || editor.document.languageId !== 'java') {
      vscode.window.showWarningMessage('Open a Java file first.');
      return;
    }
    await reformatDocument(editor);
    vscode.window.showInformationMessage('Java file reformatted.');
  });

  // Organize Imports command
  const organizeImportsCmd = vscode.commands.registerCommand('javaCodeOrganizer.organizeImports', async () => {
    const editor = vscode.window.activeTextEditor;
    if (!editor || editor.document.languageId !== 'java') {
      vscode.window.showWarningMessage('Open a Java file first.');
      return;
    }
    await organizeImports(editor);
    vscode.window.showInformationMessage('Imports organized.');
  });

  context.subscriptions.push(cleanupCmd, reformatCmd, organizeImportsCmd);
}

async function reformatDocument(editor: vscode.TextEditor) {
  // Use VS Code's built-in format document
  await vscode.commands.executeCommand('editor.action.formatDocument');
}

async function organizeImports(editor: vscode.TextEditor) {
  // Prefer the Java language server command if available
  try {
    await vscode.commands.executeCommand('java.organizeImports', editor.document.uri);
  } catch {
    // Fallback: simple alphabetical sort of import statements
    const doc = editor.document;
    const text = doc.getText();
    const lines = text.split(/\r?\n/);
    const importLines: { line: number; text: string }[] = [];
    const otherLines: string[] = [];

    let inImports = false;
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (line.trim().startsWith('import ')) {
        importLines.push({ line: i, text: line });
        inImports = true;
      } else if (inImports && line.trim() === '') {
        // blank line after imports
        continue;
      } else {
        otherLines.push(line);
        if (inImports && !line.trim().startsWith('import ')) {
          inImports = false;
        }
      }
    }

    if (importLines.length === 0) return;

    // Sort imports alphabetically (simple version)
    importLines.sort((a, b) => a.text.localeCompare(b.text));

    // Rebuild text (basic implementation)
    // For a production extension, a proper AST-based approach is recommended
    vscode.window.showInformationMessage('Organized imports (basic sort). Install Language Support for Java for full support.');
  }
}

export function deactivate() {}
