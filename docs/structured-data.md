# Structured data

The `structuredData()` helper generates Organization, WebSite, WebPage and (when supplied) BreadcrumbList JSON-LD. The `schema` front matter field adds one page-specific entity to the graph. The entity URL and ID default to the page canonical and its `#entity` fragment. Production indexable pages emit the graph. Preview pages also emit it for inspection except explicitly noindex, draft or sample pages.

Use real, visible, verified information only. Do not paste placeholder event details into a production page. Add appropriate fields and validate them before launch.

## Band page

```yaml
schema:
  '@type': MusicGroup
  name: 'REPLACE WITH OFFICIAL BAND NAME'
  # genre: 'Verified genre'
  # sameAs: ['https://official-band-domain.example/']
```

## Festival edition

The following is a field map, not a publishable front matter example. Replace every placeholder and add relevant properties as needed. The page itself must visibly describe the same event.

```yaml
schema:
  '@type': MusicEvent
  name: 'REPLACE WITH VERIFIED EVENT NAME'
  startDate: 'REPLACE WITH VERIFIED ISO DATE OR DATETIME WITH OFFSET'
  endDate: 'REPLACE WITH VERIFIED ISO DATE OR DATETIME WITH OFFSET'
  eventStatus: 'https://schema.org/EventScheduled'
  eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode'
  location:
    '@type': Place
    name: 'VERIFIED VENUE NAME'
    address:
      '@type': PostalAddress
      streetAddress: 'VERIFIED STREET ADDRESS'
      addressLocality: 'Atlanta'
      addressRegion: 'GA'
      postalCode: 'VERIFIED ZIP'
      addressCountry: 'US'
  organizer:
    '@id': 'https://progpowerusa.com/#organization'
  # image: ['ABSOLUTE PUBLIC IMAGE URL']
  # performer: [{ '@type': MusicGroup, name: 'VERIFIED PERFORMER' }]
  # offers:
  #   '@type': Offer
  #   url: 'VERIFIED TICKET PAGE'
  #   price: VERIFIED_NUMERIC_PRICE
  #   priceCurrency: USD
  #   availability: 'https://schema.org/InStock'
```

Update the organizer ID if the canonical origin changes. Supply actual ticket availability, event status and event image where relevant. The starter intentionally does not fabricate any of these fields. Event schema can be valid without qualifying for Google event rich results; check Google's current eligibility guidance.

## News page

```yaml
ogType: article
schema:
  '@type': NewsArticle
  headline: 'VERIFIED HEADLINE'
  datePublished: 'VERIFIED ISO TIMESTAMP'
  dateModified: 'VERIFIED ISO TIMESTAMP'
  # image: ['ABSOLUTE PUBLIC IMAGE URL']
  author:
    '@type': Organization
    name: ProgPower USA
```

References: https://schema.org/MusicEvent · https://schema.org/MusicGroup · https://developers.google.com/search/docs/appearance/structured-data/event · https://search.google.com/test/rich-results
