"use client";

import { useState } from "react";
import { Layers, ShoppingBag, Sparkles, SunMedium } from "lucide-react";
import CartDrawer from "./CartDrawer";
import type { CartAttribute, ShopifyCart, StudioPack } from "@/lib/types";

interface Props {
  packs: StudioPack[];
  shopifyConnected: boolean;
}

const LIGHTING_PRESETS = [
  { id: "argento", label: "Argento Freddo", filter: "contrast(1.06) saturate(0.75) brightness(1.04)" },
  { id: "naturale", label: "Luce Naturale", filter: "contrast(1.02) saturate(1.0) brightness(1.02)" },
  { id: "editoriale", label: "Studio Neutro", filter: "contrast(1.1) saturate(0.85) brightness(0.98)" },
] as const;

export default function ArgentoStorefront({ packs, shopifyConnected }: Props) {
  const [presetId, setPresetId] = useState<(typeof LIGHTING_PRESETS)[number]["id"]>("argento");
  const [rawClay, setRawClay] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<string>("Tutti");
  const [cart, setCart] = useState<ShopifyCart | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const activePreset = LIGHTING_PRESETS.find((p) => p.id === presetId) ?? LIGHTING_PRESETS[0];
  const visiblePacks =
    categoryFilter === "Tutti" ? packs : packs.filter((p) => p.category === categoryFilter);

  const handleAddPack = async (pack: StudioPack) => {
    setBusyId(pack.id);
    setNotice(null);
    const attributes: CartAttribute[] = [
      { key: "Illuminazione", value: activePreset.label },
      { key: "Modalità", value: rawClay ? "3D Clay" : "Render 4K" },
    ];

    try {
      const res = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cartId: cart?.id,
          variantId: pack.variantId,
          quantity: 1,
          attributes,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        // Anteprima locale se il backend Shopify non è ancora configurato
        const nextLines = [
          ...(cart?.lines ?? []),
          {
            id: `local-${Date.now()}`,
            quantity: 1,
            title: pack.title,
            variantTitle: "Standard",
            price: pack.price,
            currencyCode: pack.currencyCode,
            imageUrl: pack.imageUrl,
            attributes,
          },
        ];
        const subtotal = nextLines.reduce((sum, l) => sum + parseFloat(l.price) * l.quantity, 0);
        setCart({
          id: cart?.id ?? "local-preview",
          checkoutUrl: "#preview",
          totalQuantity: nextLines.reduce((sum, l) => sum + l.quantity, 0),
          subtotalAmount: subtotal.toFixed(2),
          currencyCode: pack.currencyCode,
          lines: nextLines,
        });
        setNotice(data.error || "Anteprima locale attiva.");
        setCartOpen(true);
        return;
      }

      setCart(data.cart);
      setCartOpen(true);
    } finally {
      setBusyId(null);
    }
  };

  const handleRemoveLine = async (lineId: string) => {
    if (!cart) return;
    if (cart.id === "local-preview") {
      const nextLines = cart.lines.filter((l) => l.id !== lineId);
      const subtotal = nextLines.reduce((sum, l) => sum + parseFloat(l.price) * l.quantity, 0);
      setCart({
        ...cart,
        lines: nextLines,
        totalQuantity: nextLines.reduce((sum, l) => sum + l.quantity, 0),
        subtotalAmount: subtotal.toFixed(2),
      });
      return;
    }

    const res = await fetch("/api/cart/lines", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ cartId: cart.id, lineIds: [lineId] }),
    });
    const data = await res.json();
    if (res.ok && data.cart) setCart(data.cart);
  };

  return (
    <div className="min-h-screen bg-[#f6f7f9] text-slate-900">
      {/* Header Argento & Bianco */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-slate-100 to-slate-300 ring-1 ring-slate-300">
              <Sparkles className="h-4 w-4 text-slate-900" />
            </span>
            <span className="text-base font-bold tracking-tight">
              Argento<span className="text-slate-400">AI</span>
            </span>
          </div>

          <nav className="hidden items-center gap-7 text-sm text-slate-600 md:flex">
            <a href="#studio" className="hover:text-slate-950">Studio 3D</a>
            <a href="#catalog" className="hover:text-slate-950">Pacchetti Shopify</a>
          </nav>

          <button
            onClick={() => setCartOpen(true)}
            className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-900 shadow-2xs transition hover:bg-slate-50"
          >
            <ShoppingBag className="h-4 w-4" />
            Carrello ({cart?.totalQuantity ?? 0})
          </button>
        </div>
      </header>

      {/* Hero */}
      <section id="studio" className="mx-auto max-w-6xl px-6 py-16">
        <div className="grid items-center gap-10 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-300/80 bg-gradient-to-r from-white to-slate-100 px-3.5 py-1 text-xs font-medium text-slate-700">
              <SunMedium className="h-3.5 w-3.5" />
              {shopifyConnected ? "Connesso a Shopify Storefront" : "Modalità Anteprima Locale"}
            </div>
            <h1 className="mt-5 text-4xl font-bold tracking-tight text-slate-950 sm:text-5xl">
              Fotografia 3D & AI, rifinita in argento.
            </h1>
            <p className="mt-4 text-base leading-relaxed text-slate-600">
              Clona il flusso di lavoro di Graswald in italiano: digital twin dei capi, preset di
              illuminazione in tempo reale e acquisto diretto su carrello Shopify.
            </p>

            {/* Controlli Preset */}
            <div className="mt-7 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Illuminazione
                </span>
                <button
                  onClick={() => setRawClay((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-slate-300 px-3 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Layers className="h-3.5 w-3.5" />
                  {rawClay ? "Mostra Render 4K" : "Mostra 3D Clay"}
                </button>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                {LIGHTING_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => setPresetId(p.id)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                      presetId === p.id
                        ? "bg-slate-900 text-white"
                        : "border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-3xl border border-slate-200/90 bg-gradient-to-b from-white to-slate-200/60 p-3 shadow-sm">
              <img
                src={packs[0]?.imageUrl}
                alt="Anteprima Studio ArgentoAI"
                style={{
                  filter: rawClay
                    ? "grayscale(1) contrast(1.25) brightness(1.08)"
                    : activePreset.filter,
                }}
                className="h-[380px] w-full rounded-2xl object-cover transition-all duration-300"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Catalogo Shopify */}
      <section id="catalog" className="mx-auto max-w-6xl px-6 pb-24">
        <div className="flex flex-wrap items-end justify-between gap-4 border-t border-slate-200 pt-12">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-950">
              Pacchetti & Librerie 3D
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Sincronizzati con i prodotti del tuo backend Shopify.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {["Tutti", "Crediti AI", "Asset 3D", "Enterprise"].map((cat) => (
              <button
                key={cat}
                onClick={() => setCategoryFilter(cat)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium ${
                  categoryFilter === cat
                    ? "bg-slate-900 text-white"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {notice && (
          <p className="mt-5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-600">
            {notice}
          </p>
        )}

        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {visiblePacks.map((pack) => (
            <article
              key={pack.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs"
            >
              <img src={pack.imageUrl} alt={pack.title} className="h-52 w-full object-cover" />
              <div className="flex flex-1 flex-col p-6">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>{pack.category}</span>
                  {pack.badge && (
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-medium text-slate-700">
                      {pack.badge}
                    </span>
                  )}
                </div>
                <h3 className="mt-2 text-lg font-bold text-slate-950">{pack.title}</h3>
                <p className="mt-2 flex-1 text-sm text-slate-600">{pack.description}</p>
                <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
                  <span className="text-lg font-bold text-slate-950">€{pack.price}</span>
                  <button
                    disabled={busyId === pack.id}
                    onClick={() => handleAddPack(pack)}
                    className="rounded-full bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
                  >
                    {busyId === pack.id ? "Aggiungo..." : "Aggiungi al carrello"}
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        cart={cart}
        onRemoveLine={handleRemoveLine}
        shopifyConnected={shopifyConnected}
      />
    </div>
  );
}
