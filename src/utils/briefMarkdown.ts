/**
 * Turns the small markdown subset used in leadership briefs into HTML.
 * It handles `## ` headings, `**bold**`, `- ` or `* ` lists and line breaks.
 *
 * The text comes from a model, so it is escaped first. Any HTML in it is
 * shown as text. The only tags in the result are the ones written here.
 */
const HTML_ESCAPES: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
};

export function escapeHtml(text: string): string {
    return text.replace(/[&<>"']/g, (character) => HTML_ESCAPES[character]);
}

const HEADING_STYLE = 'font-size: 1.1em; font-weight: bold; margin-top: 1em; margin-bottom: 0.5em;';
const LIST_STYLE = 'padding-left: 20px; margin-bottom: 1em;';

export function briefMarkdownToHtml(text: string): string {
    if (!text) return '';

    return escapeHtml(text)
        // 1. Headings (## Text -> <h3>Text</h3>)
        .replace(/^## (.*$)/gm, `<h3 style="${HEADING_STYLE}">$1</h3>`)
        // 2. Bold (**Text** -> <strong>Text</strong>)
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        // 3. Lists (blocks of "- Item" or "* Item" lines -> <ul><li>Item</li></ul>)
        .replace(/(?:^|\n)((?:[*-] .*(?:\n|$))+)/g, (_match, listBlock: string) => {
            const items = listBlock
                .trim()
                .split('\n')
                .map((line) => `<li>${line.replace(/^[*-] /, '')}</li>`)
                .join('');
            return `<ul style="${LIST_STYLE}">${items}</ul>`;
        })
        // 4. Remaining line breaks -> <br>, except straight after a block element
        .replace(/\n/g, '<br>')
        .replace(/(<\/h3>|<\/ul>)<br>/g, '$1');
}
