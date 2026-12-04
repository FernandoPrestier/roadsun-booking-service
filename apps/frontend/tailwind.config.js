/** @type {import('tailwindcss').Config} */
module.exports = {
    content: ['./src/**/*.{html,ts}'],
    theme: {
        extend: {
            fontFamily: {
                sans: ['InterLocal', 'system-ui', 'sans-serif'],
            },
        },
    },
    plugins: [],
};
