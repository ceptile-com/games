/**
 * Every error page the site ships, in one place.
 *
 * One entry drives the page copy, the tab title, the status badge, the
 * diagnostics row and the verification suite. The rules the copy follows are
 * in docs/ERROR-HANDLING.md: say what happened, what is safe, and the way out;
 * no jokes on server errors, no blame, no jargon in the heading.
 */

export type ErrorTone = 'client' | 'server' | 'edge';

export interface ErrorLink {
  /** Button label. */
  label: string;
  /** Internal path, always with its trailing slash. */
  href: string;
}

export interface ErrorEntry {
  /** Status code (for example "404") or class (for example "4xx"). */
  code: string;
  /** Standard HTTP reason phrase, or the class name on a generic page. */
  name: string;
  /** Family the code belongs to, shown in the status line. */
  kind: 'Client error' | 'Server error' | 'Edge error';
  tone: ErrorTone;
  /** Tab title. */
  title: string;
  /** Meta description; these pages are noindex, used only for link previews. */
  description: string;
  /** The page's single h1: one plain sentence saying what happened. */
  heading: string;
  /** Two sentences: what happened, then what happens next. */
  lead: string;
  /** Failure-specific fact, reassurance or instruction. */
  note: string;
  /** Swap the primary action for a "Try again" reload link. */
  retry?: boolean;
  /** Primary action when `retry` is not set. */
  primary?: ErrorLink;
  /** One secondary escape hatch. */
  secondary: ErrorLink;
  /** Show the catalog search field (the 404 has one). */
  search?: boolean;
  /** Class template: it reads ?code=NNN on the client and names the exact code. */
  generic?: boolean;
}

const HOME: ErrorLink = { label: 'Go to the home page', href: '/' };
const GAMES: ErrorLink = { label: 'Browse all games', href: '/games/' };
const CONTACT: ErrorLink = { label: 'Contact us', href: '/contact/' };
const UPDATES: ErrorLink = { label: 'Read release notes', href: '/updates/' };
const RETRY_LABEL = 'Try again';

/*
 * Every entry below is a real page at /<code>/ (404 also ships as /404.html,
 * which Cloudflare Pages serves for any missing address). Codes marked "edge"
 * are produced by Cloudflare, never by this static site; their pages exist so
 * a Cloudflare Custom Error Rule or Error Page can point at them.
 */
const ENTRIES: ErrorEntry[] = [
  /* ------------------------------ 4xx ------------------------------- */
  {
    code: '400',
    name: 'Bad Request',
    kind: 'Client error',
    tone: 'client',
    title: '400 Bad Request — Ceptile Games',
    description: 'The request could not be read. Nothing was changed; open the home page or the catalog.',
    heading: 'This request could not be read.',
    lead: 'Something in the address or in the request itself was malformed, so the site could not answer it. A link cut in half when it was copied or pasted is the usual cause.',
    note: 'Nothing was sent, stored or changed. Opening the address again from the site menu will work.',
    primary: HOME,
    secondary: GAMES,
  },
  {
    code: '401',
    name: 'Unauthorized',
    kind: 'Client error',
    tone: 'client',
    title: '401 Unauthorized — Ceptile Games',
    description: 'This address asked for a sign-in, and Ceptile Games has no accounts.',
    heading: 'This page asked for a sign-in, and the site has none.',
    lead: 'The address required credentials. Ceptile Games has no accounts, no logins and no password fields, so there is nothing to sign in to.',
    note: 'Every page in the catalog is public. If a link told you to log in here, the link is out of date.',
    primary: HOME,
    secondary: CONTACT,
  },
  {
    code: '403',
    name: 'Forbidden',
    kind: 'Client error',
    tone: 'client',
    title: '403 Forbidden — Ceptile Games',
    description: 'Access to this page was blocked by a network or firewall rule.',
    heading: 'Access to this page was blocked.',
    lead: 'The site answered, but your connection was not allowed to see this page. A firewall, a school or office network filter, or an IP or country rule usually causes this.',
    note: 'Trying again will not change the result. If you are on a managed network, its administrator can allow games.ceptile.com.',
    primary: HOME,
    secondary: CONTACT,
  },
  {
    code: '404',
    name: 'Not Found',
    kind: 'Client error',
    tone: 'client',
    title: '404 Page not found — Ceptile Games',
    description:
      'That address does not exist on games.ceptile.com. Search the catalog or jump straight to the home page.',
    heading: 'This page is not here.',
    lead: 'The address you followed does not exist on games.ceptile.com. It may have been mistyped, or a link may point to a page that moved or was renamed.',
    note: 'Nothing was lost or changed. No request was processed and no settings were touched.',
    primary: GAMES,
    secondary: HOME,
    search: true,
  },
  {
    code: '405',
    name: 'Method Not Allowed',
    kind: 'Client error',
    tone: 'client',
    title: '405 Method Not Allowed — Ceptile Games',
    description: 'This address does not accept that kind of request. Opening it in a browser works.',
    heading: 'This address does not accept that kind of request.',
    lead: 'The page exists, but it only answers to ordinary browser requests. A script, a form or a tool sent a different method, so the request was refused.',
    note: 'Opening the address normally in a browser will work.',
    primary: HOME,
    secondary: CONTACT,
  },
  {
    code: '408',
    name: 'Request Timeout',
    kind: 'Client error',
    tone: 'client',
    title: '408 Request Timeout — Ceptile Games',
    description: 'The request took too long to arrive. Wait a few seconds and try again.',
    heading: 'The request took too long to arrive.',
    lead: 'Your request timed out before it reached the site, or the reply never made it back. A slow or interrupted connection between your device and the network usually causes this.',
    note: 'Wait a few seconds and try again. Pages you have already visited may still open from your browser.',
    retry: true,
    secondary: HOME,
  },
  {
    code: '410',
    name: 'Gone',
    kind: 'Client error',
    tone: 'client',
    title: '410 Gone — Ceptile Games',
    description: 'This page has been removed for good. The catalog and the release notes show what is current.',
    heading: 'This page has been removed for good.',
    lead: 'It existed at this address in the past and it is not coming back. Whatever replaced it is in the catalog and the release notes.',
    note: 'No need to report this one: links here will keep landing on this page by design.',
    primary: GAMES,
    secondary: UPDATES,
  },
  {
    code: '413',
    name: 'Content Too Large',
    kind: 'Client error',
    tone: 'client',
    title: '413 Content Too Large — Ceptile Games',
    description: 'The request was larger than the site accepts. This site takes no uploads.',
    heading: 'The request was too large to accept.',
    lead: 'The site received a request bigger than the limit it allows. This site accepts no uploads and no form submissions, so the request most likely came from a script or a tool.',
    note: 'An ordinary visit to a page sends only a few hundred bytes.',
    primary: HOME,
    secondary: CONTACT,
  },
  {
    code: '414',
    name: 'URI Too Long',
    kind: 'Client error',
    tone: 'client',
    title: '414 URI Too Long — Ceptile Games',
    description: 'The web address was longer than the server accepts.',
    heading: 'The address is too long to process.',
    lead: 'The web address you followed holds more text than the server accepts. Addresses that long are normally built by tools or tracking links rather than by pages on this site.',
    note: 'Going to the home page or the catalog returns you to a short, working address.',
    primary: HOME,
    secondary: GAMES,
  },
  {
    code: '429',
    name: 'Too Many Requests',
    kind: 'Client error',
    tone: 'client',
    title: '429 Too Many Requests — Ceptile Games',
    description: 'Too many requests from this connection in a short time. Wait about a minute.',
    heading: 'Too many requests from this connection.',
    lead: 'This connection made more requests in a short period than the site allows. The limit is temporary and clears by itself.',
    note: 'Wait about a minute, then try again. There is nothing to change in your browser.',
    retry: true,
    secondary: HOME,
  },
  {
    code: '451',
    name: 'Unavailable For Legal Reasons',
    kind: 'Client error',
    tone: 'client',
    title: '451 Unavailable For Legal Reasons — Ceptile Games',
    description: 'This page is not available in your region for legal reasons.',
    heading: 'This page is not available in your region.',
    lead: 'Access to this address is restricted for legal reasons where you are connecting from. The rest of the site stays available.',
    note: 'Nothing about you or your device is recorded when this page is shown.',
    primary: HOME,
    secondary: CONTACT,
  },

  /* ------------------------------ 5xx ------------------------------- */
  {
    code: '500',
    name: 'Internal Server Error',
    kind: 'Server error',
    tone: 'server',
    title: '500 Internal Server Error — Ceptile Games',
    description: 'Something failed on our side while this page was being prepared. Try again in a moment.',
    heading: 'The site hit an error on our side.',
    lead: 'Something failed while this page was being prepared, and nothing in your browser caused it. No change was made to your device or your settings.',
    note: 'Try again in a moment. If it keeps failing, tell us the address and the time shown below.',
    retry: true,
    secondary: CONTACT,
  },
  {
    code: '501',
    name: 'Not Implemented',
    kind: 'Server error',
    tone: 'server',
    title: '501 Not Implemented — Ceptile Games',
    description: 'The server does not support the kind of request that was made.',
    heading: 'The server does not support that kind of request.',
    lead: 'The request used a capability the server does not implement. That normally comes from an automated tool or an unusual client rather than from a link on this site.',
    note: 'A standard browser visit uses only supported requests.',
    primary: HOME,
    secondary: CONTACT,
  },
  {
    code: '502',
    name: 'Bad Gateway',
    kind: 'Server error',
    tone: 'server',
    title: '502 Bad Gateway — Ceptile Games',
    description: 'The edge network could not get a valid reply from the server behind this site.',
    heading: 'The site could not reach its server.',
    lead: 'Cloudflare, the network that serves this address, asked the server behind it for this page and got no valid reply. The fault is at our end of the connection.',
    note: 'Nothing you did caused this, and nothing on your device changed. It is often over within seconds while a deploy finishes.',
    retry: true,
    secondary: CONTACT,
  },
  {
    code: '503',
    name: 'Service Unavailable',
    kind: 'Server error',
    tone: 'server',
    title: '503 Service Unavailable — Ceptile Games',
    description: 'The site is temporarily unavailable. Wait a minute and try again.',
    heading: 'The site is temporarily unavailable.',
    lead: 'The site is up but cannot answer this request right now, usually because of maintenance, a deploy or a short traffic limit.',
    note: 'Wait a minute and try again. Nothing needs changing on your side.',
    retry: true,
    secondary: HOME,
  },
  {
    code: '504',
    name: 'Gateway Timeout',
    kind: 'Server error',
    tone: 'server',
    title: '504 Gateway Timeout — Ceptile Games',
    description: 'The server behind the site took too long to answer the edge network.',
    heading: 'The server took too long to answer.',
    lead: 'The network reached the server behind this address, but no reply arrived before the time limit, so the request was closed. The delay is on our side.',
    note: 'Waiting a moment and trying again normally works. Your device and settings are untouched.',
    retry: true,
    secondary: CONTACT,
  },
  {
    code: '505',
    name: 'HTTP Version Not Supported',
    kind: 'Server error',
    tone: 'server',
    title: '505 HTTP Version Not Supported — Ceptile Games',
    description: 'The request used an HTTP version the server does not handle.',
    heading: 'That browser request used an unsupported HTTP version.',
    lead: 'The server could not handle the version of the HTTP protocol the request was made with. Current browsers use a supported version, so this usually comes from an old or automated client.',
    note: 'Updating your browser to its latest version clears this in most cases.',
    primary: HOME,
    secondary: CONTACT,
  },

  /* ------------------------- Cloudflare edge ------------------------ */
  {
    code: '520',
    name: 'Web Server Returned an Unknown Error',
    kind: 'Edge error',
    tone: 'edge',
    title: '520 Web Server Returned an Unknown Error — Ceptile Games',
    description: 'The server behind the site returned an empty or unexpected response.',
    heading: 'The server behind the site returned an unknown error.',
    lead: 'Cloudflare asked the server behind games.ceptile.com for this page and received an empty or unexpected response. That points at the origin server, not at your browser.',
    note: 'The fault is ours. Trying again in a few moments often succeeds.',
    retry: true,
    secondary: CONTACT,
  },
  {
    code: '521',
    name: 'Web Server Is Down',
    kind: 'Edge error',
    tone: 'edge',
    title: '521 Web Server Is Down — Ceptile Games',
    description: 'The server behind the site is not accepting connections.',
    heading: 'The server behind the site is not accepting connections.',
    lead: 'Cloudflare could not open a connection to the server that hosts this page, so nothing was sent.',
    note: 'This is usually brief and happens during a restart or a deploy.',
    retry: true,
    secondary: CONTACT,
  },
  {
    code: '522',
    name: 'Connection Timed Out',
    kind: 'Edge error',
    tone: 'edge',
    title: '522 Connection Timed Out — Ceptile Games',
    description: 'The connection from the edge network to the server timed out.',
    heading: 'The connection to the server timed out.',
    lead: 'Cloudflare reached the network, but the server did not answer in time to complete the connection.',
    note: 'The fault is on our side. Wait a few seconds and try again.',
    retry: true,
    secondary: CONTACT,
  },
  {
    code: '523',
    name: 'Origin Is Unreachable',
    kind: 'Edge error',
    tone: 'edge',
    title: '523 Origin Is Unreachable — Ceptile Games',
    description: 'The edge network could not find a working route to the origin server.',
    heading: 'The server behind the site could not be reached.',
    lead: 'Cloudflare could not find a working route to the server that hosts this page, which is normally a DNS or network problem on our side.',
    note: 'Nothing on your device or network is involved. Try again shortly.',
    retry: true,
    secondary: CONTACT,
  },
  {
    code: '524',
    name: 'A Timeout Occurred',
    kind: 'Edge error',
    tone: 'edge',
    title: '524 A Timeout Occurred — Ceptile Games',
    description: 'The connection worked, but the server answered after the time limit.',
    heading: 'The connection worked, but the answer arrived too late.',
    lead: 'Cloudflare connected to the server, then waited longer than the limit allows for the page to be generated.',
    note: 'The delay is on our side. Trying again usually returns the page.',
    retry: true,
    secondary: CONTACT,
  },
  {
    code: '525',
    name: 'SSL Handshake Failed',
    kind: 'Edge error',
    tone: 'edge',
    title: '525 SSL Handshake Failed — Ceptile Games',
    description: 'The secure connection between Cloudflare and the origin server failed.',
    heading: 'The secure connection between servers could not be completed.',
    lead: 'Cloudflare could not establish HTTPS with the server behind this address, usually a certificate or TLS configuration problem on our side. Your own connection to Cloudflare was already secure.',
    note: 'There is nothing to change on your device.',
    retry: true,
    secondary: CONTACT,
  },
  {
    code: '526',
    name: 'Invalid SSL Certificate',
    kind: 'Edge error',
    tone: 'edge',
    title: '526 Invalid SSL Certificate — Ceptile Games',
    description: 'The origin server presented an expired or invalid security certificate.',
    heading: 'The server’s security certificate could not be validated.',
    lead: 'The certificate presented by the origin server was expired or invalid, so Cloudflare stopped the connection rather than pass it on.',
    note: 'This is our certificate to fix, not yours. Try again once we have renewed it.',
    retry: true,
    secondary: CONTACT,
  },
  {
    code: '530',
    name: 'Origin DNS Error',
    kind: 'Edge error',
    tone: 'edge',
    title: '530 Origin DNS Error — Ceptile Games',
    description: 'The origin server’s name could not be resolved to an address.',
    heading: 'The address of the site’s server could not be resolved.',
    lead: 'Cloudflare could not translate the origin server’s name into an IP address, so the request had nowhere to go. That is a DNS problem on our side.',
    note: 'Your connection is fine. Try again shortly.',
    retry: true,
    secondary: CONTACT,
  },

  /* ------------------------- Class templates ------------------------ */
  {
    code: '4xx',
    name: 'Client error',
    kind: 'Client error',
    tone: 'client',
    title: 'Request error (4xx) — Ceptile Games',
    description: 'The request could not be completed. The exact status code is shown in the diagnostics.',
    heading: 'This request could not be completed.',
    lead: 'The site answered, but it refused the request before any page was sent. An incorrect or expired address, an unsupported method or a limit on your connection are the usual causes.',
    note: 'If your browser was given a status code, the exact one is recorded in the diagnostics below.',
    primary: HOME,
    secondary: CONTACT,
    generic: true,
  },
  {
    code: '5xx',
    name: 'Server error',
    kind: 'Server error',
    tone: 'server',
    title: 'Server error (5xx) — Ceptile Games',
    description: 'Something on our side failed. Try again in a moment.',
    heading: 'Something on our side failed.',
    lead: 'A server behind this address could not finish the request. That is our fault, not something you did.',
    note: 'Try again in a moment. If the problem continues, the status and time below help us find it.',
    retry: true,
    secondary: CONTACT,
    generic: true,
  },
];

export const ERROR_ENTRIES: readonly ErrorEntry[] = ENTRIES;

/** Where the page for an entry lives. 404 also ships as /404.html for Pages. */
export function errorPagePath(entry: ErrorEntry): string {
  return entry.code === '404' ? '/404.html' : `/${entry.code}/`;
}

export function getError(code: string): ErrorEntry | undefined {
  return ENTRIES.find((entry) => entry.code === code);
}

/** Reason phrases for every status a browser can report, used by /4xx/ and /5xx/. */
export const HTTP_STATUS_NAMES: Record<string, string> = {
  '400': 'Bad Request',
  '401': 'Unauthorized',
  '402': 'Payment Required',
  '403': 'Forbidden',
  '404': 'Not Found',
  '405': 'Method Not Allowed',
  '406': 'Not Acceptable',
  '407': 'Proxy Authentication Required',
  '408': 'Request Timeout',
  '409': 'Conflict',
  '410': 'Gone',
  '411': 'Length Required',
  '412': 'Precondition Failed',
  '413': 'Content Too Large',
  '414': 'URI Too Long',
  '415': 'Unsupported Media Type',
  '416': 'Range Not Satisfiable',
  '417': 'Expectation Failed',
  '421': 'Misdirected Request',
  '422': 'Unprocessable Content',
  '425': 'Too Early',
  '426': 'Upgrade Required',
  '428': 'Precondition Required',
  '429': 'Too Many Requests',
  '431': 'Request Header Fields Too Large',
  '451': 'Unavailable For Legal Reasons',
  '500': 'Internal Server Error',
  '501': 'Not Implemented',
  '502': 'Bad Gateway',
  '503': 'Service Unavailable',
  '504': 'Gateway Timeout',
  '505': 'HTTP Version Not Supported',
  '506': 'Variant Also Negotiates',
  '507': 'Insufficient Storage',
  '508': 'Loop Detected',
  '510': 'Not Extended',
  '511': 'Network Authentication Required',
  '520': 'Web Server Returned an Unknown Error',
  '521': 'Web Server Is Down',
  '522': 'Connection Timed Out',
  '523': 'Origin Is Unreachable',
  '524': 'A Timeout Occurred',
  '525': 'SSL Handshake Failed',
  '526': 'Invalid SSL Certificate',
  '530': 'Origin DNS Error',
};

export const RETRY_TEXT = RETRY_LABEL;
