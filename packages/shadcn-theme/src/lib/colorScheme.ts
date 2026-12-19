// Keep this implementation manually in sync with its copies without types or exports:
// public/keycloak-theme/login/early-color-scheme.js and
// public/keycloak-theme/account/early-color-scheme.js.
//
// One color scheme API per page, stored on `window`. Whoever runs first creates it:
// the early script in <head> on real Keycloak pages (so the first paint is already
// right), or React where that script isn't loaded (Storybook, Vite dev server, the
// editor preview). Everyone else reuses the same instance.

export type KcContextLike = {
    darkMode?: boolean;
};

export type ColorScheme = "light" | "dark" | "system";

export type ColorSchemeApi = {
    getColorScheme: () => ColorScheme;
    setColorScheme: (colorScheme: ColorScheme) => void;
    /** Calls `listener` whenever the color scheme changes. Returns the unsubscribe function. */
    subscribe: (listener: () => void) => () => void;
};

declare global {
    interface Window {
        colorSchemeApi: ColorSchemeApi | undefined;
    }
}

/** URL parameter, localStorage key (user's choice) and sessionStorage key (URL override for this tab). */
export const COLOR_SCHEME_KEY = "color-scheme";

export function getAndMaybeInitColorSchemeApi(params: { kcContext: KcContextLike }): ColorSchemeApi {
    if (window.colorSchemeApi !== undefined) {
        return window.colorSchemeApi;
    }

    const { kcContext } = params;

    let colorScheme = readInitialColorScheme({ kcContext });

    const listeners = new Set<() => void>();

    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");

    const apply = () => {
        const isDark = colorScheme === "system" ? mediaQuery.matches : colorScheme === "dark";

        const root = document.documentElement;
        root.style.colorScheme = isDark ? "dark" : "light";
        root.classList.toggle("dark", isDark);
        root.classList.toggle("light", !isDark);

        syncThemeColorMeta();
    };

    apply();

    // "system" follows the OS live. The chosen scheme doesn't change, only how it
    // resolves, so listeners aren't notified.
    mediaQuery.addEventListener("change", () => {
        if (colorScheme === "system") apply();
    });

    const colorSchemeApi: ColorSchemeApi = {
        getColorScheme: () => colorScheme,
        setColorScheme: next => {
            colorScheme = next;
            localStorage.setItem(COLOR_SCHEME_KEY, next);
            // The user picked explicitly: drop any URL override saved for this tab.
            sessionStorage.removeItem(COLOR_SCHEME_KEY);
            apply();
            listeners.forEach(listener => listener());
        },
        subscribe: listener => {
            listeners.add(listener);
            return () => {
                listeners.delete(listener);
            };
        },
    };

    window.colorSchemeApi = colorSchemeApi;

    return colorSchemeApi;
}

/**
 * Points `<meta name="theme-color">` (the browser toolbar tint on mobile and in
 * installed web apps) at the page background as it currently resolves, so it
 * follows both the color scheme and the base palette.
 */
export function syncThemeColorMeta(): void {
    const root = document.documentElement;

    // Empty while the stylesheet isn't loaded yet (the early script runs in <head>):
    // fall back to the default palette's background until the next call.
    const background =
        getComputedStyle(root).getPropertyValue("--background").trim() ||
        (root.classList.contains("dark") ? "#0A0A0A" : "#FFFFFF");

    let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');

    if (meta === null) {
        meta = document.createElement("meta");
        meta.name = "theme-color";
        document.head.appendChild(meta);
    }

    meta.content = background;
}

function parseColorScheme(value: string | null): ColorScheme | undefined {
    switch (value) {
        case "light":
        case "dark":
        case "system":
            return value;
        default:
            return undefined;
    }
}

/** Precedence: realm policy → URL → URL override saved for this tab → user's choice → system. */
function readInitialColorScheme(params: { kcContext: KcContextLike }): ColorScheme {
    const { kcContext } = params;

    // Admin Console → Realm Settings → Themes → Dark Mode = off. Not saved anywhere:
    // localStorage is shared by every realm on this Keycloak host.
    if (kcContext.darkMode === false) {
        return "light";
    }

    from_url: {
        const url = new URL(window.location.href);
        const value = parseColorScheme(url.searchParams.get(COLOR_SCHEME_KEY));

        if (url.searchParams.has(COLOR_SCHEME_KEY)) {
            url.searchParams.delete(COLOR_SCHEME_KEY);
            window.history.replaceState(window.history.state, "", url.toString());
        }

        if (value === undefined) {
            break from_url;
        }

        // Lasts for this tab (the rest of the login flow), not as the user's preference.
        sessionStorage.setItem(COLOR_SCHEME_KEY, value);

        return value;
    }

    return (
        parseColorScheme(sessionStorage.getItem(COLOR_SCHEME_KEY)) ??
        parseColorScheme(localStorage.getItem(COLOR_SCHEME_KEY)) ??
        "system"
    );
}
