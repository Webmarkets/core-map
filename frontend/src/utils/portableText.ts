import { toHTML, uriLooksSafe } from "@portabletext/to-html";
import { html } from "lit";

const customComponents: any = {
  types: {
    // specialImage: ({ value }) => {
    //   return html`
    //     <picture>
    //       <source
    //         srcset="${getSanityImageUrl(value.image).format("webp").url()}"
    //         type="image/webp"
    //       />
    //       <img
    //         class="responsive__img"
    //         src="${getSanityImageUrl(value.image).url()}"
    //         alt="${value.alt}"
    //       />
    //     </picture>
    //   `;
    // },
    cta: ({ value }: any) => {
      // ⚠️ `value.href` IS NOT "SAFE" BY DEFAULT ⚠️
      // ⚠️ Make sure you sanitize/validate the href! ⚠️
      const href = value.link || "";
      let classList = "btn-outlined";
      if (value.centered) {
        classList += " btn-centered";
      }
      if (value.outlined) {
        classList += " btn-outlined--white";
      }
      if (uriLooksSafe(href)) {
        if (value.newTab) {
          return html`
            <a
              class="${classList}"
              href="${href}"
              target="_blank"
              rel="noopener noreferrer"
              >${value.title}</a
            >
          `;
        } else {
          return html`
            <a class="${classList}" href="${href}">${value.title}</a>
          `;
        }
      }
    },
  },

  marks: {
    link: ({ children, value }: any) => {
      // ⚠️ `value.href` IS NOT "SAFE" BY DEFAULT ⚠️
      // ⚠️ Make sure you sanitize/validate the href! ⚠️
      const href = value.href || "";

      if (uriLooksSafe(href)) {
        if (value.newTab) {
          return html`
            <a href="${href}" target="_blank" rel="noopener noreferrer"
              >${children}</a
            >
          `;
        } else {
          return html` <a href="${href}">${children}</a> `;
        }
      }
      // If the URI appears unsafe, render the children (eg, text) without the link
      return children;
    },
  },
};

export function sanityPortableText(portabletext: any) {
  return toHTML(portabletext, { components: customComponents });
}
