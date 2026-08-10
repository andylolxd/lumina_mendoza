export type WholesaleProductRow = {
  id: string
  name: string
  category_name: string
  supplier_name: string
  supplier_slug: string
  supplier_url: string
  source_price: number
  sell_price: number
  price_margin: number
  image_path: string | null
  active: boolean
  color_tags: string[]
  material_tags: string[]
  view_count: number
  featured: boolean
  imported_at: string
  updated_at: string
}

export type WholesaleCategorySummary = {
  name: string
  count: number
}

export type BlingCatalogItem = {
  name: string
  categoryName: string
  supplierSlug: string
  supplierUrl: string
  sourcePrice: number
  imageUrl: string | null
}
