import * as vscode from 'vscode';
import { organizeImports } from './imports';
import { reorganizeMembers } from './reorganizer';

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

export function deactivate() {}
