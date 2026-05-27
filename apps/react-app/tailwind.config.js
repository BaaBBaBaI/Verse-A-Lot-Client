/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        bgPrimary: "var(--color-bg-primary)",
        bgSidebar: "var(--color-bg-sidebar)",
        bgCard: "var(--color-bg-card)",
        bgCardWarning: "var(--color-bg-card-warning)",
        textPrimary: "var(--color-text-primary)",
        textMuted: "var(--color-text-muted)",
        primary: "var(--color-primary)",
        primaryHover: "var(--color-primary-hover)",
        primaryDark: "var(--color-primary-dark)",
        primaryDarkHover: "var(--color-primary-dark-hover)",
        success: "var(--color-success)",
        danger: "var(--color-danger)",
        warning: "var(--color-warning)",
        border: "var(--color-border)",
      },
      borderRadius: {
        '28': '28px',
      }
    },
  },
  plugins: [],
}
