'use client'

import { useCallback, useState, type ReactNode, type SyntheticEvent } from 'react'

/** Acordeón que monta el contenido (y fotos) solo tras la primera apertura. */
export function LazyDetailsBranch({
  className,
  summary,
  children,
  hasContent = true,
  dataStockBranch,
}: {
  className?: string
  summary: ReactNode
  children: ReactNode
  hasContent?: boolean
  dataStockBranch?: boolean
}) {
  const [contentEpoch, setContentEpoch] = useState(0)

  const onToggle = useCallback((e: SyntheticEvent<HTMLDetailsElement>) => {
    if (e.currentTarget.open) setContentEpoch((n) => n + 1)
  }, [])

  return (
    <details
      className={className}
      onToggle={onToggle}
      {...(dataStockBranch ? { 'data-stock-branch': true } : {})}
    >
      {summary}
      {contentEpoch > 0 && hasContent ? children : null}
    </details>
  )
}
