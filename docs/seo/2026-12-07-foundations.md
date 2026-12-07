# SEO foundations — 7 December 2026

Plan actions T03/T04 implemented in this branch; T05 adds build-time metadata evidence; T07 still requires successful build, preview and explicit release approval.

- Brand-first homepage title and aligned description, Open Graph and Twitter titles.
- Visible homepage company identification without changing the campaign strapline.
- Homepage Organization and WebSite JSON-LD. The operating company and email are already disclosed in the current public site source. No unverified office address, phone, regulatory status, reviews, partners or external profile claims added.
- BreadcrumbList for visible, supported parent links only; no invented hierarchy. Favicon and schema logo use the existing homepage F artwork and established navy token.
- Preserve existing robots, sitemap, canonical and preview policies. Search crawlers remain permitted in production; selected training crawlers remain blocked.
- Add build-time check of metadata, structured data, sitemap membership, icons and duplicate title/description reporting. Existing link, H1, form and visibility checks remain in place.

Release gate: run npm ci, VERCEL_ENV=production npm run build, npm test, and preview build; inspect the actual preview homepage and forms without submitting real leads. Verify deployed robots.txt, sitemap, canonical host redirects and X-Robots-Tag after approval. Confirm Search Console ownership, live indexing, Core Web Vitals and attribution separately. Do not merge or deploy production without Andy's approval. Rollback: revert this isolated commit or redeploy the last verified production release.

References: https://developers.google.com/search/docs/appearance/site-names and https://developers.google.com/search/docs/appearance/structured-data/breadcrumb .

## Favicon refinement

Use the original campaign F vector, white on a solid deep navy (#071225) square. Increase the mark from 128/192 to 152/192 of the icon height (18.75% larger). Compared the plain and subtle horizon treatments at 16px; omit the arc for maximum legibility. Add PNG fallbacks at 16, 32 and 48 pixels and a 180px Apple touch icon. All generated pages reference these plus the scalable SVG. The 192px SVG remains the Organisation logo. No change to page artwork or crawler controls. No web manifest added because the site is not being converted to a PWA.
