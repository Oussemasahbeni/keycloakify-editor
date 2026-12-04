import { createFileRoute } from "@tanstack/react-router";

import { AccountPreviewIframe } from "#/features/editor/account/preview/preview-iframe.tsx";
import { AccountThemeSidebar } from "#/features/editor/account/sidebar/index.tsx";
import { EditorSurface } from "#/features/editor/shared/components/editor-surface.tsx";

export const Route = createFileRoute("/_editor/account-theme")({
    component: AccountEditor,
});

function AccountEditor() {
    return <EditorSurface Preview={AccountPreviewIframe} Sidebar={AccountThemeSidebar} />;
}
