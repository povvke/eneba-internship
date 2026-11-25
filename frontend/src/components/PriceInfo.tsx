import InfoTooltip from './InfoTooltip'

/** Info icon next to a card's price. */
export default function PriceInfo({ onSale }: { onSale: boolean }) {
  return (
    <InfoTooltip
      label="Price information"
      content={
        // PLACEHOLDER: real price information copy
        <span className="tooltip__lines">
          {onSale && <span>Strike-through price is the recommended retail price, not a reduction of the price.</span>}
          <span>Price is not final. Service fee applies at checkout.</span>
        </span>
      }
    />
  )
}
