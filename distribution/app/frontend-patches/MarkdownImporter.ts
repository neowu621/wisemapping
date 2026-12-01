/*
 *    Copyright [2007-2025] [wisemapping]
 *
 *   Licensed under WiseMapping Public License, Version 1.0 (the "License").
 *   It is basically the Apache License, Version 2.0 (the "License") plus the
 *   "powered by wisemapping" text requirement on every single page;
 *   you may not use this file except in compliance with the License.
 *   You may obtain a copy of the license at
 *
 *       https://github.com/wisemapping/wisemapping-open-source/blob/main/LICENSE.md
 *
 *   Unless required by applicable law or agreed to in writing, software
 *   distributed under the License is distributed on an "AS IS" BASIS,
 *   WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 *   See the License for the specific language governing permissions and
 *   limitations under the License.
 */

import Importer from './Importer';
import ImportError from './ImportError';
import OPMLImporter from './OPMLImporter';

type Outline = { text: string; note: string[]; children: Outline[] };

/**
 * Imports a Markdown document: headings (#, ##, ...) and nested list items (-, *, +, 1.) become
 * topics, and plain paragraphs become the note of the topic above them. The outline is handed to
 * the OPML importer.
 */
class MarkdownImporter extends Importer {
  private readonly markdown: string;

  constructor(markdown: string) {
    super();
    this.markdown = markdown;
  }

  import(nameMap: string, description?: string): Promise<string> {
    let roots: Outline[];
    try {
      roots = MarkdownImporter.parse(this.markdown);
    } catch (error) {
      return Promise.reject(ImportError.from(error, 'Markdown'));
    }
    if (roots.length === 0) {
      return Promise.reject(
        new ImportError('The Markdown file has no headings or list items to turn into topics.'),
      );
    }
    return new OPMLImporter(MarkdownImporter.toOpml(nameMap, roots)).import(nameMap, description);
  }

  static parse(markdown: string): Outline[] {
    const root: Outline = { text: '', note: [], children: [] };
    // The open headings, by level (index 0 is the document itself).
    const headings: Outline[] = [root];
    // The open list items under the current heading, with their indentation.
    let list: { indent: number; node: Outline }[] = [];
    let last: Outline | undefined;
    let inFence = false;

    const currentHeading = (): Outline => {
      for (let i = headings.length - 1; i >= 0; i -= 1) {
        if (headings[i]) return headings[i];
      }
      return root;
    };

    for (const rawLine of markdown.replace(/\r\n?/g, '\n').split('\n')) {
      const line = rawLine.replace(/\t/g, '    ');
      if (/^\s*(```|~~~)/.test(line)) {
        inFence = !inFence;
        continue;
      }
      if (inFence) {
        if (last) last.note.push(line);
        continue;
      }

      const heading = line.match(/^\s{0,3}(#{1,6})\s+(.*?)\s*#*\s*$/);
      if (heading) {
        const level = heading[1].length;
        const node: Outline = { text: MarkdownImporter.inline(heading[2]), note: [], children: [] };
        headings.length = level;
        const parent = currentHeading();
        parent.children.push(node);
        headings[level] = node;
        list = [];
        last = node;
        continue;
      }

      const item = line.match(/^(\s*)(?:[-*+]|\d+[.)])\s+(?:\[[ xX]\]\s+)?(.*)$/);
      if (item) {
        const indent = item[1].length;
        const node: Outline = { text: MarkdownImporter.inline(item[2]), note: [], children: [] };
        while (list.length > 0 && list[list.length - 1].indent >= indent) list.pop();
        const parent = list.length > 0 ? list[list.length - 1].node : currentHeading();
        parent.children.push(node);
        list.push({ indent, node });
        last = node;
        continue;
      }

      const text = line.trim();
      if (text === '' || /^(-{3,}|\*{3,}|_{3,})$/.test(text)) continue;
      // A paragraph: the note of the topic above it, or a topic of its own at the top.
      if (last) {
        last.note.push(MarkdownImporter.inline(text));
      } else {
        const node: Outline = { text: MarkdownImporter.inline(text), note: [], children: [] };
        root.children.push(node);
        last = node;
      }
    }
    return root.children;
  }

  /** Removes inline Markdown: emphasis, code, links and images keep only their text. */
  static inline(text: string): string {
    return text
      .replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1')
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
      .replace(/(\*\*|__)(.+?)\1/g, '$2')
      .replace(/(\*|_)(.+?)\1/g, '$2')
      .replace(/~~(.+?)~~/g, '$1')
      .replace(/`([^`]+)`/g, '$1')
      .trim();
  }

  private static escape(text: string): string {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/\n/g, '&#10;');
  }

  static toOpml(title: string, roots: Outline[]): string {
    const outline = (node: Outline): string => {
      const note = node.note.length > 0 ? ` _note="${MarkdownImporter.escape(node.note.join('\n'))}"` : '';
      const children = node.children.map(outline).join('');
      return `<outline text="${MarkdownImporter.escape(node.text || '-')}"${note}>${children}</outline>`;
    };
    return `<?xml version="1.0" encoding="UTF-8"?><opml version="2.0"><head><title>${MarkdownImporter.escape(
      title,
    )}</title></head><body>${roots.map(outline).join('')}</body></opml>`;
  }
}

export default MarkdownImporter;
