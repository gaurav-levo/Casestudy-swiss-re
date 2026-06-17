import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: "#5932EA",
          hover: "#4B27C9",
          light: "#F0EBFF",
        },
        surface: {
          DEFAULT: "#FFFFFF",
          muted: "#FAFBFF",
        },
        text: {
          primary: "#000000",
          secondary: "#292D32",
          muted: "#9197B3",
          placeholder: "#B5B7C0",
        },
        border: {
          DEFAULT: "#EEEEEE",
          light: "#F0F0F0",
        },
        status: {
          active: "#008767",
          "active-bg": "#16C09861",
          inactive: "#DF0404",
          "inactive-bg": "#FFC5C561",
        },
        accent: {
          green: "#00B087",
          "green-bg": "#E7F7F3",
          red: "#D0004B",
        },
      },
      fontFamily: {
        sans: ["var(--font-poppins)", "system-ui", "sans-serif"],
      },
      borderRadius: {
        card: "30px",
        input: "10px",
        badge: "4px",
      },
      boxShadow: {
        card: "0px 10px 60px 0px rgba(226, 236, 249, 0.5)",
        soft: "0px 2px 10px 0px rgba(0, 0, 0, 0.04)",
      },
    },
  },
  plugins: [],
};

export default config;
