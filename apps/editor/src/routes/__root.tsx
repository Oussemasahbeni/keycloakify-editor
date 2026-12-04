import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { HeadContent, ScriptOnce, Scripts, createRootRoute, useRouterState } from "@tanstack/react-router";

import { DefaultCatchBoundary } from "#/components/DefaultCatchBoundary";
import { LoadingScreen } from "#/components/loading-screen";
import { NotFound } from "#/components/not-found";
import { ThemeProvider } from "#/components/theme-provider";
import { Toaster } from "#/components/ui/toast";
import { TooltipProvider } from "#/components/ui/tooltip";
import { previewColorSchemeScript } from "#/features/editor/shared/model/preview-color-scheme.ts";
import { seo } from "#/lib/seo";
import { useOidc } from "#/oidc.ts";

import appCss from "../styles.css?url";

const queryClient = new QueryClient();

export const Route = createRootRoute({
    head: () => ({
        meta: [
            {
                charSet: "utf-8",
            },
            {
                name: "viewport",
                content: "width=device-width, initial-scale=1",
            },
            ...seo({
                title: "Keycloakify Editor — Visually customize Keycloak login themes",
                description:
                    "A visual editor for Keycloak login themes. Customize colors, fonts, radius, and layout, preview every login page live, and export a deploy-ready theme.",
                keywords:
                    "Keycloak, Keycloak theme, Keycloakify, login theme, theme editor, shadcn/ui, Tailwind CSS, OIDC, SSO",
                image: "/images/editor-preview-white.png",
            }),
        ],
        links: [
            {
                rel: "stylesheet",
                href: appCss,
            },
            {
                rel: "apple-touch-icon",
                sizes: "180x180",
                href: "/apple-touch-icon.png",
            },
            {
                rel: "icon",
                type: "image/png",
                sizes: "32x32",
                href: "/favicon-32x32.png",
            },
            {
                rel: "icon",
                type: "image/png",
                sizes: "16x16",
                href: "/favicon-16x16.png",
            },
            { rel: "manifest", href: "/site.webmanifest" },
            { rel: "icon", href: "/favicon.ico" },
        ],
    }),
    errorComponent: DefaultCatchBoundary,
    notFoundComponent: () => <NotFound />,
    shellComponent: RootDocument,
    // Every page needs the signed-in user, so only the shell is server-rendered.
    ssr: false,
});

function RootDocument({ children }: { children: React.ReactNode }) {
    // `/preview/login-theme` and `/preview/account-theme` are isolated documents: they theme
    // themselves through the theme's own color scheme API and take their scheme
    // from the editor. The editor-chrome ThemeProvider below (storageKey "theme")
    // must NOT wrap them — being the outermost provider its blocking ScriptOnce +
    // mount effect stamp `.dark` from the editor's chrome scheme and win,
    // overriding the preview's scheme. They get `previewColorSchemeScript` instead.
    const isPreview = useRouterState({
        select: state => state.location.pathname.startsWith("/preview"),
    });
    // Pages render once oidc-spa has restored the session (auto-login redirects otherwise),
    // so below this point `useOidc({ assert: "ready" })` always holds.
    const { isOidcReady } = useOidc();

    return (
        <html lang="en" suppressHydrationWarning>
            <head>
                <HeadContent />
            </head>
            <body>
                {isPreview ? (
                    <>
                        <ScriptOnce>{previewColorSchemeScript}</ScriptOnce>
                        {isOidcReady && children}
                    </>
                ) : (
                    <ThemeProvider defaultTheme="system" storageKey="theme">
                        <TooltipProvider>
                            <QueryClientProvider client={queryClient}>
                                {isOidcReady ? children : <LoadingScreen />}
                            </QueryClientProvider>
                        </TooltipProvider>
                        <Toaster />
                    </ThemeProvider>
                )}
                <Scripts />
            </body>
        </html>
    );
}
