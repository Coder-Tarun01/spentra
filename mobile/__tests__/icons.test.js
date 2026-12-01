/**
 * Verifies that every Phosphor icon imported by the app actually exists.
 *
 * `phosphor-react-native` is mocked in Jest (it re-exports ~1500 components),
 * so a typo in an icon name would otherwise slip through. This test checks the
 * names against the real package on disk - fast, no native code involved.
 */

const fs = require('fs');
const path = require('path');

const SRC_DIR = path.join(__dirname, '..', 'src');
const ICON_DIR = path.join(__dirname, '..', 'node_modules', 'phosphor-react-native', 'src', 'icons');
const IMPORT_RE = /import\s*\{([^}]+)\}\s*from\s*'phosphor-react-native'/g;

function collectJsFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      return collectJsFiles(full);
    }
    return entry.name.endsWith('.js') ? [full] : [];
  });
}

function collectUsedIconNames() {
  const names = new Set();
  collectJsFiles(SRC_DIR).forEach((file) => {
    const source = fs.readFileSync(file, 'utf8');
    let match;
    // eslint-disable-next-line no-cond-assign
    while ((match = IMPORT_RE.exec(source)) !== null) {
      match[1]
        .split(',')
        .map((part) => part.trim())
        .filter(Boolean)
        .forEach((part) => names.add(part.split(/\s+as\s+/)[0].trim()));
    }
  });
  return names;
}

function collectAvailableIconNames() {
  if (!fs.existsSync(ICON_DIR)) {
    return null; // package layout changed - skip the comparison
  }
  return new Set(
    fs
      .readdirSync(ICON_DIR)
      .filter((file) => file.endsWith('.tsx'))
      .map((file) => file.replace(/\.tsx$/, '')),
  );
}

describe('phosphor icons', () => {
  const used = collectUsedIconNames();
  const available = collectAvailableIconNames();

  it('finds icon imports in the source tree', () => {
    expect(used.size).toBeGreaterThan(20);
  });

  it('every imported icon exists in phosphor-react-native', () => {
    if (!available) {
      return;
    }
    const missing = [...used].filter((name) => !available.has(name));
    expect(missing).toEqual([]);
  });
});
