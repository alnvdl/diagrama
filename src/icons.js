// This file handles icon directives in the text content of a diagram.
// Icons can be included with !!icon-name!! directive.
import codepoints from "./material-symbols/codepoints.txt";

const iconRegex = /!!([a-z0-9-_]+)!!/i;
const iconCodepoints = new Map(
    codepoints.trim().split(/\r?\n/).filter(Boolean).map(line => {
        const [name, codepoint] = line.trim().split(/\s+/);
        return [name.toLowerCase(), Number.parseInt(codepoint, 16)];
    })
);

export const iconsStylesheet = "./material-symbols/font.css";

// hasIconDirectives checks whether the content has any icon directives.
export function hasIconDirectives(content) {
    return iconRegex.test(content);
}

// withIconElements replaces icon directives with corresponding span elements.
export function withIconElements(content) {
    return content.replace(
        new RegExp(iconRegex.source, "gi"),
        (directive, name) => {
            const codepoint = iconCodepoints.get(name.toLowerCase());
            if (codepoint === undefined) return directive;
            return `<i class="diagram-icon">${String.fromCodePoint(codepoint)}</i>`;
        });
}
