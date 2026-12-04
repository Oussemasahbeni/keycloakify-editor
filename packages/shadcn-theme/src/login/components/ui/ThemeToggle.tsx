import { Moon, Sun } from "lucide-react";

import { useColorScheme } from "#/components/ColorSchemeProvider";
import { Button } from "#/components/ui/button";

export function ModeToggle() {
    const { colorScheme, setColorScheme } = useColorScheme();

    const toggleTheme = () => {
        if (
            colorScheme === "light" ||
            (colorScheme === "system" && !window.matchMedia("(prefers-color-scheme: dark)").matches)
        ) {
            setColorScheme("dark");
        } else {
            setColorScheme("light");
        }
    };

    return (
        <Button
            variant="outline"
            size="icon"
            onClick={toggleTheme}
            aria-label={
                colorScheme === "system"
                    ? "Toggle color scheme"
                    : colorScheme === "light"
                      ? "Switch to dark mode"
                      : "Switch to light mode"
            }
        >
            <Sun className="h-[1.2rem] w-[1.2rem] scale-100 rotate-0 transition-all dark:scale-0 dark:-rotate-90" />
            <Moon className="absolute h-[1.2rem] w-[1.2rem] scale-0 rotate-90 transition-all dark:scale-100 dark:rotate-0" />
        </Button>
    );
}
