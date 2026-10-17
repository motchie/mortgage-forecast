import { useEffect, useState } from "react";

/** Keep exploration of options separate from the applied page setting. */
export function ApplySelect({ label, value, options, onApply, className }: {
  label: string;
  value: string;
  options: Array<{ value: string; label: string }>;
  onApply: (value: string) => void;
  className: string;
}) {
  const [selected, setSelected] = useState(value);
  // Another picker can apply the same shared setting. Keep both controls in sync.
  useEffect(() => setSelected(value), [value]);
  return <div className={`${className} apply-select`}>
    <label><span>{label}</span><select value={selected} onChange={(event) => setSelected(event.target.value)}>
      {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
    </select></label>
    <button type="button" className="text-button" aria-label={`変更する：${label}`} onClick={() => onApply(selected)}>変更する</button>
  </div>;
}
