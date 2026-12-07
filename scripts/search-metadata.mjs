// Search identity shared by HTML, social metadata and JSON-LD.
export const origin = 'https://frontiercpx.com';
export const brandName = 'Frontier Capital Partners';
export const homeTitle = 'Frontier Capital Partners | Business Funding & Capital Solutions';
export const homeDescription = 'Frontier Capital Partners connects ambitious businesses with capital, providing access to a network of funding partners and the expertise to support their growth.';
export const brandMark = '/assets/brand/frontier-mark.svg';
export const canonicalUrl = route => origin + (route === '/' ? '' : route);
export const searchTitle = (title, canonical) => canonical === '/' ? homeTitle : title + ' | ' + brandName;

const entities = {'amp':'&','lt':'<','gt':'>','quot':'"','#39':"'"};
const decode = s => s.replace(/&(amp|lt|gt|quot|#39);/g, (_, key) => entities[key]).trim();
export function structuredData({route, canonical, body, eligible}) {
  if (!eligible || route !== canonical) return '';
  const graph = [];
  if (route === '/') {
    graph.push({
      '@type': 'Organization', '@id': origin + '/#organization',
      name: brandName, url: canonicalUrl('/'), legalName: 'Frontier AI Group Limited',
      logo: origin + brandMark, email: 'enquiries@frontiercpx.com',
      description: homeDescription
    }, {
      '@type': 'WebSite', '@id': origin + '/#website',
      name: brandName, alternateName: 'frontiercpx.com', url: canonicalUrl('/'),
      publisher: {'@id': origin + '/#organization'}, inLanguage: 'en-GB'
    });
  }
  // Only mark up genuine, visible breadcrumbs with an existing parent route.
  const crumb = body.match(/<p class="breadcrumb"><a href="(\/solutions|\/services|\/sectors)">([^<]+)<\/a>\s*\/\s*([^<]+)<\/p>/);
  if (crumb && route.startsWith(crumb[1] + '/')) {
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: [
        {'@type': 'ListItem', position: 1, name: decode(crumb[2]), item: canonicalUrl(crumb[1])},
        {'@type': 'ListItem', position: 2, name: decode(crumb[3]), item: canonicalUrl(route)}
      ]
    });
  }
  if (!graph.length) return '';
  const json = JSON.stringify({'@context': 'https://schema.org', '@graph': graph}).replace(/</g, '\\u003c');
  return '<script type="application/ld+json">' + json + '</script>';
}
