const encoder = new TextEncoder();
export function escapeIcsText(text) {
    return text.replaceAll('\\', '\\\\')
        .replaceAll(',', '\\,')
        .replaceAll(';', '\\;')
        .replace(/\r\n|[\r\n]/g, '\\n');
}
export function foldContentLine(line) {
    if (/[\r\n]/u.test(line))
        throw new Error('A content line cannot contain a raw line break.');
    let folded = '';
    let length = 0;
    for (const character of line) {
        const size = encoder.encode(character).length;
        if (length + size > 75) {
            folded += '\r\n ';
            length = 1;
        }
        folded += character;
        length += size;
    }
    return folded;
}
