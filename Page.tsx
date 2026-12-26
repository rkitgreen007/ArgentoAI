import ArgentoStorefront from "@/components/ArgentoStorefront";
import { getStorefrontPacks, isShopifyConfigured } from "@/lib/shopify";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [packs, shopifyConnected] = await Promise.all([
    getStorefrontPacks(),
    Promise.resolve(isShopifyConfigured()),
  ]);

  return <ArgentoStorefront packs={packs} shopifyConnected={shopifyConnected} />;
}
