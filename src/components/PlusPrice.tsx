import { useStrings } from '../i18n/strings'

/** The approved Plus price with its real availability, shared by the homepage and the Plus page. */
export function PlusPrice({ checkoutOpen }: { checkoutOpen: boolean }) {
  const plus = useStrings().plus

  return (
    <div className="plus-price" role="group" aria-label={`${plus.priceLabel} ${plus.priceAmount} ${plus.pricePeriod}`}>
      <p className="plus-price__label">{plus.priceLabel}</p>
      <p className="plus-price__amount">
        <span className="price">{plus.priceAmount}</span>
        <span className="plus-price__period">{plus.pricePeriod}</span>
      </p>
      <p className={checkoutOpen ? 'plus-price__status plus-price__status--open' : 'plus-price__status'}>{checkoutOpen ? plus.priceStatus.open : plus.priceStatus.closed}</p>
      <p className="plus-price__disclosure">{plus.priceDisclosure}</p>
    </div>
  )
}
