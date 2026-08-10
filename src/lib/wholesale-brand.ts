import { Playfair_Display } from 'next/font/google'

export const WHOLESALE_BRAND_NAME = 'Andy Garcia'
export const WHOLESALE_BRAND_TAGLINE = 'Mayorista — joyería y accesorios'

export const wholesaleBrandFont = Playfair_Display({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  display: 'swap',
})

/** Estilo luxury / Tiendanube (tema claro) + utilidades responsive. */
export const agTheme = {
  page: 'min-h-screen min-h-[100dvh] bg-[#f7f5f2] text-neutral-900 antialiased',
  header:
    'sticky top-0 z-40 border-b border-neutral-200/70 bg-white/95 backdrop-blur-md supports-[backdrop-filter]:bg-white/80',
  headerTop:
    'mx-auto grid max-w-7xl grid-cols-[2.75rem_1fr_2.75rem] items-center gap-1 px-3 py-2.5 xs:gap-2 xs:px-4 xs:py-3 sm:grid-cols-[auto_1fr_auto] sm:gap-4 sm:py-4 md:grid-cols-[1fr_auto_1fr]',
  headerLogoWrap:
    'col-start-2 flex min-w-0 flex-col items-center text-center sm:items-center md:col-start-2',
  logo: 'max-w-[14rem] truncate font-serif text-[1.2rem] font-semibold leading-tight tracking-[0.05em] text-neutral-900 xs:max-w-none xs:text-[1.35rem] sm:text-[1.65rem]',
  logoSub:
    'mt-0.5 max-w-[16rem] truncate text-[8px] font-medium uppercase tracking-[0.22em] text-neutral-400 xs:max-w-none xs:text-[9px] sm:text-[10px] sm:tracking-[0.28em]',
  headerSideLeft: 'col-start-1 flex items-center justify-start',
  headerSideRight: 'col-start-3 flex items-center justify-end gap-1 sm:gap-2',
  navRow: 'hidden border-t border-neutral-100 md:block',
  navRowInner:
    'mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-5 gap-y-2 px-4 py-2.5 lg:gap-x-8',
  nav: 'flex flex-wrap items-center justify-center gap-x-5 gap-y-2 lg:gap-x-7',
  navLink:
    'text-[10px] uppercase tracking-[0.14em] text-neutral-500 transition-colors hover:text-neutral-900 sm:text-[11px] sm:tracking-[0.16em]',
  navLinkActive: 'text-neutral-900',
  navDropdown:
    'absolute left-1/2 top-full z-50 mt-1 max-h-[min(70vh,24rem)] min-w-[16rem] -translate-x-1/2 overflow-y-auto rounded-xl border border-neutral-200/90 bg-white py-2 shadow-[0_12px_40px_-12px_rgba(0,0,0,0.18)]',
  mobileMenu:
    'max-h-[min(70vh,28rem)] overflow-y-auto border-t border-neutral-100 bg-white px-4 py-4 md:hidden',
  trustBar: 'border-b border-neutral-200/60 bg-[#faf9f7]',
  trustGrid:
    'mx-auto flex max-w-7xl gap-2.5 overflow-x-auto px-3 py-3.5 snap-x snap-mandatory scrollbar-none xs:gap-3 xs:px-4 xs:py-4 sm:grid sm:grid-cols-3 sm:gap-4 sm:overflow-visible sm:py-5 md:gap-5',
  trustCard:
    'flex min-w-[85%] shrink-0 snap-center items-center gap-2.5 rounded-2xl border border-neutral-200/80 bg-white px-3 py-3 shadow-[0_2px_12px_-4px_rgba(0,0,0,0.08)] xs:min-w-[78%] xs:gap-3 xs:px-4 xs:py-3.5 sm:min-w-0 sm:flex-col sm:items-center sm:gap-2.5 sm:rounded-none sm:border-0 sm:bg-transparent sm:px-3 sm:py-2 sm:shadow-none md:px-5',
  trustIconWrap:
    'flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-neutral-900/[0.06] text-neutral-800 xs:h-11 xs:w-11 sm:h-12 sm:w-12',
  trustTitle:
    'text-xs font-medium leading-snug text-neutral-900 xs:text-[13px] sm:text-center sm:text-sm',
  trustText:
    'mt-0.5 text-[10px] leading-snug text-neutral-500 xs:text-[11px] sm:text-center sm:text-xs',
  main: 'mx-auto w-full max-w-7xl px-3 py-4 xs:px-4 xs:py-5 sm:py-6 md:py-8',
  breadcrumb: 'mb-2 truncate text-[11px] text-neutral-500 xs:mb-3 xs:text-xs',
  breadcrumbLink: 'hover:text-neutral-800 underline-offset-2 hover:underline',
  pageTitle:
    'text-xl font-light uppercase tracking-[0.1em] text-neutral-900 xs:text-2xl md:text-3xl md:tracking-[0.12em]',
  layout: 'flex flex-col gap-6 lg:flex-row lg:gap-8',
  sidebarDesktop: 'hidden lg:block lg:w-56 lg:shrink-0 xl:w-64',
  sidebarSticky: 'sticky top-[5.5rem] max-h-[calc(100dvh-6.5rem)] space-y-5 overflow-y-auto overscroll-contain pr-1 xl:top-28',
  filterDrawerBackdrop: 'fixed inset-0 z-50 bg-black/45 lg:hidden',
  filterDrawerPanel:
    'fixed inset-y-0 left-0 z-[51] flex w-[min(100%,20rem)] flex-col bg-white shadow-2xl lg:hidden',
  filterDrawerHeader:
    'flex shrink-0 items-center justify-between border-b border-neutral-200 px-4 py-3',
  filterDrawerBody: 'min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4',
  filterDrawerFooter:
    'shrink-0 border-t border-neutral-200 p-4',
  sidebar: 'space-y-5 border-t border-neutral-200 pt-4 lg:border-t-0 lg:pt-0',
  filterTitle: 'mb-2 text-sm font-semibold text-neutral-800',
  filterItem:
    'block w-full py-0.5 text-left text-[13px] text-neutral-600 transition hover:text-neutral-900 sm:text-sm',
  filterItemActive: 'font-medium text-neutral-900',
  filterCount: 'text-neutral-400',
  toolbar:
    'mb-4 flex flex-col gap-2 border-b border-neutral-200 pb-4 sm:flex-row sm:flex-wrap sm:items-center',
  toolbarSearch: 'w-full min-w-0 sm:min-w-[12rem] sm:flex-1',
  toolbarActions: 'flex w-full flex-col gap-2 xs:flex-row sm:w-auto sm:flex-nowrap',
  toolbarSelect: 'w-full min-w-0 xs:flex-1 sm:min-w-[11rem] sm:flex-none',
  toolbarFilterBtn: 'w-full xs:w-auto xs:shrink-0 lg:hidden',
  input:
    'w-full rounded-none border border-neutral-300 bg-white px-3 py-2.5 text-base text-neutral-800 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none sm:py-2 sm:text-sm',
  select:
    'w-full rounded-none border border-neutral-300 bg-white px-3 py-2.5 text-base text-neutral-800 focus:border-neutral-900 focus:outline-none sm:py-2 sm:text-sm',
  btnFilter:
    'w-full border border-neutral-900 bg-white px-4 py-2.5 text-[11px] uppercase tracking-[0.15em] text-neutral-900 transition hover:bg-neutral-900 hover:text-white sm:py-2',
  btnApply:
    'mt-2 w-full border border-neutral-900 bg-neutral-900 py-2.5 text-[11px] uppercase tracking-[0.15em] text-white transition hover:bg-neutral-800 sm:py-2',
  btnLoadMore:
    'w-full max-w-xs border border-neutral-900 bg-white px-6 py-3 text-[11px] uppercase tracking-[0.15em] text-neutral-900 transition hover:bg-neutral-900 hover:text-white disabled:opacity-50 sm:w-auto sm:py-2.5',
  productGrid:
    'grid grid-cols-2 gap-x-2.5 gap-y-6 xs:gap-x-3 xs:gap-y-7 sm:gap-x-4 sm:gap-y-8 md:grid-cols-3 xl:grid-cols-4',
  card: 'group relative flex h-full flex-col bg-white',
  cardImageWrap: 'relative aspect-square overflow-hidden bg-neutral-50',
  cardBadge:
    'absolute left-0 top-0 z-10 max-w-[90%] truncate bg-neutral-900/85 px-1.5 py-0.5 text-[8px] uppercase tracking-wider text-white xs:px-2 xs:py-1 xs:text-[9px]',
  cardColorsBadge:
    'absolute bottom-1.5 left-1.5 z-10 max-w-[calc(100%-0.75rem)] truncate rounded-sm bg-white/95 px-1.5 py-0.5 text-[9px] text-neutral-700 shadow-sm ring-1 ring-neutral-200 xs:bottom-2 xs:left-2 xs:px-2 xs:text-[10px]',
  cardOverlay:
    'absolute inset-0 z-[5] hidden items-end justify-center bg-gradient-to-t from-black/40 via-transparent to-transparent p-2 opacity-0 transition group-hover:opacity-100 sm:flex sm:p-3',
  cardBody: 'flex flex-1 flex-col px-0.5 pb-1 pt-2 xs:pt-3',
  cardTitle:
    'text-xs font-normal leading-snug text-neutral-800 line-clamp-2 xs:text-sm',
  cardMeta: 'mt-1 text-[10px] text-neutral-500 line-clamp-2 xs:text-[11px]',
  cardPrice: 'mt-1.5 text-sm font-medium text-neutral-900 xs:mt-2 xs:text-base',
  btnComprar:
    'mt-auto w-full bg-neutral-900 py-2 text-[10px] uppercase tracking-[0.16em] text-white transition hover:bg-neutral-800 xs:py-2.5 xs:text-[11px] xs:tracking-[0.18em]',
  btnComprarOverlay:
    'w-full bg-white py-2 text-[10px] uppercase tracking-[0.16em] text-neutral-900 shadow-md transition hover:bg-neutral-100 xs:py-2.5 xs:text-[11px]',
  categoryPills:
    'mb-3 flex gap-2 overflow-x-auto pb-1 scrollbar-none lg:hidden',
  categoryPill:
    'shrink-0 rounded-full border border-neutral-300 bg-white px-2.5 py-1 text-[9px] uppercase tracking-[0.1em] text-neutral-700 transition hover:border-neutral-900 hover:text-neutral-900 xs:px-3 xs:py-1.5 xs:text-[10px] xs:tracking-[0.12em]',
  categoryPillActive: 'border-neutral-900 bg-neutral-900 text-white',
  activeFilterBar: 'mb-3 flex flex-wrap gap-1.5 lg:hidden',
  activeFilterChip:
    'inline-flex max-w-full items-center gap-1 truncate rounded-full border border-neutral-300 bg-white px-2.5 py-1 text-[10px] text-neutral-700',
  footer:
    'mt-8 border-t border-neutral-200 bg-white px-4 py-6 text-center text-xs text-neutral-500 sm:mt-12 sm:py-8',
  cookieBar:
    'fixed bottom-0 left-0 right-0 z-50 border-t border-neutral-200 bg-white px-3 py-3 shadow-lg safe-bottom sm:px-4',
  cookieInner:
    'mx-auto flex max-w-7xl flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-between',
} as const

export function formatWholesalePrice(value: number): string {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value)
}
