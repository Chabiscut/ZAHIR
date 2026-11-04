"use client";
import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";

export default function EditProductPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id;
  const [form, setForm] = useState(null);
  const [images, setImages] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/admin/products").then((r) => r.json()).then((data) => {
      const p = (data.products || []).find((x) => x._id === id);
      if (!p) { setError("Product not found"); return; }
      setForm({
        name: p.name || "", slug: p.slug || "", description: p.description || "",
        price: p.price ?? "", compareAtPrice: p.compareAtPrice ?? "", category: p.category || "Perfume",
        collection: p.collection || "all", fragranceFamily: p.fragranceFamily || "",
        topNotes: (p.topNotes || []).join(", "), middleNotes: (p.middleNotes || []).join(", "),
        baseNotes: (p.baseNotes || []).join(", "), concentration: p.concentration || "",
        longevity: p.longevity || "", projection: p.projection || "", stock: p.stock ?? 0,
        published: !!p.published,
      });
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
    const payload = {
      name: form.name,
      slug: form.slug,
      description: form.description,
      price: Number(form.price),
      compareAtPrice: form.compareAtPrice ? Number(form.compareAtPrice) : undefined,
      currency: "BDT",
      category: form.category,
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
      variants: [],
    };
    const res = await fetch(`/api/admin/products/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) { setError(data.error || "Failed to save"); setSaving(false); return; }
    router.push("/admin/products");
  }

  if (!form) return <div className="state"><h3>Loading...</h3></div>;

  return (
    <div>
      <h1>Edit Product</h1>
      <form onSubmit={submit} style={{ marginTop: 24, maxWidth: 720 }}>
        <div className="form-group"><label>Name</label><input value={form.name} onChange={(e) => update("name", e.target.value)} required /></div>
        <div className="form-group"><label>Slug</label><input value={form.slug} onChange={(e) => update("slug", e.target.value)} /></div>
        <div className="form-group"><label>Description</label><textarea rows={4} value={form.description} onChange={(e) => update("description", e.target.value)} /></div>
        <div className="form-group"><label>Price (BDT)</label><input type="number" value={form.price} onChange={(e) => update("price", e.target.value)} required /></div>
        <div className="form-group"><label>Compare-at Price</label><input type="number" value={form.compareAtPrice} onChange={(e) => update("compareAtPrice", e.target.value)} /></div>
        <div className="form-group"><label>Category</label><input value={form.category} onChange={(e) => update("category", e.target.value)} /></div>
        <div className="form-group"><label>Collection</label><select value={form.collection} onChange={(e) => update("collection", e.target.value)}><option value="all">All</option><option value="new">New</option><option value="bestsellers">Bestsellers</option></select></div>
        <div className="form-group"><label>Fragrance Family</label><input value={form.fragranceFamily} onChange={(e) => update("fragranceFamily", e.target.value)} /></div>
        <div className="form-group"><label>Top Notes</label><input value={form.topNotes} onChange={(e) => update("topNotes", e.target.value)} /></div>
        <div className="form-group"><label>Middle Notes</label><input value={form.middleNotes} onChange={(e) => update("middleNotes", e.target.value)} /></div>
        <div className="form-group"><label>Base Notes</label><input value={form.baseNotes} onChange={(e) => update("baseNotes", e.target.value)} /></div>
        <div className="form-group"><label>Concentration</label><input value={form.concentration} onChange={(e) => update("concentration", e.target.value)} /></div>
        <div className="form-group"><label>Longevity</label><input value={form.longevity} onChange={(e) => update("longevity", e.target.value)} /></div>
        <div className="form-group"><label>Projection</label><input value={form.projection} onChange={(e) => update("projection", e.target.value)} /></div>
        <div className="form-group"><label>Stock</label><input type="number" value={form.stock} onChange={(e) => update("stock", e.target.value)} /></div>
        <div className="form-group"><label>Images</label><input type="file" accept="image/*" onChange={handleImage} disabled={uploading} />{uploading && <span>Uploading...</span>}</div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 16 }}>
          {images.map((img, i) => <img key={i} src={img.url} alt="" style={{ width: 80, height: 100, objectFit: "cover", borderRadius: 4 }} />)}
        </div>
        <div className="form-group" style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <input type="checkbox" checked={form.published} onChange={(e) => update("published", e.target.checked)} id="pub" />
          <label htmlFor="pub">Published</label>
        </div>
        {error && <p style={{ color: "var(--color-danger)", marginBottom: 12 }}>{error}</p>}
        <button className="btn btn-primary" type="submit" disabled={saving}>{saving ? "Saving..." : "Save Product"}</button>
      </form>
    </div>
  );
}

