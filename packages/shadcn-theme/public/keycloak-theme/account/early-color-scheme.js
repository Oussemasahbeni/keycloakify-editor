/**
 * This file has been claimed for ownership from @keycloakify/keycloak-account-ui version 260700.0.3.
 * To relinquish ownership and restore this file to its original content, run the following command:
 *
 * $ npx keycloakify own --path "account/early-color-scheme.js" --public --revert
 *
 * early-color-scheme.js is a special file that will be imported in the head automatically by Keycloakify.
 * Note that this file is not loaded in Storybook or when using the Vite DEV server.
 * To test it you can use `NO_DEV_SERVER=true npx keycloakify start-keycloak` (NO_DEV_SERVER is only relevant for Account SPA and Admin themes)
 */

// Copy of src/lib/colorScheme.ts without types or exports, identical to
// public/keycloak-theme/login/early-color-scheme.js. Keep all three manually in sync.
//
// Runs in <head>, after `kcContext` is defined and before the account console bundle,
// so the first paint already uses the right color scheme. It creates
// `window.colorSchemeApi`; React (`ColorSchemeProvider`) then reuses that instance.

{
    /** URL parameter, localStorage key (user's choice) and sessionStorage key (URL override for this tab). */
    const COLOR_SCHEME_KEY = "color-scheme";

    function getAndMaybeInitColorSchemeApi(params) {
        if (window.colorSchemeApi !== undefined) {
            return window.colorSchemeApi;
        }

        const { kcContext } = params;

        let colorScheme = readInitialColorScheme({ kcContext });

        const listeners = new Set();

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

        const colorSchemeApi = {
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
     * follows both the color scheme and the base palette. Call it again whenever
     * either changes: `apply()` above, and `applyThemePreset` for the palette.
     */
    function syncThemeColorMeta() {
        const root = document.documentElement;

        // Empty while the stylesheet isn't loaded yet (the early script runs in <head>):
        // fall back to the default palette's background until the next call.
        const background =
            getComputedStyle(root).getPropertyValue("--background").trim() ||
            (root.classList.contains("dark") ? "#0A0A0A" : "#FFFFFF");

        let meta = document.querySelector('meta[name="theme-color"]');

        if (meta === null) {
            meta = document.createElement("meta");
            meta.name = "theme-color";
            document.head.appendChild(meta);
        }

        meta.content = background;
    }

    function parseColorScheme(value) {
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
    function readInitialColorScheme(params) {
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

    if (typeof kcContext !== "undefined") {
        getAndMaybeInitColorSchemeApi({ kcContext });
    }
}
