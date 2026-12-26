import { NextResponse } from "next/server";
import { z } from "zod";
import { addShopifyCartLines, createShopifyCart, isShopifyConfigured } from "@/lib/shopify";

const CartRequestSchema = z.object({
  cartId: z.string().optional(),
  variantId: z.string().min(1),
  quantity: z.number().int().min(1).max(20).default(1),
  attributes: z
    .array(z.object({ key: z.string(), value: z.string() }))
    .optional()
    .default([]),
});

export async function POST(req: Request) {
  try {
    const body = CartRequestSchema.parse(await req.json());
    const buyerIp = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim();

    if (!isShopifyConfigured()) {
      return NextResponse.json(
        { error: "Configura SHOPIFY_STORE_DOMAIN e SHOPIFY_STOREFRONT_ACCESS_TOKEN in .env.local." },
        { status: 503 }
      );
    }

    const cart = body.cartId
      ? await addShopifyCartLines(body.cartId, body.variantId, body.quantity, body.attributes, buyerIp)
      : await createShopifyCart(body.variantId, body.quantity, body.attributes, buyerIp);

    return NextResponse.json({ cart });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Errore durante l'aggiornamento del carrello.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
