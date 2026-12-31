import type { Contents, ServiceManagerPlugin } from '@jupyterlab/services';
import { IContentsManager } from '@jupyterlab/services';
import { INbConvertExporters } from '@jupyterlite/services';

import { HtmlExporter } from './exporter';

/**
 * Plugin registering the HTML notebook exporter.
 *
 * The exporter is registered under the format key `html`, which JupyterLab
 * maps to the "HTML" entry in the "Save and Export Notebook As..." menu.
 */
const plugin: ServiceManagerPlugin<void> = {
  id: 'jupyterlite-html-exporter:plugin',
  autoStart: true,
  requires: [INbConvertExporters],
  optional: [IContentsManager],
  activate: (
    _: null,
    exporters: INbConvertExporters,
    contentsManager: Contents.IManager | null
  ): void => {
    exporters.register(
      'html',
      new HtmlExporter({ contentsManager: contentsManager ?? undefined })
    );
  }
};

export default plugin;
