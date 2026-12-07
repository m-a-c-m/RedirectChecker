# ↪️ Redirect Checker — Free Online Tool

**Free redirect checker.** Follow every HTTP redirect of a URL and see each status code, the Location header and the final destination. No sign-up, no ads, no API key.

🌐 **Live demo:** [miguelacm.es/tools/redirect-checker](https://miguelacm.es/tools/redirect-checker)

[![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=next.js)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?logo=typescript)](https://www.typescriptlang.org)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?logo=tailwindcss)](https://tailwindcss.com)
[![License: MIT](https://img.shields.io/badge/License-MIT-green)](LICENSE)

---

## ✨ Features

- **↪️ Every hop:** Follow each redirect one by one and read its status code and Location header.
- **🎯 Final destination:** Find where the chain ends, how many hops it takes and whether the final URL is HTTPS.
- **🔁 Loop and error detection:** Reports redirect loops, chains longer than 10 hops, invalid Location headers and unreachable servers.
- **🛡 Public addresses only:** Loopback, private and link-local addresses are refused, and every hop is checked before it is requested, so the server cannot be used to probe internal networks.
- **⚡ Rate limited:** 10 checks per minute per client IP.
- **📦 Embeddable:** Use it as an iframe on any website.
- **📄 Open source:** MIT license, use it freely.

---

## 🚀 Quick start

```bash
git clone https://github.com/m-a-c-m/RedirectChecker.git
cd RedirectChecker
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000), type a URL such as `https://example.com` and press **Check**. A URL without a scheme is treated as `https://`.

### Environment variables (optional)

```env
NEXT_PUBLIC_SITE_URL=https://miguelacm.es/tools/redirect-checker
NEXT_PUBLIC_EMBED_URL=https://miguelacm.es/embed/redirect-checker
```

### API

```
GET /api/redirect?url=https://example.com
```

Returns JSON with `inputUrl`, `finalUrl`, `hops`, `chain` (each hop with `url`, `status`, `statusText`, `ms` and `location`), `isHttps`, `loop` and `error` when the chain could not be followed. Responses are `400` for an invalid or non-public URL, `429` when the rate limit is reached.

---

## 📦 Embed on your website

### Iframe

```html
<iframe
  src="https://miguelacm.es/embed/redirect-checker"
  width="100%"
  height="700"
  style="border:none;border-radius:12px;"
  title="Redirect Checker — miguelacm.es"
  loading="lazy"
></iframe>
```

### Link with attribution

```html
<a href="https://miguelacm.es/tools/redirect-checker" target="_blank" rel="noopener">
  Redirect Checker — free tool by MACM
</a>
```

---

## 🛠 Tech Stack

| Technology | Version | Purpose |
|---|---|---|
| [Next.js](https://nextjs.org) | 16 | React framework + API route |
| [TypeScript](https://www.typescriptlang.org) | 5 | Type safety |
| [Tailwind CSS](https://tailwindcss.com) | 4 | Styling |
| [Zod](https://zod.dev) | 4 | Input validation |
| [react-icons](https://react-icons.github.io/react-icons/) | 5 | Icons |

---

## 📄 License

MIT © [Miguel Ángel Colorado Marin (MACM)](https://miguelacm.es)

Built by **[MACM](https://miguelacm.es)**, Full Stack Developer & Cybersecurity Specialist from Guadalajara, Spain.

- 🌐 Portfolio: [miguelacm.es](https://miguelacm.es)
- 💼 LinkedIn: [linkedin.com/in/macm](https://www.linkedin.com/in/macm/)
- 🐙 GitHub: [github.com/m-a-c-m](https://github.com/m-a-c-m)
