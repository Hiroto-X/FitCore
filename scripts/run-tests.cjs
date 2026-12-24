const fs = require('node:fs');
const Module = require('node:module');
const path = require('node:path');
const ts = require('typescript');

const projectRoot = path.resolve(__dirname, '..');
const originalResolve = Module._resolveFilename;

Module._resolveFilename = function resolveTs(request, parent, isMain, options) {
  if (
    parent &&
    parent.filename &&
    parent.filename.startsWith(projectRoot) &&
    request.startsWith('.')
  ) {
    const base = path.resolve(path.dirname(parent.filename), request);
    if (fs.existsSync(base) && fs.statSync(base).isFile()) return base;
    if (fs.existsSync(`${base}.ts`)) return `${base}.ts`;
    const indexPath = path.join(base, 'index.ts');
    if (fs.existsSync(indexPath)) return indexPath;
  }
  return originalResolve.call(this, request, parent, isMain, options);
};

require.extensions['.ts'] = function loadTs(mod, filename) {
  const source = fs.readFileSync(filename, 'utf8');
  const { outputText, diagnostics } = ts.transpileModule(source, {
    fileName: filename,
    reportDiagnostics: true,
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
      strict: true,
    },
  });
  if (diagnostics && diagnostics.length > 0) {
    const message = ts.formatDiagnosticsWithColorAndContext(diagnostics, {
      getCanonicalFileName: (f) => f,
      getCurrentDirectory: () => process.cwd(),
      getNewLine: () => '\n',
    });
    throw new Error(message);
  }
  mod._compile(outputText, filename);
};

require(path.join(projectRoot, 'src', 'engine', '__tests__', 'engine.test.ts'));
require(path.join(projectRoot, 'src', 'manual', '__tests__', 'manual.test.ts'));
require(path.join(projectRoot, 'src', 'storage', '__tests__', 'storage.test.ts'));
require(path.join(projectRoot, 'src', '__tests__', 'history.test.ts'));
