const Module = require('module');
const originalLoad = Module._load;

Module._load = function (request, parent, isMain) {
  if (request === 'vscode') {
    return require('./vscode-mock');
  }
  return originalLoad.apply(this, arguments);
};
