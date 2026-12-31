// What other places show of a page, put in just before it is written: a picture of its own for the pages people send each other
// (link cards in chats, Bluesky, Facebook; job 1530), and leave for Google to show large pictures on every page it may list.
// Safe to run twice. A page without a picture tag stays as it was. Undo: take a line out of PICS and the page has the site's picture (pins/_races.png) again.
const SITE = "https://100milesupply.com";
/** Page under /races/ -> its picture, 1200 x 630, in the img folder of the shop (published there with aimax-cf ?route=store, not by this repo). */
export const PICS = { "1000-miles-in-a-year": "1000-miles-2027-share.jpg", "finish-time-calculator": "finish-time-share.jpg", "registration-2027": "registration-share.jpg", "first-100-mile-races": "first-100-share.jpg", "100-miles-in-january": "100-miles-january-2027-share.png" };
const ROBOTS = '<meta name="robots" content="max-image-preview:large">';
export function sharePics(html) {
  if (!/<meta[^>]+name="robots"/i.test(html)) html = html.replace("</head>", () => `${ROBOTS}\n</head>`);
  const pic = PICS[/<link rel="canonical" href="https:\/\/100milesupply\.com\/races\/([^"/]+)\/">/.exec(html)?.[1]];
  if (!pic) return html;
  const url = `${SITE}/img/${pic}`;
  return html.replace(/<meta property="og:image:(?:width|height)" content="\d*">\n?/g, "")
    .replace(/<meta property="og:image" content="[^"]*">/, () => `<meta property="og:image" content="${url}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">`)
    .replace(/<meta name="twitter:image" content="[^"]*">/, () => `<meta name="twitter:image" content="${url}">`);
}
