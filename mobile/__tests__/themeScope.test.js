/**
 * Static guard for the dynamic-theme refactor.
 *
 * Theme tokens are no longer module-scope imports: components read them from
 * `useTheme()` or receive them through `createStyles({ colors, spacing, ... })`.
 * A token that is used but never bound in that scope (e.g. `radius.md` in JSX
 * after the factory already destructured it elsewhere) only throws when that
 * branch renders, which is easy to miss on a device.
 *
 * This test parses every source file and checks each `<token>.<prop>` access
 * against the scope chain (module bindings + enclosing function scopes).
 */

const fs = require('fs');
const path = require('path');
const parser = require('@babel/parser');

const ROOT = path.resolve(__dirname, '..');

const TOKENS = new Set([
  'colors',
  'gradients',
  'text',
  'spacing',
  'radius',
  'shadow',
  'SCREEN_PADDING',
  'TAB_BAR_HEIGHT',
  'fontFamily',
  'fontSize',
  'lineHeight',
  'systemFont',
]);

const SKIP_KEYS = new Set([
  'loc',
  'start',
  'end',
  'range',
  'extra',
  'leadingComments',
  'trailingComments',
  'innerComments',
  'comments',
]);

const FUNCTION_TYPES = new Set([
  'FunctionDeclaration',
  'FunctionExpression',
  'ArrowFunctionExpression',
  'ClassMethod',
  'ObjectMethod',
]);

/** Names introduced by an identifier / destructuring pattern. */
function patternNames(pattern, out) {
  if (!pattern) return;
  switch (pattern.type) {
    case 'Identifier':
      out.add(pattern.name);
      break;
    case 'ObjectPattern':
      pattern.properties.forEach((property) => {
        if (property.type === 'RestElement') patternNames(property.argument, out);
        else patternNames(property.value, out);
      });
      break;
    case 'ArrayPattern':
      pattern.elements.forEach((element) => patternNames(element, out));
      break;
    case 'AssignmentPattern':
      patternNames(pattern.left, out);
      break;
    case 'RestElement':
      patternNames(pattern.argument, out);
      break;
    default:
      break;
  }
}

/** Declarations made by a statement (does not descend into nested functions). */
function declareStatement(node, out) {
  if (!node) return;
  switch (node.type) {
    case 'ImportDeclaration':
      node.specifiers.forEach((specifier) => out.add(specifier.local.name));
      break;
    case 'VariableDeclaration':
      node.declarations.forEach((declarator) => patternNames(declarator.id, out));
      break;
    case 'FunctionDeclaration':
    case 'ClassDeclaration':
      if (node.id) out.add(node.id.name);
      break;
    case 'ExportNamedDeclaration':
    case 'ExportDefaultDeclaration':
      declareStatement(node.declaration, out);
      break;
    case 'BlockStatement':
      node.body.forEach((statement) => declareStatement(statement, out));
      break;
    case 'IfStatement':
      declareStatement(node.consequent, out);
      declareStatement(node.alternate, out);
      break;
    case 'ForStatement':
    case 'ForInStatement':
    case 'ForOfStatement':
    case 'WhileStatement':
    case 'DoWhileStatement':
    case 'LabeledStatement':
      declareStatement(node.body, out);
      break;
    case 'TryStatement':
      declareStatement(node.block, out);
      declareStatement(node.handler ? node.handler.body : null, out);
      declareStatement(node.finalizer, out);
      break;
    case 'SwitchStatement':
      node.cases.forEach((switchCase) =>
        switchCase.consequent.forEach((statement) => declareStatement(statement, out)),
      );
      break;
    default:
      break;
  }
}

/** @returns {{name: string, line: number|undefined}[]} unbound token usages. */
function analyse(source) {
  const ast = parser.parse(source, { sourceType: 'module', plugins: ['jsx'] });

  const moduleScope = new Set();
  ast.program.body.forEach((statement) => declareStatement(statement, moduleScope));

  const problems = [];

  const visit = (node, scopes) => {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      node.forEach((child) => visit(child, scopes));
      return;
    }

    if (FUNCTION_TYPES.has(node.type)) {
      const local = new Set();
      (node.params || []).forEach((param) => patternNames(param, local));
      if (node.id && node.id.name) local.add(node.id.name);
      if (node.body && node.body.type === 'BlockStatement') declareStatement(node.body, local);

      const inner = [...scopes, local];
      (node.params || []).forEach((param) => visit(param, inner));
      visit(node.body, inner);
      return;
    }

    if (
      (node.type === 'MemberExpression' || node.type === 'OptionalMemberExpression') &&
      !node.computed &&
      node.object &&
      node.object.type === 'Identifier' &&
      TOKENS.has(node.object.name)
    ) {
      const { name } = node.object;
      if (!scopes.some((scope) => scope.has(name))) {
        problems.push({ name, line: node.loc ? node.loc.start.line : undefined });
      }
    }

    Object.keys(node).forEach((key) => {
      if (!SKIP_KEYS.has(key)) visit(node[key], scopes);
    });
  };

  visit(ast.program.body, [moduleScope]);
  return problems;
}

/** Hooks that must always come from the theme barrel. */
const HOOKS = new Set(['useTheme', 'useStyles']);

/** @returns {{name: string, line: number|undefined}[]} hooks called without an import. */
function unboundHooks(source) {
  const ast = parser.parse(source, { sourceType: 'module', plugins: ['jsx'] });

  const moduleScope = new Set();
  ast.program.body.forEach((statement) => declareStatement(statement, moduleScope));

  const problems = [];
  const visit = (node) => {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      node.forEach(visit);
      return;
    }
    if (
      node.type === 'CallExpression' &&
      node.callee &&
      node.callee.type === 'Identifier' &&
      HOOKS.has(node.callee.name) &&
      !moduleScope.has(node.callee.name)
    ) {
      problems.push({ name: node.callee.name, line: node.loc ? node.loc.start.line : undefined });
    }
    Object.keys(node).forEach((key) => {
      if (!SKIP_KEYS.has(key)) visit(node[key]);
    });
  };

  visit(ast.program.body);
  return problems;
}

function collectSources(dir, out) {
  fs.readdirSync(dir, { withFileTypes: true }).forEach((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) collectSources(full, out);
    else if (entry.name.endsWith('.js')) out.push(full);
  });
  return out;
}

const SOURCE_FILES = collectSources(path.join(ROOT, 'src'), []).concat([
  path.join(ROOT, 'App.js'),
]);

describe('theme token scope', () => {
  it('covers the whole source tree', () => {
    expect(SOURCE_FILES.length).toBeGreaterThan(20);
  });

  it('flags a token that is used but never bound', () => {
    const problems = analyse(
      'export default function Broken() { return { color: colors.blue600 }; }',
    );
    expect(problems.map((problem) => problem.name)).toEqual(['colors']);
  });

  it('accepts a token bound by the enclosing function', () => {
    const problems = analyse(
      'export default function Fine() { const { colors } = useTheme(); return { color: colors.blue600 }; }',
    );
    expect(problems).toEqual([]);
  });

  it('flags a theme hook that is never imported', () => {
    const problems = unboundHooks(
      'export default function Broken() { const { colors } = useTheme(); return colors.blue600; }',
    );
    expect(problems.map((problem) => problem.name)).toEqual(['useTheme']);
  });

  it('accepts a theme hook that is imported', () => {
    const problems = unboundHooks(
      "import { useTheme } from '../theme';\nexport default function Fine() { return useTheme(); }",
    );
    expect(problems).toEqual([]);
  });

  SOURCE_FILES.forEach((file) => {
    const relative = path.relative(ROOT, file).split(path.sep).join('/');
    it(`${relative} only reads theme tokens it binds`, () => {
      const source = fs.readFileSync(file, 'utf8');
      const problems = [...analyse(source), ...unboundHooks(source)];
      expect(problems.map((problem) => `${problem.name} (line ${problem.line})`)).toEqual([]);
    });
  });
});
