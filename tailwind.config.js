import defaultTheme from 'tailwindcss/defaultTheme';

/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            fontFamily: {
                sans: ['Inter', ...defaultTheme.fontFamily.sans],
                mono: ['"JetBrains Mono"', ...defaultTheme.fontFamily.mono],
                led: ['"Share Tech Mono"', ...defaultTheme.fontFamily.mono],
                lcd: ['"Orbitron"', ...defaultTheme.fontFamily.sans],
            },
        },
    },
    plugins: [],
}
