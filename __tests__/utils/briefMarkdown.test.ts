import { describe, it, expect } from 'vitest';
import { briefMarkdownToHtml, escapeHtml } from '../../src/utils/briefMarkdown';

const HEADING = '<h3 style="font-size: 1.1em; font-weight: bold; margin-top: 1em; margin-bottom: 0.5em;">';
const LIST = '<ul style="padding-left: 20px; margin-bottom: 1em;">';

/** Removes the tags the converter is allowed to write. Anything left that looks like a tag came from the input. */
function withoutAllowedTags(html: string): string {
    return html.replace(/<h3 style="[^"<>]*">|<\/h3>|<strong>|<\/strong>|<ul style="[^"<>]*">|<\/ul>|<li>|<\/li>|<br>/g, '');
}

describe('briefMarkdownToHtml: formatting it already did', () => {
    it('returns an empty string for empty text', () => {
        expect(briefMarkdownToHtml('')).toBe('');
    });

    it('turns a heading, bold text, a list and line breaks into HTML', () => {
        const input = '## Roadmap review\n\n**Summary**\nWe ship variant B.\n\n**Decisions**\n- Onboarding first\n- Search moves to Q2\n\nThanks,\nSam';
        expect(briefMarkdownToHtml(input)).toBe(
            `${HEADING}Roadmap review</h3><br><strong>Summary</strong><br>We ship variant B.<br><br><strong>Decisions</strong>` +
            `${LIST}<li>Onboarding first</li><li>Search moves to Q2</li></ul>Thanks,<br>Sam`,
        );
    });

    it('accepts star bullets as well as dash bullets', () => {
        expect(briefMarkdownToHtml('* one\n* two')).toBe(`${LIST}<li>one</li><li>two</li></ul>`);
    });

    it('leaves plain text with no markdown as it is', () => {
        expect(briefMarkdownToHtml('Just one line.')).toBe('Just one line.');
    });
});

describe('briefMarkdownToHtml: HTML in the text is shown as text', () => {
    const attacks = [
        '<img src=x onerror=alert(1)>',
        '<script>alert(1)</script>',
        '## <svg onload=alert(1)>',
        '**<a href="javascript:alert(1)">click</a>**',
        '- <iframe src="https://example.com"></iframe>\n- ok',
        'before\n<style>body{display:none}</style>\nafter',
        '"><img src=x onerror=alert(1)>',
    ];

    it.each(attacks)('writes no tag of its own for: %s', (attack) => {
        const html = briefMarkdownToHtml(attack);
        expect(withoutAllowedTags(html)).not.toMatch(/[<>]/);
    });

    it('keeps the characters readable by escaping them', () => {
        expect(briefMarkdownToHtml('<b>bold?</b> & "quotes"')).toBe('&lt;b&gt;bold?&lt;/b&gt; &amp; &quot;quotes&quot;');
        expect(briefMarkdownToHtml("R&D can't slip")).toBe('R&amp;D can&#39;t slip');
    });

    it('still formats markdown that sits around escaped text', () => {
        expect(briefMarkdownToHtml('**a < b**\n- x > y')).toBe(`<strong>a &lt; b</strong>${LIST}<li>x &gt; y</li></ul>`);
    });

    it('does not turn an already escaped entity back into a tag', () => {
        expect(briefMarkdownToHtml('&lt;script&gt;')).toBe('&amp;lt;script&amp;gt;');
    });
});

describe('escapeHtml', () => {
    it('escapes the five characters that matter in HTML', () => {
        expect(escapeHtml(`&<>"'`)).toBe('&amp;&lt;&gt;&quot;&#39;');
    });
});
