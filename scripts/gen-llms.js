/*
 * Generates AI-readable artifacts for the documentation:
 *   - static/llms.txt        index of every latest-version page (https://llmstxt.org)
 *   - static/llms-full.txt   full text of every page from llms.txt, as plain markdown
 *   - static/ai-sitemap.json JSON content map of every page
 * and, when called from the docusaurus build (plugins/plugin-llms-markdown),
 *   - <outDir>/<page path>/index.md  a plain markdown copy of every page
 *
 * The script has no dependencies besides Node.js so it can run in CI without `npm ci`.
 */
const fs = require('fs');
const path = require('path');

const SITE_ORIGIN = 'https://reportportal.io';
const SITE_BASE = '/docs/';
const SITE_TITLE = 'ReportPortal Documentation';
const SITE_DESCRIPTION =
  'ReportPortal is an open-source TestOps service for centralized test reporting, AI-powered failure analysis, and real-time test analytics.';
// Images and attachments are referenced from the production branch of the repository,
// because the hashed asset URLs of the built site are not known at generation time.
const RAW_FILES_BASE = 'https://raw.githubusercontent.com/reportportal/docs/master/';
const MARKDOWN_FILE_NAME = 'index.md';

const ROOT = path.resolve(__dirname, '..');
const versions = JSON.parse(fs.readFileSync(path.join(ROOT, 'versions.json'), 'utf8'));
const latestVersion = versions[0];
const versionedDocsDir = path.join(ROOT, 'versioned_docs', `version-${latestVersion}`);
const DOCS_DIR = fs.existsSync(versionedDocsDir) ? versionedDocsDir : path.join(ROOT, 'docs');
const RELEASES_DIR = path.join(ROOT, 'releases');
const STATIC_DIR = path.join(ROOT, 'static');
const OUT_MD = path.join(STATIC_DIR, 'llms.txt');
const OUT_FULL = path.join(STATIC_DIR, 'llms-full.txt');
const OUT_JSON = path.join(STATIC_DIR, 'ai-sitemap.json');

const SECTION_FALLBACK_POSITION = 999;
const PAGE_FALLBACK_POSITION = 999;

const NOINDEX_RE = /name=["']robots["'][^>]*content=["'][^"']*noindex/i;

function walkDocs(dir, acc = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'img' || entry.name === 'resources') continue;
      walkDocs(full, acc);
    } else if (/\.(md|mdx)$/.test(entry.name)) {
      acc.push(full);
    }
  }
  return acc.sort();
}

function parseFrontMatter(text) {
  if (!text.startsWith('---')) return {};
  const end = text.indexOf('\n---', 3);
  if (end === -1) return {};
  const block = text.slice(3, end).trim();
  const data = {};
  for (const line of block.split('\n')) {
    const m = line.match(/^([A-Za-z_][\w-]*)\s*:\s*(.*)$/);
    if (!m) continue;
    let value = m[2].trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    data[m[1]] = value;
  }
  return data;
}

function stripFrontMatter(text) {
  if (!text.startsWith('---')) return text;
  const end = text.indexOf('\n---', 3);
  if (end === -1) return text;
  const after = text.indexOf('\n', end + 4);
  return after === -1 ? '' : text.slice(after + 1);
}

function readJsonSafe(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}

function toNumber(v, fallback) {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function titleFromFilename(name) {
  return name
    .replace(/\.(md|mdx)$/, '')
    .replace(/[-_]/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .trim();
}

function buildUrlPath(relPath, frontMatter) {
  if (frontMatter.slug) {
    const slug = frontMatter.slug.startsWith('/') ? frontMatter.slug.slice(1) : frontMatter.slug;
    return slug.endsWith('/') || slug === '' ? slug : `${slug}/`;
  }
  const noExt = relPath.replace(/\.(md|mdx)$/, '');
  const stripped = noExt.replace(/(^|\/)index$/, '$1');
  return stripped.endsWith('/') || stripped === '' ? stripped : `${stripped}/`;
}

function absoluteUrl(urlPath) {
  return `${SITE_ORIGIN}${SITE_BASE}${urlPath}`;
}

function loadPages() {
  const files = walkDocs(DOCS_DIR).map((file) => ({
    file,
    rel: path.relative(DOCS_DIR, file).split(path.sep).join('/'),
  }));
  const releasesFiles = walkDocs(RELEASES_DIR).map((file) => ({
    file,
    rel: `releases/${path.relative(RELEASES_DIR, file).split(path.sep).join('/')}`,
  }));
  const isListed = ({ rel }) => {
    if (!rel.startsWith('releases/archived-releases/')) return true;
    return /\/index\.(md|mdx)$/.test(rel);
  };
  // Every page of the latest version, used to resolve links between pages.
  const urlByFile = new Map();
  const pages = [];
  for (const { file, rel } of [...files, ...releasesFiles]) {
    const content = fs.readFileSync(file, 'utf8');
    const fm = parseFrontMatter(content);
    const urlPath = buildUrlPath(rel, fm);
    urlByFile.set(file, absoluteUrl(urlPath));

    if (!isListed({ rel }) || NOINDEX_RE.test(content)) continue;

    const baseName = path.basename(rel);
    const isIndex = /^index\.(md|mdx)$/.test(baseName);
    const sectionDir = rel.includes('/') ? rel.split('/')[0] : '';
    const depth = rel.split('/').length;
    const title =
      fm.title ||
      fm.sidebar_label ||
      (isIndex && sectionDir ? sectionDir.replace(/[-_]/g, ' ') : titleFromFilename(baseName));
    pages.push({
      file,
      rel,
      content,
      depth,
      sectionDir,
      isIndex,
      isRoot: urlPath === '',
      title: title.trim(),
      description: (fm.description || '').trim(),
      position: toNumber(fm.sidebar_position, PAGE_FALLBACK_POSITION),
      urlPath,
      url: absoluteUrl(urlPath),
      markdownUrl: absoluteUrl(`${urlPath}${MARKDOWN_FILE_NAME}`),
    });
  }
  return { pages, urlByFile };
}

function loadSections(pages) {
  const sections = new Map();
  for (const page of pages) {
    if (!page.sectionDir) continue;
    if (!sections.has(page.sectionDir)) {
      const categoryFile = path.join(DOCS_DIR, page.sectionDir, '_category_.json');
      const category = readJsonSafe(categoryFile);
      sections.set(page.sectionDir, {
        dir: page.sectionDir,
        title: category?.label || null,
        position: toNumber(category?.position, null),
        pages: [],
      });
    }
    sections.get(page.sectionDir).pages.push(page);
  }
  for (const section of sections.values()) {
    const indexPage = section.pages.filter((p) => p.isIndex).sort((a, b) => a.depth - b.depth)[0];
    if (!section.title) {
      section.title =
        indexPage?.title ||
        section.dir.replace(/[-_]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
    }
    if (section.position == null) {
      section.position = indexPage?.position ?? SECTION_FALLBACK_POSITION;
    }
    section.description = indexPage?.description || '';
    section.url = indexPage?.url || null;
    section.pages.sort((a, b) => {
      if (a.isIndex !== b.isIndex) return a.isIndex ? -1 : 1;
      if (a.depth !== b.depth) return a.depth - b.depth;
      if (a.position !== b.position) return a.position - b.position;
      return a.title.localeCompare(b.title);
    });
  }
  return [...sections.values()].sort((a, b) => {
    if (a.position !== b.position) return a.position - b.position;
    return a.title.localeCompare(b.title);
  });
}

function collect() {
  const { pages, urlByFile } = loadPages();
  const rootPage = pages.find((p) => p.isRoot) || null;
  const sections = loadSections(pages.filter((p) => p !== rootPage));
  const ordered = [
    ...(rootPage ? [rootPage] : []),
    ...sections.flatMap((section) => section.pages),
  ];
  return { pages, urlByFile, rootPage, sections, ordered };
}

function escapeMd(text) {
  return text.replace(/\s+/g, ' ').trim();
}

/* ------------------------------------------------------------------------- */
/* MDX -> plain markdown                                                     */
/* ------------------------------------------------------------------------- */

const FENCE_OPEN_RE = /^(\s*)(`{3,}|~{3,})(.*)$/;

// Splits a document into prose and fenced code segments, so that code is never rewritten.
function splitFences(text) {
  const segments = [];
  let current = { code: false, lines: [] };
  let fence = null;
  for (const line of text.split('\n')) {
    if (!fence) {
      const m = line.match(FENCE_OPEN_RE);
      if (m && !(m[2][0] === '`' && m[3].includes('`'))) {
        segments.push(current);
        current = { code: true, lines: [line] };
        fence = { char: m[2][0], length: m[2].length };
        continue;
      }
      current.lines.push(line);
    } else {
      current.lines.push(line);
      const close = line.trim();
      if (close.length >= fence.length && close.split('').every((c) => c === fence.char)) {
        segments.push(current);
        current = { code: false, lines: [] };
        fence = null;
      }
    }
  }
  segments.push(current);
  return segments
    .filter((s) => s.lines.length)
    .map((s) => ({ code: s.code, text: s.lines.join('\n') }));
}

function rawFileUrl(absFile) {
  return `${RAW_FILES_BASE}${path.relative(ROOT, absFile).split(path.sep).join('/')}`;
}

function resolveLink(target, page, urlByFile) {
  if (/^pathname:\/\//.test(target)) {
    return `${SITE_ORIGIN}${SITE_BASE}${target.replace(/^pathname:\/\/\/?/, '')}`;
  }
  if (/^[a-z][a-z\d+.-]*:/i.test(target)) return target;
  if (target.startsWith('#')) return `${page.url}${target}`;

  const hashIndex = target.indexOf('#');
  const pathPart = hashIndex === -1 ? target : target.slice(0, hashIndex);
  const hash = hashIndex === -1 ? '' : target.slice(hashIndex);
  if (!pathPart) return target;

  if (pathPart.startsWith('/')) {
    return `${SITE_ORIGIN}${SITE_BASE}${pathPart.replace(/^\/+/, '')}${hash}`;
  }
  const decoded = decodeURI(pathPart);
  const fromSource = path.resolve(path.dirname(page.file), decoded);
  if (/\.mdx?$/.test(decoded)) {
    const url = urlByFile.get(fromSource);
    return url ? `${url}${hash}` : target;
  }
  if (path.extname(decoded) && fs.existsSync(fromSource)) {
    return `${rawFileUrl(fromSource)}${hash}`;
  }
  // Route links are resolved by the browser against the page URL (trailingSlash: true).
  return new URL(target, page.url).href;
}

function rewriteLinks(text, page, urlByFile) {
  return text.replace(
    /(!?\[[^\]]*\])\(\s*<?([^)\s>]+)>?(\s+"[^"]*")?\s*\)/g,
    (match, label, target, title = '') =>
      `${label}(${resolveLink(target, page, urlByFile)}${title})`,
  );
}

function attr(attrs, name) {
  const m = attrs.match(new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`));
  return m ? (m[1] ?? m[2]).replace(/\s+/g, ' ').trim() : '';
}

function renderMediaViewer(attrs, page, urlByFile) {
  const alt = attr(attrs, 'alt');
  const type = attr(attrs, 'type');
  const required = attrs.match(/src\s*=\s*\{\s*require\(\s*['"]([^'"]+)['"]\s*\)\s*\}/);
  let src = required ? required[1] : attr(attrs, 'src');
  if (!src) return alt ? `*${alt}*` : '';
  src = resolveLink(src, page, urlByFile);
  if (type === 'video') return `[Video: ${alt || src}](${src})`;
  return `![${alt}](${src})`;
}

// Direct children of an index page: what <DocCardList /> and <ReleaseCards /> render on the site.
function childPages(page, pages) {
  if (!/^index\.mdx?$/.test(path.basename(page.file))) return [];
  const dir = path.dirname(page.file);
  return pages
    .filter((p) => {
      if (p === page) return false;
      const parent = path.dirname(p.file);
      if (/^index\.mdx?$/.test(path.basename(p.file))) return path.dirname(parent) === dir;
      return parent === dir;
    })
    .sort((a, b) => {
      if (a.position !== b.position) return a.position - b.position;
      return a.title.localeCompare(b.title, 'en', { numeric: true });
    });
}

function renderChildList(page, pages) {
  const children = childPages(page, pages);
  if (!children.length) return '';
  return children
    .map((child) => {
      const suffix = child.description ? `: ${escapeMd(child.description)}` : '';
      return `- [${child.title}](${child.url})${suffix}`;
    })
    .join('\n');
}

function transformProse(text, page, ctx) {
  return rewriteLinks(
    text
      .replace(/^[ \t]*import\s+[\s\S]*?\s+from\s+['"][^'"]+['"];?[ \t]*$/gm, '')
      .replace(/^[ \t]*import\s+['"][^'"]+['"];?[ \t]*$/gm, '')
      .replace(/^[ \t]*export\s+(?:default\s+|const\s+|function\s+)[^\n]*$/gm, '')
      .replace(/<head>[\s\S]*?<\/head>/g, '')
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
      .replace(/<MediaViewer\b([\s\S]*?)\/>/g, (m, attrs) =>
        renderMediaViewer(attrs, page, ctx.urlByFile),
      )
      .replace(/<(?:DocCardList|ReleaseCards)\b[^>]*\/>/g, () => renderChildList(page, ctx.pages)),
    page,
    ctx.urlByFile,
  );
}

// Turns docusaurus admonitions (:::note ... :::) into blockquotes.
function convertAdmonitions(text) {
  const out = [];
  const stack = [];
  let fence = null;
  for (const line of text.split('\n')) {
    const prefix = '> '.repeat(stack.length);
    if (fence) {
      out.push(`${prefix}${line}`.trimEnd());
      const close = line.trim();
      if (close.length >= fence.length && close.split('').every((c) => c === fence.char)) {
        fence = null;
      }
      continue;
    }
    const fenceMatch = line.match(FENCE_OPEN_RE);
    if (fenceMatch && !(fenceMatch[2][0] === '`' && fenceMatch[3].includes('`'))) {
      fence = { char: fenceMatch[2][0], length: fenceMatch[2].length };
      out.push(`${prefix}${line}`.trimEnd());
      continue;
    }
    const open = line.match(/^\s*:::\s*([a-z]+)\s*(?:\[(.*)\]|(.*))$/);
    if (open) {
      const kind = open[1].charAt(0).toUpperCase() + open[1].slice(1);
      const title = (open[2] ?? open[3] ?? '').trim();
      out.push(`${prefix}> **${title ? `${kind}: ${title}` : kind}**`);
      out.push(`${prefix}>`);
      stack.push(kind);
      continue;
    }
    if (stack.length && /^\s*:::\s*$/.test(line)) {
      stack.pop();
      continue;
    }
    out.push(`${prefix}${line}`.trimEnd());
  }
  return out.join('\n');
}

function renderPageBody(page, ctx) {
  const body = splitFences(stripFrontMatter(page.content))
    .map((segment) => (segment.code ? segment.text : transformProse(segment.text, page, ctx)))
    .join('\n');
  let text = convertAdmonitions(body)
    .replace(/[ \t]+$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  const h1 = text.match(/^# (.+)\n*/);
  if (h1 && h1[1].trim().toLowerCase() === page.title.toLowerCase()) {
    text = text.slice(h1[0].length);
  }
  return text;
}

function renderPage(page, ctx) {
  const lines = [`# ${page.title}`, ''];
  if (page.description) lines.push(`> ${escapeMd(page.description)}`, '');
  lines.push(`URL: ${page.url}`, '');
  lines.push(renderPageBody(page, ctx));
  return `${lines.join('\n').trimEnd()}\n`;
}

/* ------------------------------------------------------------------------- */
/* Outputs                                                                   */
/* ------------------------------------------------------------------------- */

function renderEntry(page) {
  const suffix = page.description ? `: ${escapeMd(page.description)}` : '';
  return `- [${page.title}](${page.markdownUrl})${suffix} ([HTML](${page.url}))`;
}

function renderMarkdown(rootPage, sections) {
  const lines = [];
  lines.push(`# ${SITE_TITLE}`);
  lines.push('');
  lines.push(`> ${rootPage?.description || SITE_DESCRIPTION}`);
  lines.push('');
  lines.push(
    'Every page is available as plain markdown: append `index.md` to the page URL (the links below point to the markdown copies). ' +
      `The full text of all pages in one file: ${SITE_ORIGIN}${SITE_BASE}llms-full.txt`,
  );
  lines.push('');

  if (rootPage) {
    lines.push('## Overview');
    lines.push('');
    lines.push(renderEntry(rootPage));
    lines.push('');
  }

  for (const section of sections) {
    lines.push(`## ${section.title}`);
    lines.push('');
    for (const page of section.pages) {
      lines.push(renderEntry(page));
    }
    lines.push('');
  }

  lines.push('## Optional');
  lines.push('');
  lines.push(
    `- [Full text](${SITE_ORIGIN}${SITE_BASE}llms-full.txt): full text of every page above in one markdown file.`,
  );
  lines.push(
    `- [AI Sitemap](${SITE_ORIGIN}${SITE_BASE}ai-sitemap.json): JSON content map of every documentation page.`,
  );
  lines.push('');

  return lines.join('\n');
}

function renderFull(rootPage, ordered, ctx) {
  const header = [
    `# ${SITE_TITLE}`,
    '',
    `> ${rootPage?.description || SITE_DESCRIPTION}`,
    '',
    'Full text of every page listed in llms.txt, in the same order. ' +
      'Each page starts with its title and canonical URL; pages are separated by `---`.',
    '',
    `Index: ${SITE_ORIGIN}${SITE_BASE}llms.txt`,
  ].join('\n');
  return `${[header, ...ordered.map((page) => renderPage(page, ctx).trimEnd())].join('\n\n---\n\n')}\n`;
}

function renderJson(rootPage, sections) {
  return {
    name: SITE_TITLE,
    url: `${SITE_ORIGIN}${SITE_BASE}`,
    description: rootPage?.description || SITE_DESCRIPTION,
    fullText: `${SITE_ORIGIN}${SITE_BASE}llms-full.txt`,
    overview: rootPage
      ? {
          title: rootPage.title,
          url: rootPage.url,
          markdown: rootPage.markdownUrl,
          description: rootPage.description,
        }
      : null,
    sections: sections.map((section) => ({
      title: section.title,
      url: section.url,
      description: section.description,
      pages: section.pages.map((page) => ({
        title: page.title,
        url: page.url,
        markdown: page.markdownUrl,
        description: page.description,
      })),
    })),
  };
}

// Writes a markdown copy of every page to <outDir>/<page path>/index.md.
function writeMarkdownPages(outDir) {
  const { pages, urlByFile, ordered } = collect();
  const ctx = { pages, urlByFile };
  const seen = new Set();
  for (const page of ordered) {
    const target = path.join(
      outDir,
      ...page.urlPath.split('/').filter(Boolean),
      MARKDOWN_FILE_NAME,
    );
    if (seen.has(target)) throw new Error(`Duplicate markdown output path: ${target}`);
    seen.add(target);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, renderPage(page, ctx));
  }
  return seen.size;
}

function main() {
  if (!fs.existsSync(STATIC_DIR)) fs.mkdirSync(STATIC_DIR, { recursive: true });

  const { pages, urlByFile, rootPage, sections, ordered } = collect();

  fs.writeFileSync(OUT_MD, renderMarkdown(rootPage, sections));
  fs.writeFileSync(OUT_FULL, renderFull(rootPage, ordered, { pages, urlByFile }));
  fs.writeFileSync(OUT_JSON, `${JSON.stringify(renderJson(rootPage, sections), null, 2)}\n`);

  console.log(
    `Wrote ${[OUT_MD, OUT_FULL, OUT_JSON].map((f) => path.relative(ROOT, f)).join(', ')} ` +
      `(${sections.length} sections, ${ordered.length} pages).`,
  );

  const outDir = process.argv[2];
  if (outDir) {
    const count = writeMarkdownPages(path.resolve(outDir));
    console.log(`Wrote ${count} markdown pages to ${outDir}.`);
  }
}

module.exports = { writeMarkdownPages };

if (require.main === module) main();
