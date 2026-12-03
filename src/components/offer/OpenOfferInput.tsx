/**
 * Offer entry for rooms WITHOUT a guide price in the data. We never invent a
 * price or a range here — the traveller simply types what they'd pay per night.
 */
export default function OpenOfferInput({
  value,
  onChange,
  currencySymbol = '$',
  id = 'open-offer',
}: {
  value: number | null;
  onChange: (amount: number | null) => void;
  currencySymbol?: string;
  id?: string;
}) {
  return (
    <div className="w-full rounded-xl border border-[#D0D5DD] bg-white p-4">
      <label htmlFor={id} className="text-sm font-semibold text-[#101828]">Make an offer</label>
      <p className="mt-0.5 text-xs text-[#667085]">No guide price listed for this room. Enter what you’d like to pay per night.</p>
      <div className="mt-3 flex items-center gap-2 rounded-lg border border-[#D0D5DD] px-3 py-2 focus-within:border-[#1E2A4A]">
        <span className="text-sm font-semibold text-[#475467]">{currencySymbol}</span>
        <input
          id={id}
          type="number"
          inputMode="numeric"
          min={1}
          step={1}
          placeholder="Your price"
          value={value ?? ''}
          onChange={(e) => {
            const n = Math.round(Number(e.target.value));
            onChange(e.target.value === '' || !Number.isFinite(n) || n <= 0 ? null : n);
          }}
          className="w-full bg-transparent text-base font-semibold text-[#101828] outline-none"
        />
        <span className="text-xs text-[#667085]">/night</span>
      </div>
    </div>
  );
}
