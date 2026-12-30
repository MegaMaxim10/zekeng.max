# SEO And Social Metadata

SEO metadata is generated at build time for every page.

## Generated Tags

- `meta name="description"`
- `meta name="keywords"`
- `meta name="author"`
- `meta name="robots"`
- `link rel="canonical"`
- Open Graph:
  - `og:title`
  - `og:description`
  - `og:type`
  - `og:url`
  - `og:site_name`
  - `og:locale`
  - `og:image`, with `og:image:secure_url`, `og:image:type`, `og:image:width`, `og:image:height` and `og:image:alt` when the image is a local file
  - `article:published_time` (if provided)
  - `article:modified_time` (if provided)
- Twitter:
  - `twitter:card`
  - `twitter:title`
  - `twitter:description`
  - `twitter:image` and `twitter:image:alt`
  - `twitter:site` (if configured)
- JSON-LD:
  - `WebPage`
  - optional `Person` node

## Framework Defaults

Configured in `portfolio-config.json`:

```json
{
  "site": {
    "title": "My Portfolio",
    "description": "Default site description",
    "author": "Author Name",
    "keywords": ["portfolio", "research"]
  },
  "seo": {
    "siteUrl": "https://example.com",
    "defaultLocale": "en_US",
    "defaultType": "website",
    "defaultRobots": "index,follow",
    "defaultImage": "/assets/images/og-default.jpg",
    "twitterHandle": "@example",
    "organizationName": "Author Name",
    "sameAs": [
      "https://orcid.org/0000-0000-0000-0000",
      "https://www.linkedin.com/in/example"
    ]
  }
}
```

## Per-Page Overrides

Use `meta` in page JSON:

```json
{
  "meta": {
    "title": "Publications",
    "description": "Selected publications and outputs.",
    "tags": ["research", "publications"],
    "canonical": "/3-research/1-publications/publications.html",
    "image": "/assets/images/publications-og.jpg",
    "robots": "index,follow",
    "publishedTime": "2025-06-15T08:30:00Z",
    "modifiedTime": "2026-02-19T09:00:00Z",
    "social": {
      "title": "Publications | My Portfolio",
      "description": "Research papers and conference outputs.",
      "image": "/assets/images/publications-social.jpg",
      "type": "article",
      "card": "summary_large_image"
    }
  }
}
```

## Resolution Order

At build time, values resolve as:
1. page-level `meta.social.*` or `meta.*`
2. framework-level `seo.*` defaults
3. framework-level `site.*` defaults

Descriptions are automatically trimmed to an SEO-friendly length.

If page `meta.*` values contain content-reference tokens (`cfg`/`hook`), they are resolved first, before SEO generation.

If `seo.defaultImage` is omitted, the build falls back to `site.branding.favicon`.


## Link Previews (WhatsApp, Facebook, LinkedIn, X)

Messaging apps and social networks only display a preview image when `og:image` is an absolute `https://` URL. Set `seo.siteUrl` to the public address of the deployed site (without a trailing slash); the build then turns canonical, `og:url` and image paths into absolute URLs and prints a warning for every page whose social image is still relative.

- Pages with `meta.publishedTime` are published with `og:type` set to `article` (override with `meta.social.type`).
- Width, height and MIME type of local raster images (JPEG, PNG, GIF, WebP) are read at build time.
- The alternative text comes from `meta.social.imageAlt`, then `header.image.alt`, then the page title.
- For the best result on every platform, provide a landscape image of about 1200 x 630 pixels (ratio 1.91:1) under 300 KB through `meta.social.image`; SVG images are not displayed by these platforms.
