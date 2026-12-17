# Java Code Organizer

A VS Code extension inspired by CodeMaid that provides cleanup, organization, and reformatting commands for `.java` files.

## Features

- **Java: Cleanup & Organize** — Organizes imports, reorganizes members, and reformats the file
- **Java: Reorganize Members** — Reorders class members in CodeMaid style:
  1. Private fields (alphabetized)
  2. Constructors (default constructor first)
  3. Public properties / getters+setters (alphabetized)
  4. Public methods (alphabetized)
  5. Private methods (alphabetized)
- **Java: Reformat** — Formats the current Java file
- **Java: Organize Imports** — Sorts/organizes import statements

### Keyboard Shortcuts

| Command                  | Windows/Linux   | macOS           |
|--------------------------|-----------------|-----------------|
| Cleanup & Organize       | `Ctrl+Shift+M`  | `Cmd+Shift+M`   |
| Reorganize Members       | `Ctrl+Shift+R`  | `Cmd+Shift+R`   |
| Reformat                 | `Ctrl+Shift+F`  | `Cmd+Shift+F`   |

Commands are also available in the Command Palette (`Ctrl+Shift+P` / `Cmd+Shift+P`).

## Requirements

- [Language Support for Java(TM) by Red Hat](https://marketplace.visualstudio.com/items?itemName=redhat.java) is recommended for full import organization support.

## Notes

The member reorganizer uses a lightweight parser suitable for typical classes. Complex nested types, annotations, or multi-class files may need manual adjustment. For production use, integrating with the Java Language Server AST is recommended.

## Development

1. `npm install`
2. `npm run compile`
3. Press `F5` to launch the Extension Development Host.
