import daisyui from "daisyui";

// Light and Dark themes. Every color in the app comes from these tokens
// (bg-base-100, text-base-content, border-base-300 ...), so switching
// the theme never leaves unreadable text or leftover colors.
export default {
    content: ["./index.html", "./src/**/*.{js,jsx}"],
    theme: { extend: {} },
    plugins: [daisyui],
    daisyui: {
        logs: false,
        themes: [
            {
                light: {
                    primary: "#1F4E78",
                    "primary-content": "#ffffff",
                    secondary: "#2E75B6",
                    accent: "#BF8F00",
                    neutral: "#2B3440",
                    "base-100": "#ffffff",
                    "base-200": "#F3F4F6",
                    "base-300": "#D1D5DB",
                    "base-content": "#1F2937",
                    info: "#2E75B6",
                    success: "#00803C",
                    warning: "#BF8F00",
                    error: "#C00000",
                },
            },
            {
                dark: {
                    primary: "#5B9BD5",
                    "primary-content": "#0B1624",
                    secondary: "#2E75B6",
                    accent: "#FFC000",
                    neutral: "#1F2933",
                    "base-100": "#1B1F27",
                    "base-200": "#14171D",
                    "base-300": "#2C323D",
                    "base-content": "#E5E7EB",
                    info: "#5B9BD5",
                    success: "#4CC38A",
                    warning: "#FFC000",
                    error: "#FF6B6B",
                },
            },
        ],
    },
};
