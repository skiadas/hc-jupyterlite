/**
 * Standalone stylesheet embedded into every exported HTML notebook.
 *
 * Class names follow the JupyterLab / nbconvert conventions so the exported
 * document is familiar and can be styled further if needed.
 */
export const EXPORT_CSS = `
:root {
  --jl-fg: #1f2328;
  --jl-muted: #656d76;
  --jl-border: #d0d7de;
  --jl-bg-subtle: #f6f8fa;
  --jl-code-bg: #f6f8fa;
  --jl-accent: #0969da;
  --jl-error: #b42318;
}
* { box-sizing: border-box; }
html { -webkit-text-size-adjust: 100%; }
body {
  margin: 0;
  padding: 2rem 1.5rem 4rem;
  color: var(--jl-fg);
  background: #ffffff;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans", Helvetica, Arial, sans-serif, "Apple Color Emoji", "Segoe UI Emoji";
  font-size: 15px;
  line-height: 1.55;
}
main.jl-export {
  max-width: 1000px;
  margin: 0 auto;
}
.jp-Notebook {
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
}
.jp-Cell {
  min-width: 0;
}
/* Markdown cells */
.jp-MarkdownCell .jp-RenderedMarkdown {
  overflow-wrap: break-word;
}
.jp-RenderedMarkdown > :first-child { margin-top: 0; }
.jp-RenderedMarkdown > :last-child { margin-bottom: 0; }
.jp-RenderedMarkdown h1,
.jp-RenderedMarkdown h2,
.jp-RenderedMarkdown h3,
.jp-RenderedMarkdown h4 {
  margin: 1.2em 0 0.5em;
  line-height: 1.25;
  font-weight: 600;
}
.jp-RenderedMarkdown h1 { font-size: 1.8em; border-bottom: 1px solid var(--jl-border); padding-bottom: 0.3em; }
.jp-RenderedMarkdown h2 { font-size: 1.45em; border-bottom: 1px solid var(--jl-border); padding-bottom: 0.25em; }
.jp-RenderedMarkdown h3 { font-size: 1.2em; }
.jp-RenderedMarkdown h4 { font-size: 1.05em; }
.jp-RenderedMarkdown p { margin: 0.6em 0; }
.jp-RenderedMarkdown ul,
.jp-RenderedMarkdown ol { padding-left: 1.8em; margin: 0.6em 0; }
.jp-RenderedMarkdown li + li { margin-top: 0.2em; }
.jp-RenderedMarkdown a { color: var(--jl-accent); }
.jp-RenderedMarkdown blockquote {
  margin: 0.8em 0;
  padding: 0.1em 1em;
  color: var(--jl-muted);
  border-left: 4px solid var(--jl-border);
}
.jp-RenderedMarkdown code {
  font-family: ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace;
  font-size: 0.88em;
  background: var(--jl-bg-subtle);
  padding: 0.15em 0.35em;
  border-radius: 4px;
}
.jp-RenderedMarkdown pre {
  background: var(--jl-bg-subtle);
  border: 1px solid var(--jl-border);
  border-radius: 6px;
  padding: 0.8rem 1rem;
  overflow: auto;
  line-height: 1.45;
}
.jp-RenderedMarkdown pre code {
  background: transparent;
  padding: 0;
  font-size: 0.85em;
  white-space: pre;
}
.jp-RenderedMarkdown img { max-width: 100%; height: auto; }
.jp-RenderedMarkdown hr { border: 0; border-top: 1px solid var(--jl-border); margin: 1.2em 0; }
.jp-RenderedMarkdown table {
  border-collapse: collapse;
  margin: 0.8em 0;
  display: block;
  max-width: 100%;
  overflow-x: auto;
}
.jp-RenderedMarkdown th,
.jp-RenderedMarkdown td {
  border: 1px solid var(--jl-border);
  padding: 0.35rem 0.75rem;
}
.jp-RenderedMarkdown th { background: var(--jl-bg-subtle); font-weight: 600; }
/* Code cells */
.jp-Cell-inputArea,
.jp-OutputArea-child {
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
  min-width: 0;
}
.jp-InputPrompt,
.jp-OutputPrompt {
  flex: 0 0 4.5rem;
  width: 4.5rem;
  padding-top: 0.45rem;
  text-align: right;
  color: var(--jl-muted);
  font-family: ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace;
  font-size: 0.78rem;
  line-height: 1.4;
  white-space: nowrap;
  user-select: none;
}
.jp-InputArea-editor {
  flex: 1 1 auto;
  min-width: 0;
  background: var(--jl-code-bg);
  border: 1px solid var(--jl-border);
  border-radius: 6px;
  overflow: hidden;
}
.jp-InputArea-editor pre {
  margin: 0;
  padding: 0.6rem 0.85rem;
  overflow-x: auto;
  font-family: ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace;
  font-size: 0.84rem;
  line-height: 1.45;
  tab-size: 4;
}
.jp-InputArea-editor code {
  font-family: inherit;
  background: transparent;
  padding: 0;
  white-space: pre;
}
.jp-Cell-outputWrapper {
  margin-top: 0.45rem;
}
.jp-OutputArea-child {
  padding: 0.15rem 0;
}
.jp-OutputArea-output {
  flex: 1 1 auto;
  min-width: 0;
  padding: 0.35rem 0.6rem;
  font-family: ui-monospace, SFMono-Regular, "SF Mono", Menlo, Consolas, "Liberation Mono", monospace;
  font-size: 0.82rem;
  line-height: 1.45;
  overflow-x: auto;
}
.jp-OutputArea-output pre {
  margin: 0;
  font-family: inherit;
  font-size: inherit;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.jp-OutputArea-output.is-stderr {
  color: #6e4b00;
  background: #fff8e5;
  border-left: 3px solid #d4a72c;
  border-radius: 0 4px 4px 0;
}
.jp-OutputArea-output.is-error {
  color: var(--jl-error);
  background: #fff1f0;
  border-left: 3px solid var(--jl-error);
  border-radius: 0 4px 4px 0;
}
.jp-OutputArea-output img {
  max-width: 100%;
  height: auto;
  display: block;
}
/* Rich HTML outputs (pandas tables, plotly, etc.) */
.jp-OutputArea-output[data-mime-type="text/html"] {
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans", Helvetica, Arial, sans-serif;
  overflow-x: auto;
}
.jp-OutputArea-output[data-mime-type="text/html"] table {
  border-collapse: collapse;
  margin: 0.2rem 0;
}
.jp-OutputArea-output[data-mime-type="text/html"] th,
.jp-OutputArea-output[data-mime-type="text/html"] td {
  border: 1px solid var(--jl-border);
  padding: 0.3rem 0.6rem;
  text-align: right;
  font-size: 0.82rem;
}
.jp-OutputArea-output[data-mime-type="text/html"] th { background: var(--jl-bg-subtle); }
.jp-OutputArea-output[data-mime-type="text/html"] tr:nth-child(even) td { background: #fbfcfd; }
.jp-OutputArea-output[data-mime-type="text/html"] img,
.jp-OutputArea-output[data-mime-type="text/html"] svg {
  max-width: 100%;
  height: auto;
}
.jp-OutputArea-output[data-mime-type="image/svg+xml"] svg {
  max-width: 100%;
  height: auto;
}
.jp-OutputArea-output[data-mime-type="text/markdown"] {
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans", Helvetica, Arial, sans-serif;
}
/* Syntax highlighting (github-light inspired) */
.hljs-comment,
.hljs-quote { color: #6e7781; font-style: italic; }
.hljs-keyword,
.hljs-selector-tag,
.hljs-subst { color: #cf222e; }
.hljs-string,
.hljs-doctag { color: #0a3069; }
.hljs-number,
.hljs-literal,
.hljs-variable,
.hljs-template-variable,
.hljs-tag .hljs-attr { color: #0550ae; }
.hljs-title,
.hljs-section,
.hljs-selector-id,
.hljs-title.function_ { color: #8250df; }
.hljs-type,
.hljs-class .hljs-title,
.hljs-title.class_ { color: #953800; }
.hljs-built_in,
.hljs-builtin-name { color: #0550ae; }
.hljs-attr,
.hljs-attribute,
.hljs-meta { color: #0550ae; }
.hljs-symbol,
.hljs-bullet,
.hljs-link { color: #0a3069; }
.hljs-params { color: #1f2328; }
.hljs-emphasis { font-style: italic; }
.hljs-strong { font-weight: 600; }
.hljs-addition { color: #116329; background: #dafbe1; }
.hljs-deletion { color: #82071e; background: #ffebe9; }
@media print {
  body { padding: 0; font-size: 12px; }
  .jp-InputArea-editor pre,
  .jp-OutputArea-output pre { white-space: pre-wrap; }
  .jp-Cell { break-inside: avoid; }
}
`;
