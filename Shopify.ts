import type { CartAttribute, ShopifyCart, StudioPack } from "./types";

const domain = process.env.SHOPIFY_STORE_DOMAIN;
const token = process.env.SHOPIFY_STOREFRONT_ACCESS_TOKEN;
const apiVersion = process.env.SHOPIFY_API_VERSION || "2026-04";

export function isShopifyConfigured(): boolean {
  return Boolean(domain && token);
}

async function storefrontQuery<T>(
  query: string,
  variables: Record<string, unknown> = {},
  buyerIp?: string
): Promise<T> {
  if (!domain || !token) {
    throw new Error("Shopify Storefront credentials are not configured.");
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "X-Shopify-Storefront-Access-Token": token,
  };
  if (buyerIp) {
    headers["Shopify-Storefront-Buyer-IP"] = buyerIp;
  }

  const res = await fetch(`https://${domain}/api/${apiVersion}/graphql.json`, {
    method: "POST",
    headers,
    body: JSON.stringify({ query, variables }),
    cache: "no-store",
  });

  if (!res.ok) {
    throw new Error(`Shopify Storefront HTTP ${res.status}`);
  }

  const json = await res.json();
  if (json.errors?.length) {
    throw new Error(json.errors[0].message);
  }
  return json.data as T;
}

const CART_FRAGMENT = `
  id
  checkoutUrl
  totalQuantity
  cost {
    subtotalAmount { amount currencyCode }
  }
  lines(first: 50) {
    edges {
      node {
        id
        quantity
        attributes { key value }
        merchandise {
          ... on ProductVariant {
            id
            title
            price { amount currencyCode }
            product {
              title
              featuredImage { url }
            }
          }
        }
      }
    }
  }
`;

function mapCart(raw: any): ShopifyCart {
  return {
    id: raw.id,
    checkoutUrl: raw.checkoutUrl,
    totalQuantity: raw.totalQuantity,
    subtotalAmount: raw.cost.subtotalAmount.amount,
    currencyCode: raw.cost.subtotalAmount.currencyCode,
    lines: raw.lines.edges.map(({ node }: any) => ({
      id: node.id,
      quantity: node.quantity,
      title: node.merchandise.product.title,
      variantTitle: node.merchandise.title,
      price: node.merchandise.price.amount,
      currencyCode: node.merchandise.price.currencyCode,
      imageUrl: node.merchandise.product.featuredImage?.url,
      attributes: node.attributes || [],
    })),
  };
}

export const FALLBACK_PACKS: StudioPack[] = [
  {
    id: "gid://shopify/Product/1",
    handle: "argento-starter-50",
    title: "ArgentoAI Starter — 50 Render",
    description: "50 scatti fotorealistici su sfondo argento/bianco o set editoriali 4K per e-commerce.",
    category: "Crediti AI",
    price: "49.00",
    currencyCode: "EUR",
    variantId: "gid://shopify/ProductVariant/1001",
    imageUrl: "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=900&q=80",
    badge: "Più scelto",
  },
  {
    id: "gid://shopify/Product/2",
    handle: "digital-twin-tessuti-hdri",
    title: "Libreria Tessuti & HDRI Milano",
    description: "Shader fisici (seta, lana vergine, pelle, denim) e mappe luce calibrate per studio.",
    category: "Asset 3D",
    price: "89.00",
    currencyCode: "EUR",
    variantId: "gid://shopify/ProductVariant/1002",
    imageUrl: "https://images.unsplash.com/photo-1445205170230-053b83016050?auto=format&fit=crop&w=900&q=80",
    badge: "3D PBR",
  },
  {
    id: "gid://shopify/Product/3",
    handle: "argento-atelier-300",
    title: "ArgentoAI Atelier Pro — 300 Render",
    description: "Digital twin del capo, controllo pose e sincronizzazione diretta con Shopify.",
    category: "Enterprise",
    price: "199.00",
    currencyCode: "EUR",
    variantId: "gid://shopify/ProductVariant/1003",
    imageUrl: "https://images.unsplash.com/photo-1483985988355-763728e1935b?auto=format&fit=crop&w=900&q=80",
    badge: "Studio",
  },
];

export async function getStorefrontPacks(): Promise<StudioPack[]> {
  if (!isShopifyConfigured()) return FALLBACK_PACKS;

  const query = `
    query ArgentoPacks {
      products(first: 12) {
        edges {
          node {
            id
            handle
            title
            description
            productType
            featuredImage { url }
            variants(first: 1) {
              edges {
                node {
                  id
                  price { amount currencyCode }
                }
              }
            }
          }
        }
      }
    }
  `;

  try {
    const data = await storefrontQuery<any>(query);
    const edges = data.products?.edges || [];
    if (!edges.length) return FALLBACK_PACKS;

    return edges.map(({ node }: any) => {
      const variant = node.variants.edges[0]?.node;
      const rawType = node.productType as StudioPack["category"];
      const category: StudioPack["category"] =
        rawType === "Asset 3D" || rawType === "Enterprise" ? rawType : "Crediti AI";

      return {
        id: node.id,
        handle: node.handle,
        title: node.title,
        description: node.description,
        category,
        price: variant?.price.amount ?? "0.00",
        currencyCode: variant?.price.currencyCode ?? "EUR",
        variantId: variant?.id ?? "",
        imageUrl: node.featuredImage?.url ?? FALLBACK_PACKS[0].imageUrl,
      };
    });
  } catch {
    return FALLBACK_PACKS;
  }
}

export async function createShopifyCart(
  variantId: string,
  quantity: number,
  attributes: CartAttribute[] = [],
  buyerIp?: string
): Promise<ShopifyCart> {
  const query = `
    mutation CartCreate($input: CartInput) {
      cartCreate(input: $input) {
        cart { ${CART_FRAGMENT} }
        userErrors { code field message }
      }
    }
  `;
  const data = await storefrontQuery<any>(
    query,
    {
      input: {
        lines: [{ merchandiseId: variantId, quantity, attributes }],
        buyerIdentity: { countryCode: "IT" },
      },
    },
    buyerIp
  );
  const err = data.cartCreate?.userErrors?.[0];
  if (err) throw new Error(err.message);
  return mapCart(data.cartCreate.cart);
}

export async function addShopifyCartLines(
  cartId: string,
  variantId: string,
  quantity: number,
  attributes: CartAttribute[] = [],
  buyerIp?: string
): Promise<ShopifyCart> {
  const query = `
    mutation CartLinesAdd($cartId: ID!, $lines: [CartLineInput!]!) {
      cartLinesAdd(cartId: $cartId, lines: $lines) {
        cart { ${CART_FRAGMENT} }
        userErrors { code field message }
      }
    }
  `;
  const data = await storefrontQuery<any>(
    query,
    {
      cartId,
      lines: [{ merchandiseId: variantId, quantity, attributes }],
    },
    buyerIp
  );
  const err = data.cartLinesAdd?.userErrors?.[0];
  if (err) throw new Error(err.message);
  return mapCart(data.cartLinesAdd.cart);
}

export async function removeShopifyCartLines(
  cartId: string,
  lineIds: string[],
  buyerIp?: string
): Promise<ShopifyCart> {
  const query = `
    mutation CartLinesRemove($cartId: ID!, $lineIds: [ID!]!) {
      cartLinesRemove(cartId: $cartId, lineIds: $lineIds) {
        cart { ${CART_FRAGMENT} }
        userErrors { code field message }
      }
    }
  `;
  const data = await storefrontQuery<any>(query, { cartId, lineIds }, buyerIp);
  const err = data.cartLinesRemove?.userErrors?.[0];
  if (err) throw new Error(err.message);
  return mapCart(data.cartLinesRemove.cart);
}
