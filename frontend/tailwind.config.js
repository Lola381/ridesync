/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  
          darkMode: "class",
          theme: {
            extend: {
              "colors": {
                      "secondary": "#56642b",
                      "primary-fixed-dim": "#c8c6c2",
                      "on-tertiary-container": "#989394",
                      "surface-container-high": "#ebe7e6",
                      "on-secondary": "#ffffff",
                      "surface": "#fdf8f7",
                      "on-secondary-fixed": "#161f00",
                      "surface-container-low": "#f7f3f1",
                      "secondary-fixed-dim": "#bdce89",
                      "surface-tint": "#5f5e5b",
                      "on-primary-container": "#969490",
                      "outline-variant": "#c8c7bf",
                      "inverse-surface": "#313030",
                      "on-error-container": "#93000a",
                      "error-container": "#ffdad6",
                      "on-surface-variant": "#474741",
                      "tertiary-fixed-dim": "#cbc5c6",
                      "surface-variant": "#e5e2e0",
                      "inverse-on-surface": "#f4f0ef",
                      "on-surface": "#1c1b1b",
                      "inverse-primary": "#c8c6c2",
                      "on-tertiary": "#ffffff",
                      "on-error": "#ffffff",
                      "primary-fixed": "#e5e2dd",
                      "on-secondary-fixed-variant": "#3e4c16",
                      "surface-dim": "#ddd9d8",
                      "tertiary": "#1a1819",
                      "surface-container-lowest": "#ffffff",
                      "background": "#fdf8f7",
                      "on-primary-fixed": "#1c1c19",
                      "primary-container": "#2d2d2a",
                      "on-tertiary-fixed": "#1d1b1c",
                      "surface-container": "#f1edec",
                      "on-primary": "#ffffff",
                      "surface-bright": "#fdf8f7",
                      "primary": "#181916",
                      "surface-container-highest": "#e5e2e0",
                      "on-secondary-container": "#5a682f",
                      "outline": "#777770",
                      "tertiary-container": "#2f2c2d",
                      "secondary-fixed": "#d9eaa3",
                      "on-background": "#1c1b1b",
                      "on-tertiary-fixed-variant": "#494647",
                      "error": "#ba1a1a",
                      "on-primary-fixed-variant": "#474743",
                      "secondary-container": "#d6e7a1",
                      "tertiary-fixed": "#e8e1e2"
              },
              "borderRadius": {
                      "DEFAULT": "0.25rem",
                      "lg": "0.5rem",
                      "xl": "0.75rem",
                      "full": "9999px"
              },
              "spacing": {
                      "component-padding-sm": "12px",
                      "component-padding-md": "24px",
                      "container-max-width": "1440px",
                      "gutter": "24px",
                      "sidebar-width": "280px",
                      "margin-page": "40px",
                      "component-padding-lg": "32px"
              },
              "fontFamily": {
                      "h1": ["Plus Jakarta Sans"],
                      "h2": ["Plus Jakarta Sans"],
                      "data-point": ["Space Grotesk"],
                      "data-label": ["Space Grotesk"],
                      "body-main": ["Plus Jakarta Sans"]
              },
              "fontSize": {
                      "h1": ["40px", {"lineHeight": "1.2", "letterSpacing": "-0.02em", "fontWeight": "700"}],
                      "h2": ["24px", {"lineHeight": "1.3", "letterSpacing": "-0.01em", "fontWeight": "600"}],
                      "data-point": ["18px", {"lineHeight": "1", "letterSpacing": "0.02em", "fontWeight": "500"}],
                      "data-label": ["12px", {"lineHeight": "1", "letterSpacing": "0.05em", "fontWeight": "600"}],
                      "body-main": ["16px", {"lineHeight": "1.6", "letterSpacing": "0", "fontWeight": "400"}]
              }
            },
          },
        
}
