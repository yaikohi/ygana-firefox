import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(resolve(process.cwd(), "src/styles/content.css"), "utf-8");
const fogCss = readFileSync(resolve(process.cwd(), "src/styles/fog.css"), "utf-8");

describe("furigana line spacing CSS", () => {
  it("keeps Ygana ruby and readings in native ruby flow", () => {
    const rubyRule = css.match(/(?:^|\n)ruby\.ygana-ruby\s*\{([^}]*)\}/)?.[1] ?? "";
    const rtRule = css.match(/(?:^|\n)ruby\.ygana-ruby rt\s*\{([^}]*)\}/)?.[1] ?? "";
    expect(rubyRule).toMatch(/display:\s*ruby\s*!important/);
    expect(rubyRule).toMatch(/ruby-position:\s*over\s*!important/);
    expect(rubyRule).toMatch(/position:\s*static\s*!important/);
    expect(rtRule).toMatch(/display:\s*ruby-text\s*!important/);
    expect(rtRule).toMatch(/position:\s*static\s*!important/);
    expect(rtRule).toMatch(/inset:\s*auto\s*!important/);
    expect(rtRule).toMatch(
      /margin-block:\s*0 var\(--ygana-reading-clearance,\s*0\.6em\)\s*!important/,
    );
    expect(rtRule).toMatch(/margin-inline:\s*0\s*!important/);
    expect(rtRule).toMatch(/transform:\s*none\s*!important/);
    expect(rtRule).toMatch(/padding-block:\s*0\s*!important/);
    expect(rtRule).toMatch(
      /padding-inline:\s*var\(--ygana-reading-padding-inline,\s*0\.22em\)\s*!important/,
    );
    expect(rtRule).toMatch(/border-radius:\s*var\(--ygana-reading-radius,\s*3px\)/);
    expect(rtRule).toMatch(/font-size:\s*var\(--ygana-reading-size,\s*0\.62em\)\s*!important/);
    expect(rtRule).toMatch(/font-weight:\s*var\(--ygana-reading-weight,\s*600\)\s*!important/);
    expect(rtRule).toMatch(/line-height:\s*1\s*!important/);
    expect(rtRule).toMatch(/white-space:\s*nowrap\s*!important/);
    expect(rtRule).toMatch(/background:\s*var\(--ygana-furigana-background,\s*#fff\)\s*!important/);
    expect(rtRule).toMatch(/color:\s*var\(--ygana-furigana-color,\s*#0052a3\)\s*!important/);
    expect(rtRule).not.toMatch(/position:\s*absolute/);
    expect(rtRule).not.toMatch(/(?:^|;)\s*(?:left|bottom)\s*:/);
  });

  it("hides hover-only readings without removing their space", () => {
    expect(css).toMatch(/html\.ygana-hover-only ruby\.ygana-ruby rt\s*\{[^}]*visibility:\s*hidden/);
    expect(css).not.toMatch(/html\.ygana-hover-only ruby\.ygana-ruby[^{]*\{[^}]*display:\s*none/);
  });

  it("shares the reading style variables with the preview and three-option control", () => {
    const previewRule = fogCss.match(/#preview-reading\s*\{([^}]*)\}/)?.[1] ?? "";
    expect(previewRule).toMatch(/font-size:\s*var\(--ygana-reading-size,\s*0\.62em\)/);
    expect(previewRule).toMatch(/font-weight:\s*var\(--ygana-reading-weight,\s*600\)/);
    expect(previewRule).toMatch(/padding:\s*0 var\(--ygana-reading-padding-inline,\s*0\.22em\)/);
    expect(previewRule).toMatch(/border-radius:\s*var\(--ygana-reading-radius,\s*3px\)/);
    expect(previewRule).toMatch(/margin:\s*0 0 var\(--ygana-reading-clearance,\s*0\.6em\)/);
    expect(fogCss).toMatch(/\.segmented-3\s*\{[^}]*grid-template-columns:\s*repeat\(3,/);
    expect(fogCss).toMatch(/\.segmented-3:has\(\.segment:nth-child\(2\)[^}]*--clear-x:\s*50%/);
  });

  it("underlines hovered and focused words with a dotted underline", () => {
    expect(css).toMatch(
      /ruby\.ygana-ruby:hover,\s*ruby\.ygana-ruby:focus\s*\{[^}]*text-decoration:\s*underline/,
    );
    expect(css).toMatch(
      /ruby\.ygana-ruby:hover,\s*ruby\.ygana-ruby:focus\s*\{[^}]*text-decoration-style:\s*dotted/,
    );
    expect(css).toMatch(
      /ruby\.ygana-ruby:hover,\s*ruby\.ygana-ruby:focus\s*\{[^}]*text-underline-offset:/,
    );
    expect(css).toMatch(
      /span\.ygana-kana:hover,\s*span\.ygana-kana:focus\s*\{[^}]*text-decoration:\s*underline/,
    );
    expect(css).toMatch(
      /span\.ygana-kana:hover,\s*span\.ygana-kana:focus\s*\{[^}]*text-decoration-style:\s*dotted/,
    );
  });
});
