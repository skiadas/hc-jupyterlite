import type { Contents } from '@jupyterlab/services';
import type { IExporter } from '@jupyterlite/services';

import {
  collectImageRefs,
  INotebookContent,
  renderNotebook
} from './render';

const MIME_BY_EXTENSION: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
  svg: 'image/svg+xml'
};

export interface IHtmlExporterOptions {
  /** Used to inline local images referenced from markdown cells. */
  contentsManager?: Contents.IManager;
}

/**
 * Exporter that renders a notebook's saved content and outputs to a
 * standalone HTML file in the browser.
 */
export class HtmlExporter implements IExporter {
  readonly mimeType = 'text/html';

  constructor(options: IHtmlExporterOptions = {}) {
    this._contentsManager = options.contentsManager;
  }

  async export(model: Contents.IModel, path: string): Promise<void> {
    const content = parseNotebook(model);
    if (!content) {
      throw new Error(`"${path}" is not a valid notebook and cannot be exported.`);
    }

    const images = await this._loadImages(content, path);
    const title = notebookTitle(path, content);
    const html = renderNotebook(content, { title, images });
    triggerDownload(html, 'text/html', htmlFilename(path));
  }

  /** Resolve local markdown image references to data URIs via the contents manager. */
  private async _loadImages(
    content: INotebookContent,
    notebookPath: string
  ): Promise<Map<string, string>> {
    const images = new Map<string, string>();
    if (!this._contentsManager) {
      return images;
    }

    for (const ref of collectImageRefs(content)) {
      const target = resolveRelativePath(notebookPath, ref);
      if (!target) {
        continue;
      }
      try {
        const file = await this._contentsManager.get(target, {
          content: true,
          format: 'base64',
          type: 'file'
        });
        if (typeof file.content !== 'string' || !file.content) {
          continue;
        }
        const mime = file.mimetype || mimeFromPath(target);
        const dataUri = `data:${mime};base64,${file.content.replace(/\s+/g, '')}`;
        images.set(ref, dataUri);
        try {
          images.set(decodeURIComponent(ref), dataUri);
        } catch {
          // keep the original key only
        }
      } catch {
        // Unresolvable image: leave the original relative reference in place.
      }
    }
    return images;
  }

  private _contentsManager: Contents.IManager | undefined;
}

function parseNotebook(model: Contents.IModel): INotebookContent | null {
  let content: unknown = model.content;
  if (typeof content === 'string') {
    try {
      content = JSON.parse(content);
    } catch {
      return null;
    }
  }
  if (!content || typeof content !== 'object') {
    return null;
  }
  const notebook = content as INotebookContent;
  if (!Array.isArray(notebook.cells)) {
    return null;
  }
  return notebook;
}

function notebookTitle(path: string, content: INotebookContent): string {
  const metadataTitle = content.metadata?.title;
  if (typeof metadataTitle === 'string' && metadataTitle.trim()) {
    return metadataTitle;
  }
  return basename(path).replace(/\.ipynb$/i, '') || 'Notebook';
}

function basename(path: string): string {
  return path.split('/').pop() || '';
}

function htmlFilename(path: string): string {
  const name = basename(path).replace(/\.ipynb$/i, '');
  return `${name || 'notebook'}.html`;
}

function mimeFromPath(path: string): string {
  const ext = path.split('.').pop()?.toLowerCase() ?? '';
  return MIME_BY_EXTENSION[ext] || 'application/octet-stream';
}

/** Resolve a markdown image reference against the notebook's folder. */
function resolveRelativePath(notebookPath: string, ref: string): string {
  let clean = ref.trim();
  try {
    clean = decodeURIComponent(clean);
  } catch {
    // keep as-is
  }
  clean = clean.replace(/[?#].*$/, '');
  if (!clean) {
    return '';
  }
  if (clean.startsWith('/')) {
    return clean.replace(/^\/+/, '');
  }
  const dir = notebookPath.includes('/')
    ? notebookPath.slice(0, notebookPath.lastIndexOf('/') + 1)
    : '';
  const segments = (dir + clean).split('/');
  const resolved: string[] = [];
  for (const segment of segments) {
    if (!segment || segment === '.') {
      continue;
    }
    if (segment === '..') {
      resolved.pop();
      continue;
    }
    resolved.push(segment);
  }
  return resolved.join('/');
}

function triggerDownload(content: string, mimeType: string, filename: string): void {
  const blob = new Blob([content], { type: `${mimeType};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const element = document.createElement('a');
  element.href = url;
  element.download = filename;
  element.style.display = 'none';
  document.body.appendChild(element);
  element.click();
  document.body.removeChild(element);
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
