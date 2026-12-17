// Minimal vscode mock so pure unit tests can load reorganizer.ts
module.exports = {
  window: {
    showWarningMessage: () => {},
    showInformationMessage: () => {}
  },
  Range: class Range {
    constructor() {}
  }
};
