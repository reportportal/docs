/*
 * Regenerates the reference part of docs/working-with-test-results/MarkdownInReportPortal.mdx
 * from static/files/markdown-support.json.
 *
 * The JSON is a copy of markdownSupport.json from reportportal/service-ui
 * (app/src/components/main/markdown/showcase), where every example is rendered in tests.
 * Copy the new version there, run `node scripts/gen-markdown-support.js`, and add a screenshot
 * docs/working-with-test-results/img/markdown/<feature id>.png for every new feature.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const JSON_PATH = path.join(ROOT, 'static', 'files', 'markdown-support.json');
const PAGE_PATH = path.join(ROOT, 'docs', 'working-with-test-results', 'MarkdownInReportPortal.mdx');
const IMG_DIR = path.join(ROOT, 'docs', 'working-with-test-results', 'img', 'markdown');
const START = '{/* generated:start: do not edit, run node scripts/gen-markdown-support.js */}';
const END = '{/* generated:end */}';

const support = JSON.parse(fs.readFileSync(JSON_PATH, 'utf8'));

// MDX reads < and { in prose as JSX, so tag names and braces outside code go into code spans
const prose = (text) => text.replace(/<[^>]+>|[{}]/g, (match) => `\`${match}\``);
const cell = (text) => prose(text).replace(/\|/g, '\\|').replace(/\n/g, ' ');
// Screenshots are taken at 2x (retina): shown at half their pixel size, the text has the UI's size
const pngSize = (file) => {
  const header = fs.readFileSync(file).subarray(16, 24);
  return { width: header.readUInt32BE(0), height: header.readUInt32BE(4) };
};
const image = (src, alt, file) => {
  const { width, height } = pngSize(file);
  return `<MediaViewer src={require('${src}')} alt="${alt}" width="${Math.round(width / 2)}" height="${Math.round(height / 2)}" />`;
};
const fence = (text) => {
  const longestRun = Math.max(0, ...(text.match(/`+/g) || []).map((run) => run.length));
  return '`'.repeat(Math.max(3, longestRun + 1));
};

const lines = [
  START,
  '',
  '## Quick reference',
  '',
  '| Feature | Result |',
  '|---|---|',
];
support.groups.forEach((group) =>
  group.features.forEach((feature) =>
    lines.push(`| [${cell(feature.title)}](#${feature.id}) | ${support.results[feature.result]} |`),
  ),
);
support.groups.forEach((group) => {
  if (lines[lines.length - 1] !== '') {
    lines.push('');
  }
  lines.push(`## ${prose(group.title)}`, '');
  if (group.about) {
    lines.push(prose(group.about), '');
  }
  group.features.forEach((feature) => {
    const marks = fence(feature.example);
    lines.push(`### ${prose(feature.title)} {#${feature.id}}`, '');
    if (feature.note) {
      lines.push(prose(feature.note), '');
    }
    lines.push(`${marks}markdown`, feature.example, marks, '');
    const file = path.join(IMG_DIR, `${feature.id}.png`);
    if (fs.existsSync(file)) {
      lines.push(
        image(`./img/markdown/${feature.id}.png`, `${feature.title.replace(/"/g, "'")} in the log view`, file),
        '',
      );
    } else {
      console.warn(`no screenshot for ${feature.id}`);
    }
  });
});
lines.push(END);

const page = fs.readFileSync(PAGE_PATH, 'utf8');
const start = page.indexOf(START);
const end = page.indexOf(END);
if (start < 0 || end < 0) {
  throw new Error(`${PAGE_PATH} has no generated block`);
}
fs.writeFileSync(PAGE_PATH, page.slice(0, start) + lines.join('\n') + page.slice(end + END.length));
console.log(`${PAGE_PATH}: ${support.groups.reduce((n, g) => n + g.features.length, 0)} features`);
