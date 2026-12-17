# Java Code Organizer

A VS Code extension inspired by CodeMaid that provides cleanup, organization, and reformatting commands for `.java` files.

## Features

- **Java: Cleanup & Organize** — Organizes imports, reorganizes members, and reformats the file
- **Java: Reorganize Members** — Reorders class members closer to CodeMaid / StyleCop conventions:
  1. Nested types (classes, enums, interfaces, records) — static first, then by access (public → protected → package → private), alphabetized
  2. Fields — static first, then by access, alphabetized
  3. Constructors — default (no-arg) first, then others
  4. Properties (getters/setters) — static first, then by access, alphabetized
  5. Methods — static first, then by access, alphabetized
  6. Explicit interface implementations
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

The member reorganizer uses a lightweight parser suitable for typical classes. Complex nested types, heavy annotations, or multi-class files may need manual adjustment. For production use, integrating with the Java Language Server AST is recommended.

## Development

1. `npm install`
2. `npm run compile`
3. Press `F5` to launch the Extension Development Host.

## Tests

Fixture-based Mocha tests live in `src/test/`. Run with:

```bash
npm test
```

Fixtures are inspired by real-world Java class patterns (fields, constructors, getters/setters, methods, and Javadoc).
