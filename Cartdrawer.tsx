"use client";

import { ArrowUpRight, ShoppingBag, Trash2, X } from "lucide-react";
import type { ShopifyCart } from "@/lib/types";

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  cart: ShopifyCart | null;
  onRemoveLine: (lineId: string) => Promise<void>;
  shopifyConnected: boolean;
}

export default function CartDrawer({
  open,
  onClose,
  cart,
  onRemoveLine,
  shopifyConnected,
}: CartDrawerProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/35 backdrop-blur-xs">
      <aside className="flex h-full w-full max-w-md flex-col border-l border-slate-200 bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 pb-4">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-slate-800" />
            <h2 className="text-base font-semibold text-slate-900">Carrello Studio</h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Chiudi carrello"
            className="rounded-full border border-slate-200 p-2 text-slate-600 transition hover:bg-slate-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto py-5">
          {!cart || cart.lines.length === 0 ? (
            <p className="py-16 text-center text-sm text-slate-500">
              Nessun pacchetto nel carrello. Seleziona un piano o una libreria 3D.
            </p>
          ) : (
            cart.lines.map((line) => (
              <div
                key={line.id}
                className="rounded-2xl border border-slate-200/90 bg-slate-50/80 p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{line.title}</p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Quantità: {line.quantity} · €{line.price}
                    </p>
                  </div>
                  <button
                    onClick={() => onRemoveLine(line.id)}
                    aria-label="Rimuovi articolo"
                    className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-200/60 hover:text-slate-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>

                {line.attributes.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {line.attributes.map((attr) => (
                      <span
                        key={attr.key}
                        className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] text-slate-600"
                      >
                        {attr.key}: {attr.value}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        {cart && cart.lines.length > 0 && (
          <div className="border-t border-slate-200 pt-4">
            <div className="mb-4 flex items-center justify-between text-sm">
              <span className="text-slate-500">Subtotale</span>
              <span className="text-lg font-bold text-slate-900">
                €{cart.subtotalAmount} {cart.currencyCode}
              </span>
            </div>

            {shopifyConnected && cart.checkoutUrl.startsWith("http") ? (
              <a
                href={cart.checkoutUrl}
                className="flex w-full items-center justify-center gap-2 rounded-full bg-slate-900 py-3.5 text-sm font-semibold text-white transition hover:bg-slate-800"
              >
                Checkout Shopify <ArrowUpRight className="h-4 w-4" />
              </a>
            ) : (
              <p className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-center text-xs text-slate-600">
                Collega Shopify in <code className="font-mono">.env.local</code> per attivare il checkout ospitato.
              </p>
            )}
          </div>
        )}
      </aside>
    </div>
  );
}
