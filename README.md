# Project 17: XML Book Records

A book-record website that organises a sample collection of 18 books stored in XML and lets visitors browse the book details.

## How to run

**Easiest way:** open `index.html` by double-clicking it. It works in any modern browser (Chrome, Edge, Firefox) with no internet connection and nothing to install.

**Optional, using a local server:** in this folder, run `python -m http.server` and open http://localhost:8000. In this mode the site reads `data/books.xml` directly.

## Folder structure

```
xml-book-records/
├── index.html          Home page: introduction, totals, categories
├── catalogue.html      Table of all books, with a year filter, search and sorting
├── categories.html     Books grouped by category
├── book.html           Details of one selected book (book.html?id=BK001)
├── authors.html        Books by a selected author
├── structure.html      Record structure, validity rules, live validation check
├── css/style.css       One shared stylesheet
├── js/app.js           Loads the XML and builds every page
├── js/books-data.js    Embedded copy of books.xml (used when opened by double-click)
└── data/
    ├── books.xml       THE DATA: 18 book records
    ├── books.dtd       Document Type Definition (element order and nesting)
    └── books.xsd       XML Schema (data types and allowed values)
```

## How it works

1. All book data is in `data/books.xml`. Each `<book id="BK001">` holds `title`, `authors/author`, `publisher`, `year`, `category`, `language` and `description`.
2. `js/app.js` loads the XML and parses it with the browser's `DOMParser`. Each `<book>` element becomes a JavaScript object.
3. Each page has `<body data-page="...">`, which tells the script which content to build.
4. Browsers block `fetch()` for local files opened by double-click (`file://`). In that case the script uses `js/books-data.js`, an identical copy of the XML. On a web server it fetches `data/books.xml` itself.
5. `books.xml` is valid against both `books.dtd` and `books.xsd`.

## Requirements checklist

| # | Requirement | Where it is met |
|---|---|---|
| 1 | Home page introducing the collection | `index.html`: introduction and overview |
| 2 | Page listing all sample book records | `catalogue.html` |
| 3 | Detail page for a selected book | `book.html?id=...` |
| 4 | Unique book identifier | `id` attribute (BK001–BK018), shown on the table, the cards and the detail page |
| 5 | Title and author | Every record; several authors are supported |
| 6 | Publisher and publication year | Every record |
| 7 | Category and language | Every record |
| 8 | Description area | "Description" box on `book.html` |
| 9 | Table of the complete book list | Sortable table on `catalogue.html` |
| 10 | Category-wise display | `categories.html`, plus category cards on the home page |
| 11 | Page explaining a record's structure | `structure.html`: element table, a real XML record, the DTD |
| 12 | Rules for valid book information | `structure.html`: 10 rules, plus a live check of every record |
| 13 | Selection to view one book's details | Drop-down menu on `book.html` |
| 14 | Navigation between overview, catalogue and detail pages | Same navigation bar on every page, plus links from tables and cards |
| 15 | Consistent presentation with readable labels | Shared CSS; labelled fields (BOOK ID, TITLE, PUBLISHER…) |
| 16 | Total number of books | Home page stats, catalogue heading, categories page, footer |
| 17 | View books from a selected year | Year drop-down on `catalogue.html` (also `catalogue.html?year=1999`) |
| 18 | Books by a selected author | `authors.html` (drop-down and author list) |
| 19 | Return to home from every page | "← Book Records Home" bar, site name and Home link on every page |
| 20 | Footer saying it is a sample collection | Footer on every page |

**Minimum implementation:** 6 separate pages (3 required) with working navigation between them.

## Adding a new book

1. Copy a `<book>...</book>` block in `data/books.xml` and give it the next ID (e.g. `BK019`).
2. Follow the rules on the Record Structure page (allowed categories, languages and so on).
3. Paste the same updated XML into `js/books-data.js`, so the site still works when opened by double-click.
