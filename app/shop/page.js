"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { productUrl } from "@/lib/productUrl";
import { useWishlist } from "@/contexts/WishlistContext";
import {
  getProductAvailableStock,
  hasLowStockInventory,
} from "@/lib/storefrontTaxonomy";

const EMPTY_FACETS = { categories: [], brands: [], genders: [], sizes: [], seasons: [], fragranceFamilies: [], concentrations: [] };
const DEFAULT_FILTERS = { category: "", brand: "", gender: "", size: "", season: "", fragranceFamily: "", concentration: "", note: "", minPrice: "", maxPrice: "", available: false };
const REFERENCE_CATEGORIES = ["Body Mist", "Candle", "Gift Set", "Miniature", "Perfume Oil"];
const SCENT_QUIZ_BUDGETS = [
  { value: "", label: "Any budget", minPrice: "", maxPrice: "" },
  { value: "under-2000", label: "Under ৳2,000", minPrice: "", maxPrice: "1999" },
  { value: "2000-4999", label: "৳2,000–৳4,999", minPrice: "2000", maxPrice: "4999" },
  { value: "5000-plus", label: "৳5,000 and above", minPrice: "5000", maxPrice: "" },
];
const SORT_OPTIONS = [
  { value: "newest", label: "What’s new" },
  { value: "top-selling", label: "Top selling products" },
  { value: "price-asc", label: "Price: low to high" },
  { value: "price-desc", label: "Price: high to low" },
];

function formatPrice(price) {
  return Number(price || 0).toLocaleString("en-BD", { maximumFractionDigits: 0 });
}

function ShopIcon({ type }) {
  const icon = type === "filter"
    ? <><path d="M4 6h16M4 12h16M4 18h16" /><circle cx="9" cy="6" r="2" fill="currentColor" /><circle cx="15" cy="12" r="2" fill="currentColor" /><circle cx="11" cy="18" r="2" fill="currentColor" /></>
    : <><path d="M7 4v16m0 0-3-3m3 3 3-3M14 6h6M14 12h6M14 18h6" /></>;
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{icon}</svg>;
}

function ProductCard({ product }) {
  const { isSaved, toggle } = useWishlist();
  const image = product.images?.[0];
  const saved = isSaved(product._id);
  const discounted = product.compareAtPrice > product.price;
  const availableStock = getProductAvailableStock(product);

  return (
    <article className="store-shop-card">
      <Link href={productUrl(product)} className="store-shop-card-image">
        {image
          ? <Image src={image.url} alt={image.alt || product.name} fill sizes="(max-width: 640px) 46vw, (max-width: 1000px) 30vw, 22vw" unoptimized />
          : <span className="store-shop-no-image" aria-hidden="true">Z</span>}
        {discounted && <span className="store-shop-sale">{Math.round((1 - product.price / product.compareAtPrice) * 100)}% off</span>}
        {availableStock <= 0
          ? <span className="store-shop-stock">Out of stock</span>
          : hasLowStockInventory(product) && (
            <span className="store-shop-stock is-low">{product.variants?.length ? "Limited sizes" : `Only ${availableStock} left`}</span>
          )}
      </Link>
      <button
        type="button"
        className={`wishlist-button store-card-wishlist${saved ? " is-saved" : ""}`}
        aria-label={saved ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
        aria-pressed={saved}
        onClick={() => toggle(product)}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" fill={saved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" />
        </svg>
      </button>
      <div className="store-shop-card-info">
        <span className="store-product-category">{product.brand || product.fragranceFamily || product.category || "Fragrance"}</span>
        <Link href={productUrl(product)} className="store-shop-card-title">{product.name}</Link>
        <div className="store-product-prices">
          <strong>৳{formatPrice(product.price)}</strong>
          {discounted && <del>৳{formatPrice(product.compareAtPrice)}</del>}
        </div>
        <Link href={productUrl(product)} className="store-product-action">View details <span aria-hidden="true">→</span></Link>
      </div>
    </article>
  );
}

function FilterOptions({ title, values, selected, onChange }) {
  if (!values.length) return null;
  return (
    <details className="store-filter-group" open>
      <summary>{title}<span aria-hidden="true">+</span></summary>
      <div className="store-filter-options">
        {values.map((value) => (
          <button type="button" key={value} className={selected === value ? "is-selected" : ""} aria-pressed={selected === value} onClick={() => onChange(selected === value ? "" : value)}>
            <span>{value}</span>{selected === value && <span aria-hidden="true">✓</span>}
          </button>
        ))}
      </div>
    </details>
  );
}

function ScentQuizChoices({ label, options, selected, onChange }) {
  return (
    <div className="store-scent-quiz-choices" role="group" aria-label={label}>
      {options.map((option) => (
        <button type="button" key={option.value || "any"} className={selected === option.value ? "is-selected" : ""} aria-pressed={selected === option.value} onClick={() => onChange(option.value)}>
          {option.label}
        </button>
      ))}
    </div>
  );
}

function ShopCatalog() {
  const searchParams = useSearchParams();
  const [catalog, setCatalog] = useState({ key: "", products: [], facets: EMPTY_FACETS, total: 0, pages: 0, error: "" });
  const q = searchParams.get("q") || "";
  const [sort, setSort] = useState(() => searchParams.get("sort") || "newest");
  const [collection, setCollection] = useState(() => searchParams.get("collection") || "");
  const [filters, setFilters] = useState(() => ({
    ...DEFAULT_FILTERS,
    category: searchParams.get("category") || "",
    brand: searchParams.get("brand") || "",
    gender: searchParams.get("gender") || "",
    size: searchParams.get("size") || "",
    season: searchParams.get("season") || "",
    fragranceFamily: searchParams.get("fragranceFamily") || "",
    concentration: searchParams.get("concentration") || "",
    note: searchParams.get("note") || "",
    minPrice: searchParams.get("minPrice") || "",
    maxPrice: searchParams.get("maxPrice") || "",
  }));
  const [draftFilters, setDraftFilters] = useState(filters);
  const [page, setPage] = useState(1);
  const [sheet, setSheet] = useState("");
  const [scentQuizOpen, setScentQuizOpen] = useState(false);
  const [scentQuizStep, setScentQuizStep] = useState(0);
  const [scentQuizAnswers, setScentQuizAnswers] = useState({ fragranceFamily: "", gender: "", budget: "" });
  const requestKey = useMemo(() => {
    const params = new URLSearchParams({ page: String(page), limit: "24", sort });
    if (q.trim()) params.set("q", q.trim());
    if (collection) params.set("collection", collection);
    Object.entries(filters).forEach(([key, value]) => {
      if (value) params.set(key, String(value));
    });
    return params.toString();
  }, [page, sort, q, collection, filters]);
  const currentCatalog = catalog.key === requestKey ? catalog : null;
  const products = currentCatalog?.products || [];
  const facets = currentCatalog?.facets || EMPTY_FACETS;
  const total = currentCatalog?.total || 0;
  const pages = currentCatalog?.pages || 0;
  const error = currentCatalog?.error || "";
  const loading = !currentCatalog;
  const activeFilterCount = useMemo(() => Object.entries(filters).filter(([key, value]) => key !== "available" && Boolean(value)).length + Number(filters.available), [filters]);
  const activeCollection = filters.category ? "__category__" : (!collection && sort === "top-selling" ? "bestsellers" : collection);
  const categories = [...new Set([...facets.categories, ...REFERENCE_CATEGORIES])];

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/products?${requestKey}`, { signal: controller.signal })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok || data.error) throw new Error(data.error || "Failed to load fragrances.");
        return data;
      })
      .then((data) => {
        setCatalog({
          key: requestKey,
          products: data.products || [],
          total: data.total || 0,
          pages: data.pages || 0,
          facets: data.facets || EMPTY_FACETS,
          error: "",
        });
      })
      .catch((fetchError) => {
        if (fetchError.name !== "AbortError") {
          setCatalog({ key: requestKey, products: [], total: 0, pages: 0, facets: EMPTY_FACETS, error: fetchError.message || "Failed to load fragrances." });
        }
      });

    return () => controller.abort();
  }, [requestKey]);

  function updateFilters(update) {
    setDraftFilters((previous) => ({ ...previous, ...update }));
  }

  function applyFilters() {
    setFilters(draftFilters);
    setPage(1);
    setSheet("");
  }

  function clearFilters() {
    setDraftFilters(DEFAULT_FILTERS);
    setFilters(DEFAULT_FILTERS);
    setPage(1);
  }

  function selectCollection(value) {
    setCollection(value === "bestsellers" ? "" : value);
    setSort(value === "bestsellers" ? "top-selling" : "newest");
    setFilters((previous) => ({ ...previous, category: "" }));
    setDraftFilters((previous) => ({ ...previous, category: "" }));
    setPage(1);
  }

  function selectCategory(value) {
    const category = filters.category === value ? "" : value;
    setCollection("");
    setSort("newest");
    setFilters((previous) => ({ ...previous, category }));
    setDraftFilters((previous) => ({ ...previous, category }));
    setPage(1);
  }

  function selectSort(value) {
    setSort(value);
    setPage(1);
    setSheet("");
  }

  function startScentQuiz() {
    setScentQuizAnswers({ fragranceFamily: "", gender: "", budget: "" });
    setScentQuizStep(0);
    setScentQuizOpen(true);
  }

  function applyScentQuiz() {
    const budget = SCENT_QUIZ_BUDGETS.find((option) => option.value === scentQuizAnswers.budget) || SCENT_QUIZ_BUDGETS[0];
    const nextFilters = {
      ...DEFAULT_FILTERS,
      fragranceFamily: scentQuizAnswers.fragranceFamily,
      gender: scentQuizAnswers.gender,
      minPrice: budget.minPrice,
      maxPrice: budget.maxPrice,
    };
    setFilters(nextFilters);
    setDraftFilters(nextFilters);
    setCollection("");
    setSort("newest");
    setPage(1);
    setScentQuizOpen(false);
    requestAnimationFrame(() => document.getElementById("store-shop-results")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  const filterPanel = (
    <div className="store-filter-content">
      <FilterOptions title="Category" values={categories} selected={draftFilters.category} onChange={(category) => updateFilters({ category })} />
      <FilterOptions title="Gender" values={facets.genders} selected={draftFilters.gender} onChange={(gender) => updateFilters({ gender })} />
      <FilterOptions title="Brand" values={facets.brands} selected={draftFilters.brand} onChange={(brand) => updateFilters({ brand })} />
      <FilterOptions title="Fragrance family" values={facets.fragranceFamilies} selected={draftFilters.fragranceFamily} onChange={(fragranceFamily) => updateFilters({ fragranceFamily })} />
      <FilterOptions title="Concentration" values={facets.concentrations} selected={draftFilters.concentration} onChange={(concentration) => updateFilters({ concentration })} />
      <details className="store-filter-group" open>
        <summary>Scent note<span aria-hidden="true">+</span></summary>
        <div className="store-note-search">
          <label>
            Search top, heart, or base notes
            <input type="search" value={draftFilters.note} placeholder="Try oud, rose, or vanilla" onChange={(event) => updateFilters({ note: event.target.value })} />
          </label>
        </div>
      </details>
      <details className="store-filter-group" open>
        <summary>Price range<span aria-hidden="true">+</span></summary>
        <div className="store-price-inputs">
          <label>From ৳<input type="number" min="0" value={draftFilters.minPrice} onChange={(event) => updateFilters({ minPrice: event.target.value })} /></label>
          <label>To ৳<input type="number" min="0" value={draftFilters.maxPrice} onChange={(event) => updateFilters({ maxPrice: event.target.value })} /></label>
        </div>
        <div className="store-price-presets">
          <button type="button" onClick={() => updateFilters({ minPrice: "", maxPrice: "1999" })}>Under ৳2,000</button>
          <button type="button" onClick={() => updateFilters({ minPrice: "2000", maxPrice: "4999" })}>৳2,000–৳4,999</button>
          <button type="button" onClick={() => updateFilters({ minPrice: "5000", maxPrice: "9999" })}>৳5,000–৳9,999</button>
          <button type="button" onClick={() => updateFilters({ minPrice: "10000", maxPrice: "" })}>৳10,000+</button>
        </div>
      </details>
      <FilterOptions title="Size" values={facets.sizes} selected={draftFilters.size} onChange={(size) => updateFilters({ size })} />
      <FilterOptions title="Season" values={facets.seasons} selected={draftFilters.season} onChange={(season) => updateFilters({ season })} />
      <label className="store-available-filter">
        <input type="checkbox" checked={draftFilters.available} onChange={(event) => updateFilters({ available: event.target.checked })} />
        <span>In-stock fragrances only</span>
      </label>
    </div>
  );

  return (
    <div className="container section store-shop-page">
      <nav className="store-breadcrumbs" aria-label="Breadcrumb">
        <Link href="/">Home</Link><span aria-hidden="true">/</span><span>Fragrances</span>
      </nav>
      <div className="section-title store-shop-heading">
        <span className="store-eyebrow">Explore ZAHIR</span>
        <h1>Shop fragrances</h1>
        <p>Find your next signature scent from our curated collection.</p>
        <button
          type="button"
          className="store-scent-finder-trigger"
          aria-expanded={scentQuizOpen}
          aria-controls={scentQuizOpen ? "store-scent-finder" : undefined}
          disabled={loading}
          onClick={() => scentQuizOpen ? setScentQuizOpen(false) : startScentQuiz()}
        >
          {scentQuizOpen ? "Close scent finder" : "Find your scent"}
          <span aria-hidden="true">{scentQuizOpen ? "×" : "→"}</span>
        </button>
      </div>

      {scentQuizOpen && (
        <section className="store-scent-finder" id="store-scent-finder" aria-labelledby="store-scent-quiz-title">
          <div className="store-scent-quiz-header">
            <div className="store-scent-quiz-progress">
              <span>Step {scentQuizStep + 1} of 3</span>
              <div role="progressbar" aria-label="Scent finder progress" aria-valuemin={1} aria-valuemax={3} aria-valuenow={scentQuizStep + 1}>
                <span style={{ width: `${((scentQuizStep + 1) / 3) * 100}%` }} />
              </div>
            </div>
            <p>Recommendations are based on details in our fragrance catalog.</p>
          </div>

          <div className="store-scent-quiz-content">
            {scentQuizStep === 0 && (
              <>
                <h2 id="store-scent-quiz-title" aria-live="polite">Which fragrance family sounds right?</h2>
                <p>Choose a family you enjoy, or keep it open and explore everything.</p>
                <ScentQuizChoices
                  label="Fragrance family"
                  options={[{ value: "", label: "Any family" }, ...facets.fragranceFamilies.map((value) => ({ value, label: value }))]}
                  selected={scentQuizAnswers.fragranceFamily}
                  onChange={(fragranceFamily) => setScentQuizAnswers((previous) => ({ ...previous, fragranceFamily }))}
                />
              </>
            )}
            {scentQuizStep === 1 && (
              <>
                <h2 id="store-scent-quiz-title" aria-live="polite">Who are you shopping for?</h2>
                <p>We’ll use the audience listed on each fragrance.</p>
                <ScentQuizChoices
                  label="Fragrance audience"
                  options={[{ value: "", label: "Anyone" }, ...facets.genders.map((value) => ({ value, label: value }))]}
                  selected={scentQuizAnswers.gender}
                  onChange={(gender) => setScentQuizAnswers((previous) => ({ ...previous, gender }))}
                />
              </>
            )}
            {scentQuizStep === 2 && (
              <>
                <h2 id="store-scent-quiz-title" aria-live="polite">What budget feels comfortable?</h2>
                <p>Choose a price range in Bangladeshi taka.</p>
                <ScentQuizChoices
                  label="Fragrance budget"
                  options={SCENT_QUIZ_BUDGETS.map(({ value, label }) => ({ value, label }))}
                  selected={scentQuizAnswers.budget}
                  onChange={(budget) => setScentQuizAnswers((previous) => ({ ...previous, budget }))}
                />
              </>
            )}
          </div>

          <div className="store-scent-quiz-actions">
            {scentQuizStep === 0
              ? <button type="button" className="store-scent-quiz-back" onClick={() => setScentQuizOpen(false)}>Cancel</button>
              : <button type="button" className="store-scent-quiz-back" onClick={() => setScentQuizStep((step) => step - 1)}>Back</button>}
            {scentQuizStep < 2
              ? <button type="button" className="store-scent-quiz-next" onClick={() => setScentQuizStep((step) => step + 1)}>Next <span aria-hidden="true">→</span></button>
              : <button type="button" className="store-scent-quiz-next" onClick={applyScentQuiz}>Show my fragrances <span aria-hidden="true">→</span></button>}
          </div>
        </section>
      )}

      <nav className="store-collection-tabs store-shop-tabs" aria-label="Browse collections">
        {[
          ["", "All perfumes"],
          ["new", "New arrivals"],
          ["bestsellers", "Top sellers"],
        ].map(([value, label]) => (
          <button type="button" key={label} className={activeCollection === value ? "is-active" : ""} onClick={() => selectCollection(value)}>{label}</button>
        ))}
        {categories.map((category) => (
          <button type="button" key={category} className={filters.category === category ? "is-active" : ""} aria-pressed={filters.category === category} onClick={() => selectCategory(category)}>{category}</button>
        ))}
      </nav>

      <div className="store-shop-layout">
        <aside className="store-desktop-filters" aria-label="Filter fragrances">
          <h2>Filters</h2>
          {filterPanel}
          <div className="store-desktop-filter-actions">
            <button type="button" onClick={clearFilters}>Clear all</button>
            <button type="button" onClick={applyFilters}>Apply filters</button>
          </div>
        </aside>
        <div className="store-shop-results" id="store-shop-results">
          <div className="store-shop-toolbar">
            <span>{loading ? "Finding fragrances..." : `${total} ${total === 1 ? "fragrance" : "fragrances"}`}</span>
            <label>Sort by
              <select aria-label="Sort fragrances" value={sort} onChange={(event) => selectSort(event.target.value)}>
                <option value="newest">What’s new</option>
                <option value="top-selling">Top selling products</option>
                <option value="price-asc">Price: low to high</option>
                <option value="price-desc">Price: high to low</option>
              </select>
            </label>
            <button type="button" className="store-open-filters" onClick={() => { setDraftFilters(filters); setSheet("filter"); }}>
              <ShopIcon type="filter" /> Filter {activeFilterCount > 0 && <b>{activeFilterCount}</b>}
            </button>
          </div>

          {activeFilterCount > 0 && (
            <div className="store-active-filters">
              {Object.entries(filters).filter(([key, value]) => key !== "available" && value).map(([key, value]) => <button key={key} type="button" onClick={() => { const next = { ...filters, [key]: "" }; setFilters(next); setDraftFilters(next); setPage(1); }}>{value} <span aria-hidden="true">×</span></button>)}
              {filters.available && <button type="button" onClick={() => { const next = { ...filters, available: false }; setFilters(next); setDraftFilters(next); setPage(1); }}>In stock <span aria-hidden="true">×</span></button>}
              <button type="button" className="store-clear-filters" onClick={clearFilters}>Clear all</button>
            </div>
          )}

          {error && <div className="state store-shop-state" role="alert"><h3>Couldn’t load fragrances</h3><p>{error}</p></div>}
          {!error && loading && <div className="state store-shop-state" role="status"><h3>Finding your next fragrance…</h3></div>}
          {!error && !loading && products.length === 0 && <div className="state store-shop-state"><h3>No fragrances found</h3><p>Try different filters or search terms.</p><button type="button" className="store-view-all" onClick={clearFilters}>Clear filters <span aria-hidden="true">→</span></button></div>}
          {!error && !loading && products.length > 0 && <div className="store-shop-products">{products.map((product) => <ProductCard key={product._id} product={product} />)}</div>}

          {pages > 1 && (
            <nav className="store-pagination" aria-label="Product pages">
              <button type="button" disabled={page <= 1} onClick={() => setPage((value) => value - 1)}>Previous</button>
              <span>Page {page} of {pages}</span>
              <button type="button" disabled={page >= pages} onClick={() => setPage((value) => value + 1)}>Next</button>
            </nav>
          )}
        </div>
      </div>

      <div className="store-mobile-shop-tools">
        <button type="button" onClick={() => setSheet("sort")}><ShopIcon type="sort" /><span>Sort</span></button>
        <button type="button" onClick={() => { setDraftFilters(filters); setSheet("filter"); }}><ShopIcon type="filter" /><span>Filter {activeFilterCount > 0 ? `(${activeFilterCount})` : ""}</span></button>
      </div>

      {sheet && (
        <div className="store-sheet-backdrop" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) setSheet(""); }}>
          <section className="store-sheet" role="dialog" aria-modal="true" aria-labelledby="store-sheet-title">
            <header><h2 id="store-sheet-title">{sheet === "sort" ? "Sort by" : "Filter fragrances"}</h2><button type="button" aria-label="Close" onClick={() => setSheet("")}>×</button></header>
            {sheet === "sort" ? (
              <div className="store-sort-options">
                {SORT_OPTIONS.map((option) => <button type="button" key={option.value} className={sort === option.value ? "is-active" : ""} onClick={() => selectSort(option.value)}><span>{option.label}</span>{sort === option.value && <span aria-hidden="true">✓</span>}</button>)}
              </div>
            ) : (
              <>
                {filterPanel}
                <footer><button type="button" className="store-sheet-clear" onClick={clearFilters}>Clear all</button><button type="button" className="store-sheet-apply" onClick={applyFilters}>Show {total} fragrances</button></footer>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

export default function ShopPage() {
  return (
    <Suspense fallback={<div className="container section"><div className="state"><h3>Loading fragrances...</h3></div></div>}>
      <ShopCatalog />
    </Suspense>
  );
}
