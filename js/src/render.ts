/**
 * Pure (DOM-free) notebook-to-HTML renderer.
 *
 * Produces a self-contained HTML document from a notebook (nbformat 4) JSON
 * object. Only outputs already saved in the notebook are rendered; no kernel
 * interaction happens here.
 */
import hljs from 'highlight.js/lib/common';
import { marked } from 'marked';

import { EXPORT_CSS } from './styles';

export interface INotebookCell {
  cell_type?: string;
  source?: string | string[];
  execution_count?: number | null;
  outputs?: IOutput[];
  attachments?: Record<string, Record<string, string | string[]>>;
  metadata?: Record<string, any>;
}

export interface IOutput {
  output_type?: string;
  name?: string;
  text?: string | string[];
  data?: Record<string, unknown>;
  execution_count?: number | null;
  ename?: string;
  evalue?: string;
  traceback?: string[];
  metadata?: Record<string, any>;
}

export interface INotebookContent {
  cells?: INotebookCell[];
  metadata?: Record<string, any>;
}

export interface IRenderOptions {
  /** Document title (usually the notebook file name). */
  title: string;
  /** Map of image reference (as written in markdown) to a data URI. */
  images?: ReadonlyMap<string, string>;
}

const IMAGE_MIMES = ['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/svg+xml'];
const MIME_PRIORITY = [
  'image/png',
  'image/jpeg',
  'image/svg+xml',
  'image/gif',
  'image/webp',
  'text/html',
  'text/markdown',
  'application/json',
  'text/plain'
];

/** Coerce a notebook string-or-string-array field to a single string. */
export function asText(value: string | string[] | undefined | null): string {
  if (value === undefined || value === null) {
    return '';
  }
  return Array.isArray(value) ? value.join('') : String(value);
}

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Remove ANSI escape sequences (colors, cursor movement) from text output. */
export function stripAnsi(text: string): string {
  // eslint-disable-next-line no-control-regex
  return text.replace(/\u001b\[[0-?]*[ -/]*[@-~]/g, '').replace(/\u001b\][^\u0007]*(?:\u0007|\u001b\\)/g, '');
}

/**
 * Collect local image references (relative or root-relative paths) used in
 * markdown cells, so the caller can inline them as data URIs.
 */
export function collectImageRefs(content: INotebookContent): string[] {
  const refs = new Set<string>();
  for (const cell of content.cells ?? []) {
    if (cell.cell_type !== 'markdown') {
      continue;
    }
    const source = asText(cell.source);
    // Markdown syntax: ![alt](path "title")
    const mdImage = /!\[[^\]]*\]\(\s*<?([^)\s>]+)>?(?:\s+(?:"[^"]*"|'[^']*'))?\s*\)/g;
    let match: RegExpExecArray | null;
    while ((match = mdImage.exec(source)) !== null) {
      addRef(refs, match[1]);
    }
    // Raw HTML: <img src="path">
    const htmlImage = /<img\b[^>]*?\bsrc\s*=\s*["']([^"']+)["']/gi;
    while ((match = htmlImage.exec(source)) !== null) {
      addRef(refs, match[1]);
    }
  }
  return Array.from(refs);
}

function addRef(refs: Set<string>, raw: string): void {
  const ref = raw.trim();
  if (!ref || ref.startsWith('#') || ref.startsWith('//')) {
    return;
  }
  // Skip anything with a URI scheme: http:, https:, data:, attachment:, ...
  if (/^[a-z][a-z0-9+.-]*:/i.test(ref)) {
    return;
  }
  refs.add(ref);
}

function languageOf(content: INotebookContent): string {
  const metadata = content.metadata ?? {};
  const name: string =
    metadata.language_info?.name || metadata.kernelspec?.language || 'python';
  const normalized = String(name).toLowerCase();
  const aliases: Record<string, string> = {
    'c++': 'cpp',
    'c#': 'csharp',
    py: 'python',
    python3: 'python',
    sh: 'bash',
    shell: 'bash'
  };
  return aliases[normalized] ?? normalized;
}

function highlightCode(code: string, language: string): string {
  try {
    if (language && hljs.getLanguage(language)) {
      return hljs.highlight(code, { language, ignoreIllegals: true }).value;
    }
    return hljs.highlightAuto(code).value;
  } catch {
    return escapeHtml(code);
  }
}

function renderMarkdown(
  source: string,
  cell: INotebookCell | undefined,
  options: IRenderOptions
): string {
  let html: string;
  try {
    html = marked.parse(source, { async: false, gfm: true }) as string;
  } catch {
    html = `<pre>${escapeHtml(source)}</pre>`;
  }
  return inlineImages(html, cell, options.images);
}

/** Rewrite <img src="..."> tags to point at attachment or inlined data URIs. */
function inlineImages(
  html: string,
  cell: INotebookCell | undefined,
  images: ReadonlyMap<string, string> | undefined
): string {
  return html.replace(/<img\b[^>]*>/gi, tag =>
    tag.replace(
      /(\bsrc\s*=\s*)(["'])(.*?)\2/i,
      (whole: string, prefix: string, quote: string, src: string) => {
        const resolved = resolveImageSrc(src, cell, images);
        if (!resolved) {
          return whole;
        }
        const encoded = resolved.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
        return `${prefix}${quote}${encoded}${quote}`;
      }
    )
  );
}

function resolveImageSrc(
  src: string,
  cell: INotebookCell | undefined,
  images: ReadonlyMap<string, string> | undefined
): string | undefined {
  const candidates = [src];
  try {
    const decoded = decodeURIComponent(src);
    if (decoded !== src) {
      candidates.push(decoded);
    }
  } catch {
    // ignore malformed percent-encoding
  }

  if (src.startsWith('attachment:')) {
    const name = candidates[1] ?? src.slice('attachment:'.length);
    const attachment = cell?.attachments?.[name];
    if (!attachment) {
      return undefined;
    }
    const mime = IMAGE_MIMES.find(candidate => attachment[candidate] !== undefined);
    if (!mime) {
      return undefined;
    }
    return `data:${mime};base64,${asText(attachment[mime] as string | string[]).replace(/\s+/g, '')}`;
  }

  for (const candidate of candidates) {
    const dataUri = images?.get(candidate);
    if (dataUri) {
      return dataUri;
    }
  }
  return undefined;
}

function renderOutputItem(output: IOutput, options: IRenderOptions): string {
  const type = output.output_type ?? '';

  if (type === 'stream') {
    const name = output.name === 'stderr' ? 'stderr' : 'stdout';
    const text = stripAnsi(asText(output.text));
    const cls = name === 'stderr' ? 'is-stderr' : '';
    return outputChild(
      '',
      `<div class="jp-OutputArea-output jp-RenderedText ${cls}" data-mime-type="application/vnd.jupyter.${name}"><pre>${escapeHtml(text)}</pre></div>`
    );
  }

  if (type === 'error') {
    const traceback = (output.traceback ?? []).join('\n') ||
      `${output.ename ?? 'Error'}: ${output.evalue ?? ''}`;
    return outputChild(
      '',
      `<div class="jp-OutputArea-output jp-RenderedText is-error" data-mime-type="application/vnd.jupyter.stderr"><pre>${escapeHtml(stripAnsi(traceback))}</pre></div>`
    );
  }

  if (type === 'execute_result' || type === 'display_data') {
    const data = output.data ?? {};
    const prompt =
      type === 'execute_result' && output.execution_count !== undefined && output.execution_count !== null
        ? `Out&nbsp;[${output.execution_count}]:`
        : '';
    const mime = MIME_PRIORITY.find(candidate => data[candidate] !== undefined);
    if (!mime) {
      const fallback = Object.keys(data).find(key => !key.startsWith('application/vnd.jupyter'));
      if (!fallback) {
        return '';
      }
      return outputChild(prompt, renderPlainJson(data[fallback]));
    }
    const value = data[mime];

    switch (mime) {
      case 'image/png':
      case 'image/jpeg':
      case 'image/gif':
      case 'image/webp': {
        const b64 = asText(value as string | string[]).replace(/\s+/g, '');
        return outputChild(
          prompt,
          `<div class="jp-OutputArea-output" data-mime-type="${mime}"><img src="data:${mime};base64,${b64}" alt="Cell output image"></div>`
        );
      }
      case 'image/svg+xml': {
        const svg = asText(value as string | string[]);
        return outputChild(
          prompt,
          `<div class="jp-OutputArea-output" data-mime-type="${mime}">${svg}</div>`
        );
      }
      case 'text/html': {
        const html = asText(value as string | string[]);
        return outputChild(
          prompt,
          `<div class="jp-OutputArea-output jp-RenderedHTMLCommon" data-mime-type="text/html">${html}</div>`
        );
      }
      case 'text/markdown': {
        const html = renderMarkdown(asText(value as string | string[]), undefined, options);
        return outputChild(
          prompt,
          `<div class="jp-OutputArea-output jp-RenderedMarkdown" data-mime-type="text/markdown">${html}</div>`
        );
      }
      case 'application/json': {
        return outputChild(
          prompt,
          `<div class="jp-OutputArea-output jp-RenderedText" data-mime-type="application/json"><pre>${escapeHtml(JSON.stringify(value, null, 2))}</pre></div>`
        );
      }
      default: {
        const text = stripAnsi(asText(value as string | string[]));
        return outputChild(
          prompt,
          `<div class="jp-OutputArea-output jp-RenderedText" data-mime-type="text/plain"><pre>${escapeHtml(text)}</pre></div>`
        );
      }
    }
  }

  // Unknown output type: ignore rather than break the whole export.
  return '';
}

function renderPlainJson(value: unknown): string {
  const text = typeof value === 'string' ? value : JSON.stringify(value, null, 2);
  return `<div class="jp-OutputArea-output jp-RenderedText" data-mime-type="application/json"><pre>${escapeHtml(text)}</pre></div>`;
}

function outputChild(prompt: string, body: string): string {
  return `<div class="jp-OutputArea-child"><div class="jp-OutputPrompt jp-OutputArea-prompt">${prompt}</div>${body}</div>`;
}

function renderCell(
  cell: INotebookCell,
  language: string,
  options: IRenderOptions
): string {
  const source = asText(cell.source);

  if (cell.cell_type === 'markdown') {
    const body = renderMarkdown(source, cell, options);
    return `<div class="jp-Cell jp-MarkdownCell jp-Notebook-cell"><div class="jp-Cell-inputWrapper"><div class="jp-RenderedHTMLCommon jp-RenderedMarkdown jp-MarkdownOutput">${body}</div></div></div>`;
  }

  if (cell.cell_type === 'code') {
    const count =
      cell.execution_count === undefined || cell.execution_count === null
        ? ' '
        : String(cell.execution_count);
    const highlighted = highlightCode(source, language);
    const langClass = language ? `language-${escapeHtml(language)}` : '';
    const input = `<div class="jp-Cell-inputWrapper"><div class="jp-InputArea jp-Cell-inputArea"><div class="jp-InputPrompt jp-InputArea-prompt">In&nbsp;[${count}]:</div><div class="jp-InputArea-editor"><pre><code class="hljs ${langClass}">${highlighted}</code></pre></div></div></div>`;

    const outputs = cell.outputs ?? [];
    const outputHtml = outputs
      .map(output => renderOutputItem(output, options))
      .filter(Boolean)
      .join('');
    const outputWrapper = outputHtml
      ? `<div class="jp-Cell-outputWrapper"><div class="jp-OutputArea jp-Cell-outputArea">${outputHtml}</div></div>`
      : '';

    return `<div class="jp-Cell jp-CodeCell jp-Notebook-cell">${input}${outputWrapper}</div>`;
  }

  // Raw and unknown cell types are not rendered.
  return '';
}

/** Render a notebook object to a complete, standalone HTML document. */
export function renderNotebook(
  content: INotebookContent,
  options: IRenderOptions
): string {
  const language = languageOf(content);
  const cells = (content.cells ?? [])
    .map(cell => renderCell(cell, language, options))
    .filter(Boolean)
    .join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="generator" content="JupyterLite HTML exporter">
<title>${escapeHtml(options.title)}</title>
<style>${EXPORT_CSS}</style>
<script>
window.MathJax = {
  tex: {
    inlineMath: [['$', '$'], ['\\\\(', '\\\\)']],
    displayMath: [['$$', '$$'], ['\\\\[', '\\\\]']]
  },
  options: {
    skipHtmlTags: ['script', 'noscript', 'style', 'textarea', 'pre', 'code']
  }
};
</script>
<script defer src="https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-mml-chtml.js"></script>
</head>
<body>
<main class="jl-export">
<article class="jp-Notebook">
${cells}
</article>
</main>
</body>
</html>
`;
}
