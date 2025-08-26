import { css } from "lit";

export default css`
  :host {
    /* Main Colors */
    --theme-primary: #79a13e;
    --theme-secondary: #ff4d00;
    --theme-tertiary: #f02aa0;
    --theme-quaternary: #b626f9;

    --theme-orange: #f89d22;

    /* Accents */
    --theme-primary-accent: #c65500;
    --theme-secondary-accent: #ff9166;
    --theme-tertiary-accent: #b31874;
    --theme-quaternary-accent: #d27cff;

    /* Other Colors */
    --theme-white: #fff;
    --theme-black: #000;

    /* Fonts */
    --font-primary: "Roboto", Helvetica, Arial, Lucida, sans-serif;

    /* Font Sizes */
    --font-size-sm: clamp(12.8px, 0.05vw + 12.61px, 13.5px);
    --font-size-base: clamp(18px, 1.1vw + 13px, 20px);
    --font-size-md: clamp(21px, 0.971vw + 18.6375px, 24.85px);
    --font-size-lg: clamp(28px, 1.602vw + 10.25px, 41px);
    --font-size-xl: clamp(32px, 2.0313vw + 13px, 52px);
    --font-size-xxl: clamp(50px, 27.5px + 4.3vw, 110px);
    --font-size-silly: clamp(62px, 39.5px + 7.3vw, 150px);
  }

  * {
    padding: 0;
    margin: 0;
    box-sizing: border-box;
    font-family: var(--font-primary);
  }

  h2 {
    font-size: var(--font-size-xl);
  }

  h3 {
    font-size: var(--font-size-lg);
  }

  h4 {
    font-size: var(--font-size-base);
  }

  p {
    font-size: 16px;
    line-height: 1.5;
  }
`;
