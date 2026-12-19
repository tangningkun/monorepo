// Only serialize the trusted rendered preview; this is not a sanitizer for uploaded SVG.
export function iconSvgSource(svg: SVGSVGElement, attribution: { name: string; url: string }, notice: string) {
    const clone = svg.cloneNode(true);
    if (!(clone instanceof SVGSVGElement)) {
        throw new Error('Icon preview is not an SVG element');
    }
    for (const element of [clone, ...Array.from(clone.querySelectorAll('*'))]) {
        for (const { name } of Array.from(element.attributes)) {
            if (name === 'class' || name === 'style' || name.startsWith('data-v-')) {
                element.removeAttribute(name);
            }
        }
    }
    clone.removeAttribute('aria-hidden');
    clone.removeAttribute('focusable');
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    clone.setAttribute('width', '24');
    clone.setAttribute('height', '24');
    const metadata = clone.ownerDocument.createElementNS('http://www.w3.org/2000/svg', 'metadata');
    metadata.textContent = `${attribution.name}: ${attribution.url}\nSVG dimensions and presentation attributes normalized by Prism Web; original shape data retained.\n\n${notice}`;
    clone.prepend(metadata);
    return new XMLSerializer().serializeToString(clone);
}
