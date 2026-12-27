export function QuantityStepper({
  name,
  qty,
  onAdd,
  onRemove,
}: {
  name: string
  qty: number
  onAdd: () => void
  onRemove: () => void
}) {
  return (
    <div className="flex items-center justify-between rounded-[0.625rem] bg-primary text-on-primary">
      <button type="button" aria-label={`Quitar uno de ${name}`} onClick={onRemove} className="h-11 w-11 text-xl">
        −
      </button>
      <span className="text-[0.9375rem] font-semibold tabular-nums" aria-live="polite">
        {qty}
      </span>
      <button type="button" aria-label={`Sumar uno de ${name}`} onClick={onAdd} className="h-11 w-11 text-xl">
        +
      </button>
    </div>
  )
}
