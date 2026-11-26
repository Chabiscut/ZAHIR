"use client";
import Image from "next/image";
import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { useSession } from "next-auth/react";

export default function EditProductPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id;
  const { data: session } = useSession();
  const isModerator = session?.user?.role === "moderator";
  const [form, setForm] = useState(null);
  const [variants, setVariants] = useState([]);
  const [images, setImages] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    fetch("/api/admin/products").then((r) => r.json()).then((data) => {
      const p = (data.products || []).find((x) => x._id === id);
      if (!p) { setError("Product not found"); return; }
      setForm({
        name: p.name || "", slug: p.slug || "", description: p.description || "",
        price: p.price ?? "", compareAtPrice: p.compareAtPrice ?? "", category: p.category || "Perfume",
        brand: p.brand || "", gender: p.gender || "", season: (p.season || []).join(", "),
        collection: p.collection || "all", fragranceFamily: p.fragranceFamily || "",
        topNotes: (p.topNotes || []).join(", "), middleNotes: (p.middleNotes || []).join(", "),
        baseNotes: (p.baseNotes || []).join(", "), concentration: p.concentration || "",
        longevity: p.longevity || "", projection: p.projection || "", stock: p.stock ?? 0,
        published: !!p.published,
      });
      setVariants((p.variants || []).map((variant) => ({ ...variant })));
      setImages(p.images || []);
    });
  }, [id]);

  function update(k, v) { setForm((f) => ({ ...f, [k]: v })); }

  async function handleImage(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const reader = new FileReader();
    reader.onload = async () => {
      const res = await fetch("/api/admin/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: reader.result }),
      });
      const data = await res.json();
      if (data.url) setImages((prev) => [...prev, { url: data.url, publicId: data.publicId, alt: form?.name }]);
      setUploading(false);
    };
    reader.readAsDataURL(file);
  }
  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");
    const payload = {
      name: form.name,
      slug: form.slug,
      description: form.description,
      price: Number(form.price),
      compareAtPrice: form.compareAtPrice ? Number(form.compareAtPrice) : undefined,
      currency: "BDT",
      category: form.category,
      brand: form.brand,
      gender: form.gender,
      season: form.season.split(",").map((value) => value.trim()).filter(Boolean),
      collection: form.collection,
      fragranceFamily: form.fragranceFamily,
      topNotes: form.topNotes.split(",").map((s) => s.trim()).filter(Boolean),
      middleNotes: form.middleNotes.split(",").map((s) => s.trim()).filter(Boolean),
      baseNotes: form.baseNotes.split(",").map((s) => s.trim()).filter(Boolean),
      concentration: form.concentration,
      longevity: form.longevity,
      projection: form.projection,
      stock: Number(form.stock),
      published: form.published,
      images,
      variants: variants.filter((variant) => variant.size.trim()).map((variant) => ({
        ...variant,
        price: Number(variant.price || form.price),
        stock: Number(variant.stock || 0),
      })),
    };
    const res = await fetch(`/api/admin/products/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) { setError(data.error || "Failed to save"); setSaving(false); return; }
    if (res.status === 202) {
      setNotice("Product proposal submitted. The live product will stay unchanged until an admin approves it.");
      setSaving(false);
      return;
    }
    router.push("/admin/products");
  }

  if (!form) return <div className="state"><h3>Loading...</h3></div>;

  return (
    <div className="admin-list-page">
      <div className="admin-page-heading">
        <div>
          <span className="admin-eyebrow">CATALOGUE</span>
          <h1>Edit product</h1>
          <p>{isModerator ? "Submit proposed changes for admin approval." : "Update product details, pricing and availability."}</p>
        </div>
        <button className="admin-button admin-button-quiet" type="button" onClick={() => router.push("/admin/products")}>Back to products</button>
      </div>
      <form onSubmit={submit} className="admin-panel admin-form-panel">
        <div className="admin-form-section">
          <h2>Product details</h2>
          <div className="admin-form-grid">
            <div className="form-group"><label>Name</label><input value={form.name} onChange={(e) => update("name", e.target.value)} required /></div>
            <div className="form-group"><label>Slug</label><input value={form.slug} onChange={(e) => update("slug", e.target.value)} /></div>
            <div className="form-group admin-form-span"><label>Description</label><textarea rows={4} value={form.description} onChange={(e) => update("description", e.target.value)} /></div>
          </div>
        </div>
        <div className="admin-form-section">
          <h2>Pricing &amp; inventory</h2>
          <div className="admin-form-grid">
            <div className="form-group"><label>Price (BDT)</label><input type="number" min="0" value={form.price} onChange={(e) => update("price", e.target.value)} required /></div>
            <div className="form-group"><label>Compare-at price</label><input type="number" min="0" value={form.compareAtPrice} onChange={(e) => update("compareAtPrice", e.target.value)} /></div>
            <div className="form-group"><label>Category</label><input value={form.category} onChange={(e) => update("category", e.target.value)} /></div>
            <div className="form-group"><label>Brand</label><input value={form.brand} onChange={(e) => update("brand", e.target.value)} placeholder="Brand name" /></div>
            <div className="form-group"><label>For</label><select value={form.gender} onChange={(e) => update("gender", e.target.value)}><option value="">Not specified</option><option value="Men">Men</option><option value="Women">Women</option><option value="Unisex">Unisex</option><option value="Kids">Kids</option></select></div>
            <div className="form-group"><label>Seasons</label><input value={form.season} onChange={(e) => update("season", e.target.value)} placeholder="Summer, Spring" /></div>
            <div className="form-group"><label>Collection</label><select value={form.collection} onChange={(e) => update("collection", e.target.value)}><option value="all">All</option><option value="new">New</option><option value="bestsellers">Bestsellers</option></select></div>
            <div className="form-group"><label>Stock quantity</label><input type="number" min="0" value={form.stock} onChange={(e) => update("stock", e.target.value)} /></div>
            <div className="form-group"><label>Fragrance family</label><input value={form.fragranceFamily} onChange={(e) => update("fragranceFamily", e.target.value)} /></div>
          </div>
        </div>
        <div className="admin-form-section">
          <div className="admin-section-heading-row"><h2>Size options</h2><button className="admin-button admin-button-quiet" type="button" onClick={() => setVariants((previous) => [...previous, { size: "", price: form.price, stock: 0 }])}>Add a size</button></div>
          {variants.length === 0 && <p className="admin-form-help">Optional. Add sizes if customers can choose between bottle volumes.</p>}
          {variants.map((variant, index) => (
            <div className="admin-form-grid admin-variant-row" key={`variant-${index}`}>
              <div className="form-group"><label>Size</label><input value={variant.size} onChange={(event) => setVariants((previous) => previous.map((item, row) => row === index ? { ...item, size: event.target.value } : item))} placeholder="100 ml" /></div>
              <div className="form-group"><label>Price (BDT)</label><input type="number" min="0" value={variant.price} onChange={(event) => setVariants((previous) => previous.map((item, row) => row === index ? { ...item, price: event.target.value } : item))} /></div>
              <div className="form-group"><label>Stock</label><input type="number" min="0" value={variant.stock} onChange={(event) => setVariants((previous) => previous.map((item, row) => row === index ? { ...item, stock: event.target.value } : item))} /></div>
              <button type="button" className="admin-variant-remove" onClick={() => setVariants((previous) => previous.filter((_, row) => row !== index))}>Remove</button>
            </div>
          ))}
        </div>
        <div className="admin-form-section">
          <h2>Fragrance profile</h2>
          <div className="admin-form-grid">
            <div className="form-group"><label>Top notes</label><input value={form.topNotes} onChange={(e) => update("topNotes", e.target.value)} /></div>
            <div className="form-group"><label>Middle notes</label><input value={form.middleNotes} onChange={(e) => update("middleNotes", e.target.value)} /></div>
            <div className="form-group"><label>Base notes</label><input value={form.baseNotes} onChange={(e) => update("baseNotes", e.target.value)} /></div>
            <div className="form-group"><label>Concentration</label><input value={form.concentration} onChange={(e) => update("concentration", e.target.value)} /></div>
            <div className="form-group"><label>Longevity</label><input value={form.longevity} onChange={(e) => update("longevity", e.target.value)} /></div>
            <div className="form-group"><label>Projection</label><input value={form.projection} onChange={(e) => update("projection", e.target.value)} /></div>
          </div>
        </div>
        <div className="admin-form-section">
          <h2>Images &amp; publishing</h2>
          <div className="form-group"><label>Product images</label><input type="file" accept="image/*" onChange={handleImage} disabled={uploading} />{uploading && <span>Uploading…</span>}</div>
          <div className="admin-image-preview">
            {images.map((img, i) => <Image key={i} src={img.url} alt={img.alt || form.name || "Product preview"} width={65} height={76} unoptimized />)}
          </div>
          <label className="admin-publish-toggle">
            <input type="checkbox" checked={form.published} onChange={(e) => update("published", e.target.checked)} />
            <span><strong>Publish product</strong><small>Make this product visible in your storefront.</small></span>
          </label>
        </div>
        {error && <p className="admin-inline-error" role="alert">{error}</p>}
        {notice && <p className="admin-inline-notice" role="status">{notice}</p>}
        <div className="admin-form-actions">
          <button className="admin-button admin-button-primary" type="submit" disabled={saving || uploading}>{saving ? "Submitting…" : isModerator ? "Submit for approval" : "Save changes"}</button>
        </div>
      </form>
    </div>
  );
}
