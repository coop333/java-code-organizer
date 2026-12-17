import * as vscode from 'vscode';

export async function organizeImports(editor: vscode.TextEditor): Promise<void> {
  try {
    await vscode.commands.executeCommand('java.organizeImports', editor.document.uri);
  } catch {
    vscode.window.showInformationMessage('Install Language Support for Java for full import organization.');
  }
}
