import { Pipe, PipeTransform, SecurityContext } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import * as katex from 'katex';
import { marked } from 'marked';

/**
 * Renders an article's HTML: first sanitized by Angular (scripts, event handlers and so on are removed),
 * then LaTeX written as $...$ or $$...$$ in the text is typeset with KaTeX. Only text between tags is
 * touched, so attributes and markup are never mangled.
 */
@Pipe({ name: 'articleHtml' })
export class ArticleHtmlPipe implements PipeTransform {

  constructor(private sanitizer: DomSanitizer) {}

  transform(value: string | null | undefined, format?: string | null): SafeHtml {
    if (!value) return '';
    const html = format === 'MARKDOWN' ? this.markdownToHtml(value) : value;
    const clean = this.sanitizer.sanitize(SecurityContext.HTML, html) ?? '';
    const withMath = clean.replace(/(<[^>]*>)|([^<]+)/g, (_m, tag: string, text: string) =>
      tag ? tag : this.renderMath(text));
    return this.sanitizer.bypassSecurityTrustHtml(withMath);
  }

  /**
   * Markdown to HTML. Math is lifted out first, because Markdown would read the _ and * inside
   * $...$ as italics; it goes back in as plain text, where the math step below typesets it.
   * Code spans and blocks are left alone so a $ in code is not taken for math.
   */
  private markdownToHtml(src: string): string {
    const math: string[] = [];
    const lifted = src.replace(/(```[\s\S]*?```|`[^`\n]*`)|\$\$[\s\S]+?\$\$|\$[^$\n]+?\$/g, (m: string, code: string) => {
      if (code) return code;
      math.push(m);
      return `MATHPLACEHOLDER${math.length - 1}END`;
    });
    const html = marked.parse(lifted, { gfm: true, breaks: false, async: false }) as string;
    return html.replace(/MATHPLACEHOLDER(\d+)END/g, (_m: string, i: string) =>
      math[+i].replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'));
  }

  private renderMath(text: string): string {
    return text.replace(/\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g, (_m, display: string, inline: string) => {
      const src = this.decode(display ?? inline);
      try {
        return katex.renderToString(src, { displayMode: display !== undefined, throwOnError: false });
      } catch {
        return _m;
      }
    });
  }

  /** The sanitizer escapes &, < and > inside text; LaTeX needs the real characters back. */
  private decode(s: string): string {
    return s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  }
}
