const Module = require('module');
const path = require('path');
const originalLoad = Module._load;

const mockPath = path.join(__dirname, 'vscode-mock.js');

Module._load = function (request, parent, isMain) {
  if (request === 'vscode') {
    return require(mockPath);
  }
  return originalLoad.apply(this, arguments);
};
