/**
 * This file has been claimed for ownership from @keycloakify/keycloak-ui-shared version 260804.0.3.
 * To relinquish ownership and restore this file to its original content, run the following command:
 *
 * $ npx keycloakify own --path "shared/SessionExpiredPage/SessionExpiredPage.tsx" --revert
 *
 * Same behaviour as upstream, with shadcn/ui markup instead of PatternFly.
 */

import { ClockAlertIcon } from "lucide-react";
import { useTranslation } from "react-i18next";

import { buttonVariants } from "#/components/ui/button";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "#/components/ui/empty";

import { getTranslations } from "./locales";

type SessionExpiredPageProps = {
    /** Where the user was, it is the target of the "Sign in again" link. */
    returnToUrl: string;
    /** The user is logged out, i18n no longer knows what language they use. */
    language: string;
};

/**
 * Where the user lands after having been automatically logged out.
 * Do not render it inside `<KeycloakProvider />`, it would redirect to the login page.
 */
export function SessionExpiredPage({ returnToUrl, language }: SessionExpiredPageProps) {
    const { t, i18n } = useTranslation(undefined, { lng: language });

    const translations = getTranslations({ language });

    return (
        <main lang={language} dir={i18n.dir(language)} className="flex min-h-svh bg-background text-foreground">
            <Empty>
                <EmptyHeader>
                    <EmptyMedia variant="icon">
                        <ClockAlertIcon aria-hidden="true" />
                    </EmptyMedia>
                    <EmptyTitle>
                        <h1>{t("sessionExpiredPageTitle", { defaultValue: translations.title })}</h1>
                    </EmptyTitle>
                    <EmptyDescription>
                        {t("sessionExpiredPageMessage", { defaultValue: translations.message })}
                    </EmptyDescription>
                </EmptyHeader>
                <EmptyContent>
                    <a href={returnToUrl} className={buttonVariants()}>
                        {t("sessionExpiredPageSignInAgain", { defaultValue: translations.signInAgain })}
                    </a>
                </EmptyContent>
            </Empty>
        </main>
    );
}
