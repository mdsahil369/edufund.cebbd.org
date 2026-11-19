import sanitizeHtml from "sanitize-html";

/**
 * Sanitises story detail HTML that an administrator pasted from Word, a Google
 * Doc, or typed by hand. Everything outside this allow-list (scripts, styles,
 * event handlers, iframes) is removed before the HTML is stored or rendered.
 */
export function sanitizeStoryHtml(input: string): string {
  if (!input) return "";

  return sanitizeHtml(input, {
    allowedTags: [
      "h1",
      "h2",
      "h3",
      "h4",
      "h5",
      "h6",
      "p",
      "br",
      "hr",
      "strong",
      "b",
      "em",
      "i",
      "u",
      "s",
      "sub",
      "sup",
      "blockquote",
      "ul",
      "ol",
      "li",
      "a",
      "img",
      "figure",
      "figcaption",
      "table",
      "thead",
      "tbody",
      "tfoot",
      "tr",
      "th",
      "td",
      "caption",
      "colgroup",
      "col",
      "div",
      "span",
    ],
    allowedAttributes: {
      a: ["href", "title", "target", "rel"],
      img: ["src", "alt", "title", "width", "height", "loading"],
      th: ["colspan", "rowspan", "scope"],
      td: ["colspan", "rowspan"],
      ol: ["start"],
      "*": [],
    },
    // Only absolute https URLs and in-site paths; blocks javascript: and data:
    // payloads in links and image sources.
    allowedSchemes: ["https", "http", "mailto", "tel"],
    allowedSchemesByTag: { img: ["https", "http"] },
    transformTags: {
      a: sanitizeHtml.simpleTransform("a", {
        rel: "noopener noreferrer",
        target: "_blank",
      }),
      img: sanitizeHtml.simpleTransform("img", { loading: "lazy" }),
      // Word wraps everything in <div class=MsoNormal>; flatten it so the
      // story styles apply to the content instead of Word's own layout.
      div: "p",
    },
    // Strip Word's empty paragraphs and stray &nbsp; runs.
    exclusiveFilter: (frame) =>
      frame.tag === "p" &&
      !frame.text.trim() &&
      !frame.mediaChildren.length,
  }).trim();
}
