/**
 * This file has been claimed for ownership from @keycloakify/keycloak-ui-shared version 260804.0.3.
 * To relinquish ownership and restore this file to its original content, run the following command:
 *
 * $ npx keycloakify own --path "shared/SessionExpirationWarningOverlay/SessionExpirationWarningOverlay.tsx" --revert
 *
 * Same behaviour as upstream, with shadcn/ui markup instead of PatternFly.
 */

import type { AutoLogoutState } from "oidc-spa/client";
import { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";

import {
    AlertDialog,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogHeader,
    AlertDialogTitle,
} from "#/components/ui/alert-dialog";

import { useEnvironment } from "../keycloak-ui-shared";
import { getTranslations } from "./locales";

type SessionExpirationWarningOverlayProps = {
    warnUserSecondsBeforeAutoLogout: number;
    /**
     * Where to redirect the user after they've been automatically logged out.
     * It is called at the time of the logout, `window.location.href` is the page the user was on.
     */
    autoLogout_returnToUrl: () => string;
};

export function SessionExpirationWarningOverlay({
    warnUserSecondsBeforeAutoLogout,
    autoLogout_returnToUrl,
}: SessionExpirationWarningOverlayProps) {
    const { keycloak } = useEnvironment();
    const { oidc } = keycloak;

    if (!oidc.isUserLoggedIn) {
        // We know the user is logged in because of keycloak.init({ onLoad: "login-required" })
        throw new Error("assertion error");
    }

    const [autoLogoutState, setAutoLogoutState] = useState<AutoLogoutState>({ shouldDisplayWarning: false });

    useEffect(() => {
        oidc.setAutoLogoutParams({
            warnUserSecondsBeforeAutoLogout,
            returnToUrl: autoLogout_returnToUrl,
        });
    }, [oidc, warnUserSecondsBeforeAutoLogout, autoLogout_returnToUrl]);

    useEffect(() => {
        const { unsubscribeFromAutoLogoutState } = oidc.subscribeToAutoLogoutState(setAutoLogoutState);

        return unsubscribeFromAutoLogoutState;
    }, [oidc]);

    const { t, i18n } = useTranslation();

    const { translations, formatSeconds } = useMemo(
        () => getTranslations({ language: i18n.language }),
        [i18n.language],
    );

    const { shouldDisplayWarning } = autoLogoutState;

    const title = t("sessionExpirationWarningTitle", { defaultValue: translations.title });

    const duration = autoLogoutState.shouldDisplayWarning
        ? formatSeconds(autoLogoutState.secondsLeftBeforeAutoLogout)
        : undefined;

    useEffect(() => {
        if (!shouldDisplayWarning) {
            return;
        }

        const actualTitle = document.title;

        return () => {
            document.title = actualTitle;
        };
    }, [shouldDisplayWarning]);

    useEffect(() => {
        if (duration === undefined) {
            return;
        }

        // So that the countdown is visible even if the user is on another tab.
        // The number comes first because browsers truncate the end of the titles.
        document.title = `${duration} - ${title}`;
    }, [duration, title]);

    if (!shouldDisplayWarning) {
        return null;
    }

    // No button: any user activity resets the countdown and closes the dialog.
    return (
        <AlertDialog open>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>{title}</AlertDialogTitle>
                    <AlertDialogDescription>
                        {t("sessionExpirationWarningMessage", { defaultValue: translations.message })}
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <p className="text-sm font-medium tabular-nums">
                    {t("sessionExpirationWarningTimeLeft", { defaultValue: translations.timeLeft, duration })}
                </p>
                <p className="text-sm text-muted-foreground">
                    {t("sessionExpirationWarningStaySignedIn", { defaultValue: translations.staySignedIn })}
                </p>
            </AlertDialogContent>
        </AlertDialog>
    );
}
