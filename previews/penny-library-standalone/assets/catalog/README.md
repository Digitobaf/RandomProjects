# Literary catalog source

These are clean title/author CSVs prepared for The Penny Library. The 2012 edition is activated for new requests through the local `assets/real-books.js` file.

- `literary-canon-all-editions.csv`: 1,318 distinct title/author pairs across the source editions.
- `literary-canon-2012.csv`: the 1,001 entries marked as included in the 2012 edition.

Source: [Temporal Communities — 1001 Books](https://github.com/temporal-communities/1001-books), compiled by Jonas Rohe, Viktor J. Illmer, Lisa Poggel and Frank Fischer. Their metadata project draws on Peter Boxall's *1001 Books You Must Read Before You Die*. The repository licenses its dataset under CC0 1.0; the original license is included as `CC0-1.0.txt`.

This is mainly a literary-fiction reading canon. It is a curated selection, not an objective importance ranking. Order is retained from the source and is not a rank. The all-editions file includes works added to or removed from different editions. The 2018 flag marks 1,003 rows in the source, so it is not presented here as an exact 1,001-book subset.

Only titles and authors are included in the CSVs. Changes are limited to trimming surrounding whitespace and normalizing Unicode to NFC. Original punctuation and accents remain. No descriptions or book text are included. There are no missing titles/authors and no duplicate title/author pairs. Some distinct works share a title: an eventual import must retain author/work identity rather than silently merging these works by title.

The raw source SHA-256 and retrieval date are in `catalog-provenance.json`. `assets/real-books.js` contains the active new-request title/author records. Edit that plain JavaScript data file to change the runtime catalog. The original fictional titles in `assets/data.js` remain accepted as compatibility entries for saved requests; editable availability and card rules also remain in that file.

For a broader fiction/nonfiction ranking, [The Greatest Books](https://thegreatestbooks.org/) aggregates best-of lists (759 lists shown when checked on 2026-12-13). It is a useful discovery source; this handoff does not redistribute its ranked database.

The active missing-book pool now contains 334 titles outside the 2012 collection: 80 previously editable selections and 254 distinct works from this all-editions CSV. `missing-pool-provenance.json` records the added works and their authors. These remain outside the lending catalog. Together with the 1,001 active catalog titles, they form a 1,335-title persistent draw cycle; requests are not reused before that cycle is exhausted.

Publication years were added to 913 active records from the Wikidata work IDs on 2026-12-14. `publication-years-provenance.json` records each returned date, work ID and correction. These use the earliest recorded P577 date, which can reflect an edition or serialization and has not been independently checked for every work. The known Thérèse Raquin later-edition discrepancy is corrected to its original 1867 publication. The other 88 years remain blank rather than invented. Titles, authors, availability rules and the draw pool are unchanged.
