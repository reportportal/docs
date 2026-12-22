import { writeMarkdownPages } from '../../scripts/gen-llms';

// Writes a plain markdown copy of every latest-version page next to its HTML page,
// so that https://reportportal.io/docs/<page path>/index.md serves the page as markdown.
// The copies are generated at build time instead of being committed to the repository.
export default function pluginLlmsMarkdown() {
  return {
    name: 'plugin-llms-markdown',
    async postBuild({ outDir }) {
      const count = writeMarkdownPages(outDir);
      // eslint-disable-next-line no-console
      console.log(`[plugin-llms-markdown] Wrote ${count} markdown pages.`);
    },
  };
}
