import {mentionParts} from './mention_model.js';

const timestamp = new Intl.DateTimeFormat('es-GT', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});

export function messageTime(value) {
    const date = new Date(value);
    return value && Number.isFinite(date.valueOf()) ? timestamp.format(date) : '';
}

export function visibleMessageText(message) {
    return mentionParts(message.body || '', message.mentions || [])
        .map(part => part.mention ? '@' + part.mention.name : part.text).join('');
}

// Mark only the visible message, never its header, links from other cards or attachment data.
export async function copyMessage(text, element) {
    try {
        await navigator.clipboard.writeText(text);
        return true;
    } catch {
        if (!element || element.textContent !== text) return false;
        const selection = window.getSelection();
        if (!selection) return false;
        const range = document.createRange();
        range.selectNodeContents(element);
        selection.removeAllRanges();
        selection.addRange(range);
        try {
            if (document.execCommand?.('copy')) {
                selection.removeAllRanges();
                return true;
            }
        } catch { /* Keep the text selected for Ctrl/Cmd+C or the native menu. */ }
        return false;
    }
}
