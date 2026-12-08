import type { IconDefinition } from "@fortawesome/free-solid-svg-icons";

/*
 * A Font Awesome icon as plain inline SVG.
 *
 * The icon packages are only data: a viewBox size and a path. Drawing them
 * through @fortawesome/react-fontawesome pulled its runtime and
 * fontawesome-svg-core into every page, 99 KB of JavaScript (26 KB gzipped) to
 * render a dozen icons, and made each icon a client-side concern. This renders
 * the same markup FontAwesomeIcon produced, so the existing styles still apply,
 * and works in server components, where most of the icons are.
 *
 * Decorative only (aria-hidden), as every icon here sits beside visible text or
 * inside a labelled control.
 */
const Icon = ({ icon }: { icon: IconDefinition }) => {
    const [width, height, , , path] = icon.icon;
    return (
        <svg
            data-prefix={icon.prefix}
            data-icon={icon.iconName}
            className={`svg-inline--fa fa-${icon.iconName}`}
            role="img"
            viewBox={`0 0 ${width} ${height}`}
            aria-hidden="true"
        >
            <path fill="currentColor" d={Array.isArray(path) ? path.join(" ") : path} />
        </svg>
    );
};

export default Icon;
