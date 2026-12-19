/* ==========================================================
   XML Book Records - main script (shared by every page)
   ----------------------------------------------------------
   1. Loads the book records from data/books.xml
   2. Converts each <book> element into a JavaScript object
   3. Builds the content of the current page

   Each HTML page tells this script which page it is with
   <body data-page="...">.
   ========================================================== */

"use strict";

/* Allowed values - the same rules as data/books.xsd */
const RULES = {
  idPattern: /^BK\d{3}$/,
  minYear: 1450,
  maxYear: new Date().getFullYear(),
  categories: ["Fiction", "Science", "Technology", "History", "Biography"],
  languages: ["English", "Hindi"],
  minDescription: 20,
  maxDescription: 500
};

/* ---------------------------------------------------------
   1. LOADING THE XML
   When the site runs on a web server (http/https) the real
   data/books.xml file is fetched. When the HTML file is simply
   double-clicked (file://), browsers block fetch(), so the
   identical copy stored in js/books-data.js is used instead.
   --------------------------------------------------------- */
async function loadXmlText() {
  if (location.protocol.startsWith("http")) {
    try {
      const response = await fetch("data/books.xml");
      if (response.ok) return { text: await response.text(), source: "data/books.xml" };
    } catch (err) {
      console.warn("Could not fetch books.xml, using embedded copy.", err);
    }
  }
  return { text: window.BOOKS_XML, source: "embedded copy of data/books.xml" };
}

/* Parse XML text into an XML DOM document */
function parseXml(text) {
  const doc = new DOMParser().parseFromString(text, "application/xml");
  if (doc.getElementsByTagName("parsererror").length) {
    throw new Error("books.xml is not well-formed XML.");
  }
  return doc;
}

/* Read the text of one child element, e.g. <title> */
function childText(node, tag) {
  const child = node.getElementsByTagName(tag)[0];
  return child ? child.textContent.trim() : "";
}

/* ---------------------------------------------------------
   2. XML -> JAVASCRIPT OBJECTS
   --------------------------------------------------------- */
function bookFromNode(node) {
  return {
    id: node.getAttribute("id") || "",
    title: childText(node, "title"),
    authors: Array.from(node.getElementsByTagName("author"))
      .map(a => a.textContent.trim()),
    publisher: childText(node, "publisher"),
    year: childText(node, "year"),
    category: childText(node, "category"),
    language: childText(node, "language"),
    description: childText(node, "description"),
    node: node
  };
}

async function loadCatalogue() {
  const { text, source } = await loadXmlText();
  const doc = parseXml(text);
  const books = Array.from(doc.getElementsByTagName("book")).map(bookFromNode);
  return { doc, books, source };
}

/* ---------------------------------------------------------
   SMALL HELPERS
   --------------------------------------------------------- */

/* Create an element: el("a", {href: "x"}, "text", otherNode) */
function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === null || value === undefined || value === false) continue;
    if (key === "class") node.className = value;
    else if (key === "text") node.textContent = value;
    else node.setAttribute(key, value);
  }
  for (const child of children.flat()) {
    if (child === null || child === undefined) continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
}

const $ = selector => document.querySelector(selector);
const param = name => new URLSearchParams(location.search).get(name);
const unique = list => [...new Set(list)];
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

const bookUrl = id => `book.html?id=${encodeURIComponent(id)}`;
const authorUrl = name => `authors.html?author=${encodeURIComponent(name)}`;
const yearUrl = year => `catalogue.html?year=${encodeURIComponent(year)}`;
const categoryUrl = cat => `categories.html#${encodeURIComponent(cat)}`;

function categoryPill(category) {
  return el("span", { class: `cat-pill cat-${category}` }, category);
}

/* Author names as links, joined with "&" */
function authorLinks(authors) {
  const out = [];
  authors.forEach((name, i) => {
    if (i > 0) out.push(" & ");
    out.push(el("a", { href: authorUrl(name) }, name));
  });
  return out;
}

/* A small card that summarises one book */
function bookCard(book) {
  return el("article", { class: `card cat-${book.category}` },
    el("div", {}, el("span", { class: "tag id" }, book.id)),
    el("h3", {}, el("a", { href: bookUrl(book.id) }, book.title)),
    el("div", { class: "meta" }, "by ", authorLinks(book.authors)),
    el("div", { class: "meta" }, `${book.publisher} · ${book.year} · ${book.language}`),
    el("div", { class: "card-foot" },
      categoryPill(book.category),
      el("a", { class: "btn small secondary", href: bookUrl(book.id) }, "View details")
    )
  );
}

/* Group books by a key, e.g. by category */
function groupBy(books, keyFn) {
  const map = new Map();
  books.forEach(book => {
    const key = keyFn(book);
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(book);
  });
  return map;
}

function allAuthors(books) {
  return unique(books.flatMap(b => b.authors)).sort((a, b) => a.localeCompare(b));
}

/* Fill a <select> with options [{value, label}] */
function fillSelect(select, options, selected) {
  options.forEach(o => {
    const option = el("option", { value: o.value }, o.label);
    if (String(o.value) === String(selected)) option.selected = true;
    select.append(option);
  });
}

/* Keep the address bar in step with a selection, without reloading */
function setParam(name, value) {
  const url = new URL(location.href);
  if (value) url.searchParams.set(name, value);
  else url.searchParams.delete(name);
  history.replaceState(null, "", url);
}

/* ---------------------------------------------------------
   3. PAGES
   --------------------------------------------------------- */

/* ===== HOME PAGE (req 1, 16) ===== */
function renderHome({ books }) {
  const categories = unique(books.map(b => b.category));
  const languages = unique(books.map(b => b.language));
  const years = books.map(b => Number(b.year));

  $("#stat-total").textContent = books.length;
  $("#stat-categories").textContent = categories.length;
  $("#stat-authors").textContent = allAuthors(books).length;
  $("#stat-span").textContent = `${Math.min(...years)}–${Math.max(...years)}`;
  $("#stat-languages").textContent = languages.join(" & ");

  /* Category overview cards */
  const grid = $("#category-overview");
  groupBy(books, b => b.category).forEach((list, cat) => {
    grid.append(el("article", { class: `card cat-${cat}` },
      el("div", {}, categoryPill(cat)),
      el("h3", {}, el("a", { href: categoryUrl(cat) }, cat)),
      el("div", { class: "meta" }, plural(list.length, "book")),
      el("div", { class: "meta" }, list.slice(0, 3).map(b => b.title).join(", ") + (list.length > 3 ? "…" : "")),
      el("div", { class: "card-foot" },
        el("a", { class: "btn small secondary", href: categoryUrl(cat) }, `Browse ${cat}`))
    ));
  });

  /* Decorative book spines in the hero, one per book, coloured by category */
  const colours = { Fiction: "#8a3b5c", Science: "#2b5f8f", Technology: "#4a5a1f", History: "#8a5a1f", Biography: "#5b3f8a" };
  const shelf = $("#hero-books");
  books.forEach((b, i) => shelf.append(el("span", {
    style: `height:${90 + ((i * 37) % 60)}px;background:${colours[b.category] || "#1d5c4d"}`,
    title: b.title
  })));
}

/* ===== CATALOGUE PAGE (req 2, 9, 16, 17) ===== */
function renderCatalogue({ books }) {
  const yearSelect = $("#year-filter");
  const searchBox = $("#search");
  const tbody = $("#book-table tbody");
  const count = $("#result-count");
  let sortKey = "id";
  let sortAsc = true;

  $("#total-books").textContent = books.length;

  /* Year options: every year that appears in the collection */
  const years = unique(books.map(b => b.year)).sort();
  fillSelect(yearSelect,
    [{ value: "", label: "All years" }, ...years.map(y => {
      const n = books.filter(b => b.year === y).length;
      return { value: y, label: `${y} (${plural(n, "book")})` };
    })],
    param("year") || "");

  function draw() {
    const year = yearSelect.value;
    const query = searchBox.value.trim().toLowerCase();

    let rows = books.filter(b =>
      (!year || b.year === year) &&
      (!query || [b.title, b.authors.join(" "), b.publisher, b.id].join(" ").toLowerCase().includes(query))
    );

    rows.sort((a, b) => {
      const va = sortKey === "authors" ? a.authors[0] : a[sortKey];
      const vb = sortKey === "authors" ? b.authors[0] : b[sortKey];
      return (sortAsc ? 1 : -1) * String(va).localeCompare(String(vb), undefined, { numeric: true });
    });

    tbody.replaceChildren();
    if (!rows.length) {
      tbody.append(el("tr", {}, el("td", { colspan: 8, class: "empty" }, "No books match this selection.")));
    }
    rows.forEach(b => tbody.append(el("tr", {},
      el("td", {}, el("span", { class: "tag id" }, b.id)),
      el("td", { class: "title-cell" }, el("a", { href: bookUrl(b.id) }, b.title)),
      el("td", {}, authorLinks(b.authors)),
      el("td", {}, b.publisher),
      el("td", {}, el("a", { href: yearUrl(b.year) }, b.year)),
      el("td", {}, categoryPill(b.category)),
      el("td", {}, b.language),
      el("td", {}, el("a", { class: "btn small secondary", href: bookUrl(b.id) }, "View"))
    )));

    count.textContent = year
      ? `${plural(rows.length, "book")} published in ${year}`
      : `Showing ${rows.length} of ${books.length} books`;

    /* Year heading above the table */
    $("#table-caption").textContent = year
      ? `Books published in ${year}`
      : "Complete list of book records";

    setParam("year", year);
  }

  /* Click a column heading to sort */
  document.querySelectorAll("#book-table thead button").forEach(btn => {
    btn.addEventListener("click", () => {
      const key = btn.dataset.sort;
      sortAsc = sortKey === key ? !sortAsc : true;
      sortKey = key;
      document.querySelectorAll("#book-table thead th").forEach(th => th.removeAttribute("aria-sort"));
      btn.parentElement.setAttribute("aria-sort", sortAsc ? "ascending" : "descending");
      document.querySelectorAll("#book-table thead button .arrow").forEach(s => (s.textContent = ""));
      btn.querySelector(".arrow").textContent = sortAsc ? " ▲" : " ▼";
      draw();
    });
  });

  yearSelect.addEventListener("change", draw);
  searchBox.addEventListener("input", draw);
  $("#clear-filters").addEventListener("click", () => {
    yearSelect.value = "";
    searchBox.value = "";
    draw();
  });

  draw();
}

/* ===== CATEGORIES PAGE (req 10) ===== */
function renderCategories({ books }) {
  const jump = $("#category-jump");
  const holder = $("#category-sections");
  const groups = groupBy(books, b => b.category);

  /* Show categories in the official order from the rules */
  RULES.categories.filter(c => groups.has(c)).forEach(cat => {
    const list = groups.get(cat).sort((a, b) => a.title.localeCompare(b.title));
    jump.append(el("a", { href: `#${cat}` },
      el("span", { class: `cat-pill cat-${cat}` }, `${cat} (${list.length})`)));

    holder.append(el("section", { class: `category-block cat-${cat}`, id: cat },
      el("h2", {}, cat, el("span", { class: "count-note" }, plural(list.length, "book"))),
      el("div", { class: "grid" }, list.map(bookCard))
    ));
  });

  $("#category-total").textContent =
    `${books.length} books across ${groups.size} categories`;

  /* Re-scroll after the sections exist, if the URL had a #category */
  if (location.hash) {
    const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (target) target.scrollIntoView();
  }
}

/* ===== BOOK DETAIL PAGE (req 3-8, 13, 15) ===== */
function renderBook({ books }) {
  const select = $("#book-select");
  const holder = $("#book-detail");

  fillSelect(select, books.map(b => ({ value: b.id, label: `${b.id} — ${b.title}` })));

  function show(id) {
    const index = books.findIndex(b => b.id === id);
    holder.replaceChildren();

    if (index === -1) {
      holder.append(el("p", { class: "notice" },
        `No book with the identifier "${id}" exists in this sample collection. Please choose a book from the list above.`));
      return;
    }

    const book = books[index];
    select.value = book.id;
    setParam("id", book.id);
    document.title = `${book.title} | XML Book Records`;
    $("#crumb-current").textContent = book.title;

    /* Record fields with readable labels */
    const fields = [
      ["Book ID", el("span", { class: "tag id" }, book.id)],
      ["Title", book.title],
      [book.authors.length > 1 ? "Authors" : "Author", authorLinks(book.authors)],
      ["Publisher", book.publisher],
      ["Publication year", el("a", { href: yearUrl(book.year), title: `All books from ${book.year}` }, book.year)],
      ["Category", el("a", { href: categoryUrl(book.category) }, categoryPill(book.category))],
      ["Language", book.language]
    ];
    const dl = el("dl", { class: "record" });
    fields.forEach(([label, value]) => dl.append(el("dt", {}, label), el("dd", {}, value)));

    const prev = books[index - 1];
    const next = books[index + 1];

    holder.append(
      el("article", { class: `detail cat-${book.category}` },
        el("div", { class: "cover", "aria-hidden": "true" },
          el("div", { class: "cover-title" }, book.title),
          el("div", { class: "cover-author" }, book.authors.join(" & "))
        ),
        el("div", { class: "detail-body" },
          el("span", { class: "tag id" }, `Record ${index + 1} of ${books.length}`),
          el("h1", { style: "margin-top:.5rem" }, book.title),
          el("p", { class: "lead", style: "margin:0" }, "by ", authorLinks(book.authors)),
          dl,
          el("section", { class: "description-box" },
            el("h3", {}, "Description"),
            el("p", {}, book.description)
          )
        )
      ),
      el("nav", { class: "pager", "aria-label": "Previous and next book" },
        prev ? el("a", { class: "btn secondary", href: bookUrl(prev.id) }, `← ${prev.title}`) : el("span"),
        el("a", { class: "btn secondary", href: "catalogue.html" }, "Back to catalogue"),
        next ? el("a", { class: "btn secondary", href: bookUrl(next.id) }, `${next.title} →`) : el("span")
      )
    );

    /* Other books by the same author(s) */
    const related = books.filter(b => b.id !== book.id && b.authors.some(a => book.authors.includes(a)));
    if (related.length) {
      holder.append(el("h2", {}, "More by the same author"), el("div", { class: "grid" }, related.map(bookCard)));
    }
  }

  select.addEventListener("change", () => show(select.value));
  show(param("id") || books[0].id);
}

/* ===== AUTHORS PAGE (req 18) ===== */
function renderAuthors({ books }) {
  const select = $("#author-select");
  const result = $("#author-result");
  const list = $("#author-list");
  const authors = allAuthors(books);
  const booksBy = name => books.filter(b => b.authors.includes(name));

  fillSelect(select, [{ value: "", label: "— Choose an author —" },
    ...authors.map(a => ({ value: a, label: `${a} (${booksBy(a).length})` }))]);

  /* Directory of every author */
  authors.forEach(a => list.append(el("li", {},
    el("a", { href: authorUrl(a), "data-author": a }, a), ` — ${plural(booksBy(a).length, "book")}`)));

  list.addEventListener("click", e => {
    const link = e.target.closest("a[data-author]");
    if (!link) return;
    e.preventDefault();
    show(link.dataset.author);
    result.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  function show(name) {
    result.replaceChildren();
    setParam("author", name);
    select.value = authors.includes(name) ? name : "";

    if (!name) {
      result.append(el("p", { class: "empty" }, "Select an author above to list their books."));
      return;
    }
    const found = booksBy(name);
    if (!found.length) {
      result.append(el("p", { class: "notice" }, `No books by "${name}" in this sample collection.`));
      return;
    }
    result.append(
      el("h2", {}, `Books by ${name} `, el("span", { class: "count-note" }, plural(found.length, "book"))),
      el("div", { class: "grid" }, found.map(bookCard))
    );
  }

  select.addEventListener("change", () => show(select.value));
  show(param("author") || "");
}

/* ===== STRUCTURE PAGE (req 11, 12) ===== */

/* Check one book against every rule; returns a list of problems */
function validateBook(book, allBooks) {
  const problems = [];
  if (!RULES.idPattern.test(book.id)) problems.push("ID must be BK + 3 digits");
  if (allBooks.filter(b => b.id === book.id).length > 1) problems.push("ID is not unique");
  if (!book.title) problems.push("title is empty");
  if (!book.authors.length || book.authors.some(a => !a)) problems.push("needs at least one author");
  if (!book.publisher) problems.push("publisher is empty");
  const y = Number(book.year);
  if (!/^\d{4}$/.test(book.year) || y < RULES.minYear || y > RULES.maxYear)
    problems.push(`year must be ${RULES.minYear}–${RULES.maxYear}`);
  if (!RULES.categories.includes(book.category)) problems.push("unknown category");
  if (!RULES.languages.includes(book.language)) problems.push("unknown language");
  if (book.description.length < RULES.minDescription || book.description.length > RULES.maxDescription)
    problems.push(`description must be ${RULES.minDescription}–${RULES.maxDescription} characters`);
  return problems;
}

/* Colour an XML string for display */
function highlightXml(xml) {
  const escaped = xml.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  /* Attributes first, so the class="..." added below is not coloured again */
  return escaped
    .replace(/([\w-]+)=("[^"]*")/g, '<span class="a">$1</span>=$2')
    .replace(/(&lt;!--[\s\S]*?--&gt;)/g, '<span class="c">$1</span>')
    .replace(/(&lt;\/?)([\w-]+)/g, '$1<span class="t">$2</span>');
}

function renderStructure({ books, source }) {
  /* A real record taken straight from the XML file */
  const sample = books.find(b => b.authors.length > 1) || books[0];
  const xml = "  " + new XMLSerializer().serializeToString(sample.node)
    .replace(/ xmlns="[^"]*"/, "");
  $("#sample-record").innerHTML = highlightXml(xml);
  $("#sample-caption").textContent = `Record ${sample.id} as stored in data/books.xml`;

  /* Fill the allowed values in the rules list */
  $("#rule-categories").textContent = RULES.categories.join(", ");
  $("#rule-languages").textContent = RULES.languages.join(", ");
  $("#rule-max-year").textContent = RULES.maxYear;

  /* Run every record through the rules */
  const tbody = $("#validation-table tbody");
  let validCount = 0;
  books.forEach(b => {
    const problems = validateBook(b, books);
    if (!problems.length) validCount++;
    tbody.append(el("tr", {},
      el("td", {}, el("span", { class: "tag id" }, b.id)),
      el("td", {}, el("a", { href: bookUrl(b.id) }, b.title)),
      el("td", {}, problems.length
        ? el("span", { class: "fail" }, "✗ " + problems.join("; "))
        : el("span", { class: "ok" }, "✓ Valid"))
    ));
  });
  $("#validation-summary").textContent =
    `${validCount} of ${books.length} records pass every rule (data read from ${source}).`;
}

/* ---------------------------------------------------------
   START: run the renderer for this page
   --------------------------------------------------------- */
const PAGES = {
  home: renderHome,
  catalogue: renderCatalogue,
  categories: renderCategories,
  book: renderBook,
  authors: renderAuthors,
  structure: renderStructure
};

document.addEventListener("DOMContentLoaded", async () => {
  /* Footer total on every page (req 16, 20) */
  try {
    const data = await loadCatalogue();
    document.querySelectorAll(".js-total").forEach(n => (n.textContent = data.books.length));
    const render = PAGES[document.body.dataset.page];
    if (render) render(data);
  } catch (err) {
    console.error(err);
    const main = document.querySelector("main .container");
    if (main) main.prepend(el("p", { class: "notice" }, `Could not load the book records: ${err.message}`));
  }
});
