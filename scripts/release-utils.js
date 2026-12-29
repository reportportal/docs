const fs = require('fs');
const path = require('path');

const ROOT_DIR = path.join(__dirname, '..');
const RELEASES_DIR = path.join(ROOT_DIR, 'releases');
const ARCHIVED_RELEASES_DIR = path.join(RELEASES_DIR, 'archived-releases');

function toDateOnly(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString().split('T')[0];
}

function formatReleaseMarkdown({ sidebarPosition, sidebarLabel, body, lastUpdateDate }) {
  const frontMatter = [
    '---',
    `sidebar_position: ${sidebarPosition}`,
    `sidebar_label: ${sidebarLabel}`,
  ];
  if (lastUpdateDate) {
    frontMatter.push('last_update:', `  date: '${lastUpdateDate}'`);
  }
  frontMatter.push('---');

  return [...frontMatter, '', `# ${sidebarLabel}`, '', body, ''].join('\n');
}

function findReleaseFile(fileName) {
  for (const dir of [RELEASES_DIR, ARCHIVED_RELEASES_DIR]) {
    const filePath = path.join(dir, fileName);
    if (fs.existsSync(filePath)) return filePath;
  }
  return null;
}

function listAllReleaseFileNames() {
  return [RELEASES_DIR, ARCHIVED_RELEASES_DIR]
    .filter((dir) => fs.existsSync(dir))
    .flatMap((dir) => fs.readdirSync(dir, { withFileTypes: true }))
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name);
}

function sanitizeFileToken(value) {
  return value
    .replace(/[\\/:*?"<>|]/g, '-')
    .replace(/\.\.(\/|\\)?/g, '')
    .trim();
}

function parseReleaseVersion(fileName) {
  const match = fileName.match(/^Version(\d+(?:\.\d+)*)(?:-(\d+))?(RC)?\.md$/i);
  if (!match) return null;

  return {
    parts: [
      ...match[1].split('.').map((part) => parseInt(part, 10)),
      ...(match[2] ? [parseInt(match[2], 10)] : []),
    ],
    isRc: Boolean(match[3]),
  };
}

function compareReleaseVersionsDesc(fileA, fileB) {
  const a = parseReleaseVersion(fileA);
  const b = parseReleaseVersion(fileB);
  if (!a && !b) return 0;
  if (!a) return 1;
  if (!b) return -1;

  const length = Math.max(a.parts.length, b.parts.length);
  for (let i = 0; i < length; i++) {
    const av = a.parts[i] || 0;
    const bv = b.parts[i] || 0;
    if (av !== bv) return bv - av;
  }

  // same numbers: final release before RC
  if (a.isRc !== b.isRc) return a.isRc ? 1 : -1;
  return 0;
}

function listReleaseFiles(dir) {
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isFile() && parseReleaseVersion(entry.name))
    .map((entry) => entry.name)
    .sort(compareReleaseVersionsDesc);
}

function syncReleasePositions(dir = RELEASES_DIR) {
  const files = listReleaseFiles(dir);

  const changed = [];

  files.forEach((fileName, index) => {
    const position = index + 1;
    const filePath = path.join(dir, fileName);
    const text = fs.readFileSync(filePath, 'utf-8');
    const match = text.match(/^sidebar_position:\s*(\d+)/m);
    const current = match ? parseInt(match[1], 10) : null;

    if (current === position) return;

    const updated = match
      ? text.replace(/^sidebar_position:\s*\d+/m, `sidebar_position: ${position}`)
      : text.replace(/^---\n/, `---\nsidebar_position: ${position}\n`);

    fs.writeFileSync(filePath, updated, 'utf-8');
    changed.push(fileName);
  });

  return changed;
}

function buildFileName(name) {
  let v = sanitizeFileToken(stripPrefix(name));

  if (/^BETA/i.test(v)) {
    const nums = v.match(/[\d.]+/);
    return nums
      ? `Version${nums[0]}RC.md`
      : `Version${sanitizeFileToken(v).replace(/\s+/g, '')}.md`;
  }

  v = v.replace(/\s+(Final|RC|Beta|Alpha)$/i, '').trim();

  return `Version${sanitizeFileToken(v)}.md`;
}

function buildSidebarLabel(name) {
  let v = stripPrefix(name);

  if (/^BETA/i.test(v)) {
    const nums = v.match(/[\d.]+/);
    return nums ? `Version ${nums[0]} RC` : `Version ${v}`;
  }

  return `Version ${v}`;
}

function normalizeReportPortalLinks(text) {
  return text.replace(
    /\]\((https:\/\/reportportal\.io(?:\([^()]*\)|[^()])*)\)/g,
    (match, rawUrl) => {
      try {
        const url = new URL(rawUrl);

        if (url.hostname !== 'reportportal.io') {
          return match;
        }

        // 1. Strip utm_ params from the query string
        for (const key of [...url.searchParams.keys()]) {
          if (key.toLowerCase().startsWith('utm_')) url.searchParams.delete(key);
        }

        // 2. Strip utm_ params and a trailing slash that ended up in the hash
        if (/utm_/i.test(url.hash)) {
          url.hash = url.hash.replace(/[?&]utm_[^&]*/gi, '');
        }
        url.hash = url.hash.replace(/\/+$/, '');

        // 3. Convert /docs links to relative paths
        if (url.pathname === '/docs' || url.pathname.startsWith('/docs/')) {
          const suffix = url.pathname.slice('/docs'.length).replace(/^\/+/, '');
          const relativePath = `/${suffix}`;
          return `](${relativePath}${url.search}${url.hash})`;
        }

        return `](${url.toString()})`;
      } catch {
        return match;
      }
    },
  );
}

function matchFence(line) {
  // Matches both ``` and ~~~ style fences, capturing the marker character and length
  // so a closing fence can be required to use the same character and be at least as long.
  const match = line.match(/^\s*(`{3,}|~{3,})/);
  if (!match) return null;
  const marker = match[1];
  return { char: marker[0], length: marker.length };
}

function isIndentedCodeLine(line) {
  // CommonMark: 4+ spaces or a tab, indented code (can't interrupt a paragraph).
  return /^(\t| {4,})\S/.test(line);
}

function isThematicBreak(line) {
  // CommonMark thematic break: 3+ of the same -, *, or _ character, optionally
  // separated by spaces, e.g. "---", "***", "- - -".
  return /^\s{0,3}([-*_])( *\1){2,} *$/.test(line);
}

function isStructuralLine(line) {
  const t = line.trim();
  if (t === '') return true;
  if (/^#{1,6}\s/.test(t)) return true;
  if (/^[*+-]\s+/.test(t)) return true;
  if (/^\d+[.)]\s+/.test(t)) return true;
  if (/^\|.*\|$/.test(t)) return true;
  if (/^>/.test(t)) return true;
  if (isThematicBreak(t)) return true;
  return false;
}

// Tracks whether each line, in order, sits inside a fenced or indented code
// block, so the transforms below can leave that content untouched.
function createCodeBlockTracker() {
  let openFence = null; // { char, length } of the fence currently open, or null
  let inIndentedCode = false;
  let afterBlank = true;

  return function isProtected(line) {
    const fence = matchFence(line);
    if (fence) {
      const closesOpenFence =
        openFence && fence.char === openFence.char && fence.length >= openFence.length;
      openFence = closesOpenFence ? null : openFence || fence;
      afterBlank = false;
      return true;
    }
    if (openFence) {
      afterBlank = line.trim() === '';
      return true;
    }

    if (line.trim() === '') {
      afterBlank = true;
      return inIndentedCode;
    }

    if (inIndentedCode) {
      if (!isIndentedCodeLine(line)) inIndentedCode = false;
    } else if (isIndentedCodeLine(line) && afterBlank) {
      inIndentedCode = true;
    }
    afterBlank = false;

    return inIndentedCode;
  };
}

function normalizeHeadings(lines) {
  const isProtected = createCodeBlockTracker();

  return lines.map((line) => {
    if (isProtected(line)) return line;

    const match = line.match(/^(#{1,6})(\s+)(.*)$/);
    if (!match) return line;

    let [, hashes, spacing, rest] = match;
    rest = rest.replace(/\*\*(.*?)\*\*/g, '$1');
    if (hashes.length === 1) hashes = '##';

    return `${hashes}${spacing}${rest}`;
  });
}

function convertListMarkers(lines) {
  const isProtected = createCodeBlockTracker();

  return lines.map((line) => {
    if (isProtected(line)) return line;

    // Skip horizontal rules such as "---" or "- - -" so they aren't mistaken for list items.
    if (isThematicBreak(line)) return line;

    return line.replace(/^(\s*)-(\s+)/, '$1*$2');
  });
}

function insertLineBreaks(lines) {
  const isProtected = createCodeBlockTracker();

  return lines.map((line, index) => {
    if (isProtected(line)) return line;
    if (isStructuralLine(line)) return line;
    // Already has a hard break: two+ trailing spaces, an explicit <br/>, or a trailing backslash.
    if (/(\s{2}|<br\s*\/?>|\\)$/.test(line)) return line;

    const nextLine = lines[index + 1];
    if (nextLine === undefined || isStructuralLine(nextLine)) return line;

    return `${line.replace(/\s+$/, '')}<br />`;
  });
}

// GitHub alerts (> [!NOTE], > [!IMPORTANT], ...) are not supported by Docusaurus,
// they render as plain "[!NOTE]" text. Convert them to admonitions.
const GITHUB_ALERT_TYPES = {
  NOTE: 'note',
  TIP: 'tip',
  IMPORTANT: 'important',
  WARNING: 'warning',
  CAUTION: 'caution',
};

function convertGithubAlerts(lines) {
  const result = [];
  for (let i = 0; i < lines.length; i++) {
    const match = lines[i].match(/^\s*>\s*\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*$/i);
    if (!match) {
      result.push(lines[i]);
      continue;
    }
    result.push(`:::${GITHUB_ALERT_TYPES[match[1].toUpperCase()]}`);
    while (i + 1 < lines.length && /^\s*>/.test(lines[i + 1])) {
      i++;
      result.push(lines[i].replace(/^\s*>\s?/, ''));
    }
    result.push(':::');
  }
  return result;
}

function transformBody(body) {
  let result = body;

  result = result.replace(/\r\n/g, '\n');

  result = normalizeHeadings(result.split('\n')).join('\n');
  result = convertListMarkers(result.split('\n')).join('\n');
  result = insertLineBreaks(result.split('\n')).join('\n');
  // After line breaks: alert lines are blockquote lines there, so they get no <br />.
  result = convertGithubAlerts(result.split('\n')).join('\n');

  result = result.replace(/<img\b[^>]*>/gi, (tag) => {
    const srcMatch = tag.match(/src="([^"]+)"/i);
    const altMatch = tag.match(/alt="([^"]*)"/i);
    const src = srcMatch ? srcMatch[1] : '';
    const alt = altMatch ? altMatch[1] : 'image';
    return src ? `![${alt}](${src})` : '';
  });

  result = result.replace(
    /(?<!["\(])(?<!\]\()https?:\/\/[^\s)<>\]]+/g,
    (url) => `[${extractLabel(url)}](${url})`,
  );

  result = normalizeReportPortalLinks(result);

  result = result.replace(
    /(?<![\w/])\b(CVE-\d{4}-\d+)\b(?!\])/g,
    '[$1](https://nvd.nist.gov/vuln/detail/$1)',
  );

  return result;
}

function extractLabel(url) {
  try {
    const parts = new URL(url).pathname.split('/').filter(Boolean);
    return parts.length > 0 ? parts[parts.length - 1] : url;
  } catch {
    return url;
  }
}

function stripPrefix(name) {
  return name
    .replace(/^Release\s+/i, '')
    .replace(/^ReportPortal\s+/i, '')
    .replace(/^v\.?\s*/i, '')
    .trim();
}

module.exports = {
  RELEASES_DIR,
  ARCHIVED_RELEASES_DIR,
  parseReleaseVersion,
  listReleaseFiles,
  syncReleasePositions,
  compareReleaseVersionsDesc,
  buildFileName,
  buildSidebarLabel,
  transformBody,
  convertGithubAlerts,
  normalizeReportPortalLinks,
  extractLabel,
  stripPrefix,
  toDateOnly,
  formatReleaseMarkdown,
  findReleaseFile,
  listAllReleaseFileNames,
};
