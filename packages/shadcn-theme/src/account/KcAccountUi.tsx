/**
 * Owned entry point of the account console (see `src/.gitignore`).
 *
 * Unlike the upstream version, this does NOT load PatternFly at all: every page is
 * owned and written with shadcn/ui, and the console shares the login theme's Tailwind
 * entry (`login/index.css`), its color scheme (`ColorSchemeProvider`, `.dark` class) and its
 * `SHADCN_THEME_*` presets.
 */

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { lazy, useEffect, useReducer } from "react";

import "./index.css";

import { ColorSchemeProvider } from "#/components/ColorSchemeProvider";
import { Toaster } from "#/components/ui/toast";
import { useApplyThemePresetFromProperties } from "#/login/theme/applyThemePreset.ts";

import { KeycloakProvider } from "../shared/keycloak-ui-shared";
import { SessionExpirationWarningOverlay } from "../shared/SessionExpirationWarningOverlay";
import { environment } from "./environment";
import { i18n } from "./i18n/i18n";
import { getKcContext } from "./KcContext";
import { Root } from "./root/Root";

const SessionExpired = lazy(() => import("./session-expired/SessionExpired"));

// Not one of the routes of <Root />: it must be accessible when the user is logged out.
const sessionExpiredPathname = `${new URL(environment.baseUrl).pathname}session-expired`;

/** Called at the time of the automatic logout: `location.href` is the page the user was on. */
function getSessionExpiredUrl() {
    const url = new URL(sessionExpiredPathname, location.href);

    url.search = new URLSearchParams({
        returnToUrl: location.href,
        language: i18n.language,
    }).toString();

    return url.href;
}

document.title = "Account Management";

const prI18nInitialized = i18n.init();

/**
 * Reads stay fresh for 30s (instant back-navigation, background revalidation), never retry
 * (Keycloak errors are not transient), and throw into the router's ErrorPage like before.
 */
const queryClient = new QueryClient({
    defaultOptions: { queries: { staleTime: 30_000, retry: false, throwOnError: true } },
});

export default function KcAccountUi() {
    const { kcContext } = getKcContext();
    const [isI18nInitialized, setI18nInitialized] = useReducer(() => true, false);

    useEffect(() => {
        void prI18nInitialized.then(() => setI18nInitialized());
    }, []);

    useEffect(() => {
        const apply = (language: string) => {
            document.documentElement.lang = language;
            document.documentElement.dir = i18n.dir(language);
        };

        apply(kcContext.locale);
        i18n.on("languageChanged", apply);

        return () => {
            i18n.off("languageChanged", apply);
        };
    }, [kcContext.locale]);

    useApplyThemePresetFromProperties(kcContext.properties);

    if (!isI18nInitialized) {
        return null;
    }

    if (location.pathname === sessionExpiredPathname) {
        return (
            <ColorSchemeProvider kcContext={kcContext}>
                <SessionExpired />
            </ColorSchemeProvider>
        );
    }

    return (
        <ColorSchemeProvider kcContext={kcContext}>
            <QueryClientProvider client={queryClient}>
                <KeycloakProvider environment={environment}>
                    <Root />
                    <SessionExpirationWarningOverlay
                        warnUserSecondsBeforeAutoLogout={45}
                        autoLogout_returnToUrl={getSessionExpiredUrl}
                    />
                    <Toaster />
                </KeycloakProvider>
            </QueryClientProvider>
        </ColorSchemeProvider>
    );
}
