// This file handles icon directives in the text content of a diagram.
// Icons can be included with !!icon-name!! directive.
import icons from "./material-symbols/icons.json";

const iconRegex = /!!([a-z0-9-_]+)!!/i;

export function setIcon(icon, name) {
    const iconData = icons.icons[name];
    if (!iconData) {
        console.error(`Icon not found: ${name}`);
        return;
    }
    icon.setAttribute("viewBox", `0 ${icons.top} ${icons.width} ${icons.height}`);
    icon.innerHTML = iconData.body;
    icon.dataset.icon = name;
}

export function createIcon(name, icon) {
    icon.classList.add("app-icon");
    icon.setAttribute("aria-hidden", "true");
    setIcon(icon, name);
    return icon;
}

export function initializeAppIcons(elements) {
    elements.forEach(icon => setIcon(icon, icon.dataset.icon));
}

// withIconElements replaces icon directives with corresponding Mermaid icons.
export function withIconElements(content) {
    return content.replace(new RegExp(iconRegex.source, "gi"), (directive, name) => {
        const icon = name.toLowerCase();
        return Object.hasOwn(icons.icons, icon) ? `fa:fa-${icon}` : directive;
    });
}
