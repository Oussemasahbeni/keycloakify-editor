# Changelog

## 250005.0.0 — unreleased

Upgrading from `250004.0.x`. This is a major release: `^250004` ranges won't pick it up, so you upgrade when you choose to. The first number no longer matches `@keycloakify/login-ui`; compatibility is declared by the `@keycloakify/login-ui` peer dependency (`~250004.8.2`). The theme now lives in a monorepo next to a visual editor. Its file layout, import paths and environment variables have changed, and its UI primitives moved from Radix UI to Base UI. **Read the breaking changes before you upgrade.** If you deploy the prebuilt JAR, only the [environment variable changes](#environment-variables-renamed) apply to you.

### Breaking changes

#### Environment variables renamed

If you set these in your Keycloak deployment (environment variables or `theme.properties`), rename them. An old name is silently ignored, and the default is used instead.

| Before (`250004.0.x`)                       | Now                                               | Notes                                                                                      |
| ------------------------------------------- | ------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `SHADCN_THEME_PRESET`                       | `SHADCN_THEME_PRIMARY`                            | Same values.                                                                               |
| `SHADCN_THEME_LOGO_WHITE_URL`               | `SHADCN_THEME_LOGO_URL`                           | The light-mode logo. `SHADCN_THEME_LOGO_DARK_URL` is unchanged and still falls back to it. |
| `SHADCN_THEME_SIDE_IMAGE_URL`               | `SHADCN_THEME_ASIDE_IMAGE_URL`                    | Used by the `image-aside` layout.                                                          |
| `SHADCN_THEME_PLACEHOLDER` (default `true`) | `SHADCN_THEME_SHOW_PLACEHOLDER` (default `false`) | **The default changed.** Set it to `true` to keep input placeholders.                      |

`SHADCN_THEME_LAYOUT`, `SHADCN_THEME_BASE`, `SHADCN_THEME_RADIUS` and `SHADCN_THEME_FONT` are unchanged.

#### Minimum versions

- `keycloakify` **11.16.8** or later. The login theme's parent is now `base`, which is required for Keycloak 27. 11.16.8 also stops the login page from revealing whether an account exists.
- `@keycloakify/login-ui` **~250004.8.2**.
- **JAR only:** the account console theme supports Keycloak **26.5 to 26.8**. On older servers, keep Keycloak's own account theme. "End application session" needs 26.8, and the Verifiable Credentials page needs 26.7.

#### For npm extension users (`keycloakify sync-extensions`)

- **Import paths now use `#/` instead of `@/`.** The theme resolves imports with Node subpath imports instead of the `@/` tsconfig alias. Add this to your theme's `package.json`:

    ```json
    "imports": {
        "#/components/*": "./src/components/*.tsx",
        "#/lib/*": "./src/lib/*.ts",
        "#/hooks/*": "./src/hooks/*.ts",
        "#/*": "./src/*"
    }
    ```

    Remove the `@/*` `paths` from your tsconfig files and the `@` alias from `vite.config.ts`. `tsconfig.app.json` and `tsconfig.node.json` need `"moduleResolution": "bundler"` and `"allowImportingTsExtensions": true`.

- **Environment variables are declared in `src/kc-env.ts`.** The package now ships `src/kc-env.ts` (`KC_ENV_DEFAULTS`). Pass the variables it exports to Keycloakify in `vite.config.ts` instead of listing them by hand:

    ```ts
    import { kcEnvironmentVariables } from "./src/kc-env";

    keycloakify({ environmentVariables: kcEnvironmentVariables /* … */ });
    ```

- **UI primitives moved from Radix UI to Base UI.** `src/components/ui/*` is built on `@base-ui/react`, and `radix-ui` is no longer used. If you took ownership of any of these components (`keycloakify own`), redo your changes on the new versions. Class merging uses `cn` instead of `clsx` + `tailwind-merge`.
- **Files moved.** If you own or import any of these, update the paths:

    | Before                                                                   | Now                                                                |
    | ------------------------------------------------------------------------ | ------------------------------------------------------------------ |
    | `src/components/lib/utils.ts`                                            | `src/lib/utils.ts`                                                 |
    | `src/login/shared/resolveAssetUrl.ts`, `redirectUrlOrigin.ts`            | `src/lib/`                                                         |
    | `src/login/shared/getColorScheme.ts`, `src/components/ThemeProvider.tsx` | `src/lib/colorScheme.ts`, `src/components/ColorSchemeProvider.tsx` |
    | `src/login/components/Template/layouts/*`                                | `src/login/components/layouts/*`                                   |
    | `src/login/components/Template/theme/*` (`Themes.ts`)                    | `src/login/theme/*` (`Presets.ts`)                                 |
    | `src/login/components/Template/Defaults.ts`                              | Removed: defaults now live in `src/kc-env.ts`.                     |
    | `src/login/pages/login/SocialProviders.tsx`, `providers/*.svg`           | `src/login/components/socialProviders/`                            |

- **Early color-scheme script moved.** `public/early-color-scheme.js` is now `public/keycloak-theme/login/early-color-scheme.js` (plus an `account/` copy).
- **Favicons removed.** The package no longer ships `public/favicon-*.png`, `apple-touch-icon.png`, `android-chrome-*.png` or `site.webmanifest`. Add your own.

#### Color-scheme preference reset

The saved preference moved from the `kc-color-scheme` localStorage key (`true`/`false`) to `color-scheme` (`light` | `dark` | `system`). Users who had picked a scheme will see the system scheme once, until they pick again.

### Added

- **New pages:** `cf-captcha`, `login-token-form`, `login-token-user-switch` and `view-activation-sent`. Also the Phase Two magic-link extension pages: `otp-form`, `view-email`, `view-email-continuation`, `email-confirmation` and `email-confirmation-error`.
- **New environment variables:** `SHADCN_THEME_CARD_IMAGE_URL`, `SHADCN_THEME_SIDE_PANEL_IMAGE_URL`, `SHADCN_THEME_SIDE_PANEL_IMAGE_DARK_URL`, `SHADCN_THEME_SIDE_PANEL_POSITION` (`right` by default), `SHADCN_THEME_WELCOME_MESSAGE` and `SHADCN_THEME_SHOW_REALM_NAME` (`true` by default).
- **Color scheme:** a three-way light / dark / system choice that follows the OS live, a `?color-scheme=` URL parameter (kept for the rest of the login flow in that tab), and a `window.colorSchemeApi` shared by the login and account themes. The realm's _Dark Mode = off_ setting forces light mode.
- **Browser toolbar color:** `<meta name="theme-color">` now follows the color scheme and the base palette.
- **JAR only:** an account console theme and an email theme (`SHADCN_EMAIL_PRIMARY_COLOR`, `SHADCN_EMAIL_FOREGROUND_COLOR`, `SHADCN_EMAIL_LOGO_URL`). These aren't part of the npm extension.
- **Account console (JAR only), synced with Keycloak 26.8.4:** end the sessions of an application from the Applications page, a translated warning before the automatic logout, and a "Your session has expired" page that brings users back to where they were. Tokens are bound to the browser with DPoP when the server supports it.

### Fixed

- The info and logout-confirm pages no longer crash when Keycloak sends no `client`.
- Select fields in the user-profile form now submit their value (missing `name` attribute).
- Passkey autofill (conditional UI) fails silently instead of posting the form on page load.
- Right-to-left layout on the authenticator selection page.
