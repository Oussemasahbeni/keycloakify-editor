/* eslint-disable react-refresh/only-export-components */
import type { ReactNode } from "react";
import { createContext, use, useSyncExternalStore } from "react";

import type { ColorScheme, KcContextLike } from "#/lib/colorScheme";
import { getAndMaybeInitColorSchemeApi } from "#/lib/colorScheme";

type ColorSchemeContextValue = {
    colorScheme: ColorScheme;
    setColorScheme: (colorScheme: ColorScheme) => void;
};

const ColorSchemeContext = createContext<ColorSchemeContextValue | undefined>(undefined);

/**
 * Exposes the page's color scheme API (`#/lib/colorScheme`) to React. All the logic
 * lives in the API; this only re-renders when its value changes.
 */
export function ColorSchemeProvider(props: { kcContext: KcContextLike; children: ReactNode }) {
    const { kcContext, children } = props;

    // Created once per page, so `subscribe` and `getColorScheme` are stable references.
    const colorSchemeApi = getAndMaybeInitColorSchemeApi({ kcContext });

    const colorScheme = useSyncExternalStore(colorSchemeApi.subscribe, colorSchemeApi.getColorScheme);

    return (
        <ColorSchemeContext value={{ colorScheme, setColorScheme: colorSchemeApi.setColorScheme }}>
            {children}
        </ColorSchemeContext>
    );
}

export function useColorScheme(): ColorSchemeContextValue {
    const value = use(ColorSchemeContext);

    if (value === undefined) {
        throw new Error("useColorScheme must be used within a <ColorSchemeProvider>");
    }

    return value;
}
