function setMeta(attr: "name" | "property", key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    el.setAttribute("data-kk", "1");
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

export interface SeoInput {
  title: string;
  description: string;
  canonical?: string;
  image?: string | null;
  type?: string;
  jsonLd?: object | null;
}

export function applySeo(s: SeoInput) {
  document.title = s.title;
  setMeta("name", "description", s.description);
  setMeta("property", "og:title", s.title);
  setMeta("property", "og:description", s.description);
  setMeta("property", "og:type", s.type ?? "website");
  setMeta("property", "og:site_name", "KabarKonstruksi");
  setMeta("property", "og:locale", "id_ID");
  if (s.canonical) setMeta("property", "og:url", s.canonical);
  if (s.image) setMeta("property", "og:image", s.image);
  setMeta("name", "twitter:card", s.image ? "summary_large_image" : "summary");

  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (s.canonical) {
    if (!link) {
      link = document.createElement("link");
      link.rel = "canonical";
      document.head.appendChild(link);
    }
    link.href = s.canonical;
  } else if (link) link.remove();

  document.getElementById("kk-jsonld")?.remove();
  if (s.jsonLd) {
    const script = document.createElement("script");
    script.type = "application/ld+json";
    script.id = "kk-jsonld";
    script.textContent = JSON.stringify(s.jsonLd);
    document.head.appendChild(script);
  }
}

export function clearArticleSeo() {
  document.getElementById("kk-jsonld")?.remove();
  document.head.querySelector('link[rel="canonical"]')?.remove();
}
