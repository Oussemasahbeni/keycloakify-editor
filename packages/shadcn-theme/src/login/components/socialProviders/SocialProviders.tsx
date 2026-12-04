import { kcSanitize } from "@keycloakify/login-ui/kcSanitize";
import { clsx } from "@keycloakify/login-ui/tools/clsx";
import { useKcClsx } from "@keycloakify/login-ui/useKcClsx";
import { useEffect, useState } from "react";
import { assert } from "tsafe/assert";

import { buttonVariants } from "#/components/ui/button";
import { Spinner } from "#/components/ui/spinner";
import { cn } from "#/lib/utils";
import { useI18n } from "#/login/i18n.ts";
import { useKcContext } from "#/login/KcContext.ts";

import useProviderLogos from "./useProviderLogos";
import { Badge } from '#/components/ui/badge';

const LAST_PROVIDER_KEY = "lastSocialProvider";

type SocialProvidersProps = {
    /** Divider label shown below the provider buttons. */
    label?: "identity-provider-login-label" | "identity-provider-register-label";
};

export function SocialProviders(props: SocialProvidersProps) {
    const { label = "identity-provider-login-label" } = props;

    const { kcContext } = useKcContext();

    assert("social" in kcContext && kcContext.social !== undefined);

    const providerLogos = useProviderLogos();
    const { msg } = useI18n();
    const { kcClsx } = useKcClsx();

    const [lastProvider] = useState(() => localStorage.getItem(LAST_PROVIDER_KEY));
    // Alias of the provider whose redirect is in flight. The IdP redirect can
    // take a while, so the clicked button shows a spinner and the others are
    // disabled to confirm the click registered and prevent double submits.
    const [pendingProvider, setPendingProvider] = useState<string | null>(null);

    // Back/forward cache restores the page as it was left, i.e. still "loading".
    useEffect(() => {
        const onPageShow = (event: PageTransitionEvent) => {
            if (event.persisted) setPendingProvider(null);
        };
        window.addEventListener("pageshow", onPageShow);
        return () => window.removeEventListener("pageshow", onPageShow);
    }, []);

    if (kcContext.social.providers === undefined || kcContext.social.providers.length === 0) {
        return null;
    }

    return (
        <div id="kc-social-providers" className={kcClsx("kcFormSocialAccountSectionClass")}>
            <ul className={`grid gap-3 ${kcContext.social.providers.length > 1 ? "sm:grid-cols-2" : ""}`}>
                {kcContext.social.providers.map((...[p]) => {
                    const isPending = pendingProvider === p.alias;
                    const isDisabled = pendingProvider !== null && !isPending;

                    return (
                        <li key={p.alias}>
                            <div className="relative">
                                <a
                                    id={`social-${p.alias}`}
                                    className={cn(
                                        buttonVariants({ variant: "outline" }),
                                        "flex w-full items-center justify-center gap-3 hover:text-current",
                                        isPending && "cursor-wait",
                                        isDisabled && "pointer-events-none opacity-50",
                                    )}
                                    href={p.loginUrl}
                                    aria-busy={isPending || undefined}
                                    aria-disabled={isDisabled || undefined}
                                    tabIndex={isDisabled ? -1 : undefined}
                                    onClick={event => {
                                        // A redirect is already in flight: ignore repeat clicks.
                                        if (pendingProvider !== null) {
                                            event.preventDefault();
                                            return;
                                        }
                                        localStorage.setItem(LAST_PROVIDER_KEY, p.alias);
                                        // Opening in a new tab/window leaves this page usable.
                                        if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) {
                                            return;
                                        }
                                        setPendingProvider(p.alias);
                                    }}
                                >
                                    {isPending ? (
                                        <Spinner className="size-5" />
                                    ) : providerLogos[p.alias] ? (
                                        <div className="size-5">
                                            <img
                                                src={providerLogos[p.alias]}
                                                alt={`${p.displayName} logo`}
                                                className={cn(
                                                    "h-full w-auto",
                                                    // Invert specific icons in dark mode
                                                    (p.alias === "github" ||
                                                        p.alias === "x" ||
                                                        p.alias === "twitter") &&
                                                        "dark:invert",
                                                )}
                                            />
                                        </div>
                                    ) : (
                                        // Fallback to the original iconClasses if the logo is not defined
                                        p.iconClasses && (
                                            <i
                                                className={clsx(
                                                    kcClsx("kcCommonLogoIdP"),
                                                    p.iconClasses,
                                                    `text-provider-${p.alias}`,
                                                )}
                                                aria-hidden="true"
                                            ></i>
                                        )
                                    )}

                                    <span
                                        dangerouslySetInnerHTML={{
                                            __html: kcSanitize(p.displayName),
                                        }}
                                    ></span>
                                </a>
                                {lastProvider === p.alias && (
                                    <Badge className="absolute -inset-e-2 -top-2">
                                        {msg("identity-provider-login-last-used")}
                                    </Badge>
                                )}
                            </div>
                        </li>
                    );
                })}
            </ul>
            <div className="flex items-center py-4 text-sm">
                <div className="mt-px flex-auto border-t"></div>
                <div className="mx-2 text-muted-foreground">{msg(label)}</div>
                <div className="mt-px flex-auto border-t"></div>
            </div>
        </div>
    );
}
