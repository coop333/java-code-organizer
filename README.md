# Java Code Organizer

A VS Code extension inspired by CodeMaid that provides cleanup, organization, and reformatting commands for `.java` files.

## Features

- **Java: Cleanup & Organize** — Organizes imports, reorganizes members, and reformats the file
- **Java: Reorganize Members** — Reorders class members closer to CodeMaid / StyleCop conventions:
  1. Nested types (classes, enums, interfaces, records) — static first, then by access (public → protected → package → private), alphabetized
  2. Fields — static first, then by access, alphabetized
  3. Constructors — default (no-arg) first, then others
  4. Properties (getters/setters) — a method is treated as a property getter/setter only when `getXxx`/`setXxx` matches an actual private field name; matching getter/setter pairs are grouped together by property name and sorted alphabetically by property
  5. Methods — static first, then by access, alphabetized
  6. Explicit interface implementations
- **Java: Reformat** — Formats the current Java file
- **Java: Organize Imports** — Sorts/organizes import statements

### Multi-class files

Every top-level class in a file is reorganized independently. The status message reports the total across all classes, e.g. "Reorganized 25 members across 3 classes."

### Preserved content

- Javadocs, block comments, and `//` comments stay attached to their members
- Multi-line and nested annotations (e.g. `@Operation(...)`, `@ApiResponses({...})`) are collected as a single block and preserved with their members
- Class-level annotations (above the `class` declaration) are left untouched

### Status messages

The reorganize command reports whether anything changed and how many members moved:

- **Changes made:** `Reorganized N members.` (or `1 member` when the count is 1)
- **No changes:** `No changes needed — members are already organized.`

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

The member reorganizer uses a lightweight parser suitable for typical classes. Very complex nested types or unusual syntax may still need manual adjustment. For production use, integrating with the Java Language Server AST is recommended.

## Development

1. `npm install`
2. `npm run compile`
3. Press `F5` to launch the Extension Development Host.

## Tests

Fixture-based Mocha tests live in `src/test/`. Run with:

```bash
npm test
```

Fixtures include an unorganized multi-class file (mixed access modifiers, statics, nested types, nested annotations) and an already-organized file that asserts zero changes. Tests verify per-class change counts, member ordering, annotation/comment preservation, and constructor detection.

## License

See the [LICENSE](LICENSE) file in the repository.
