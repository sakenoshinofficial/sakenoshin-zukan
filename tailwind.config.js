/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{vue,js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        sumi: "#141416",
        washi: "#F7F4EC",
        ai: "#1E3A5F",
        koubai: "#C84B63",
        yamabuki: "#D99B26",
      },
    },
  },
  plugins: [],
}

