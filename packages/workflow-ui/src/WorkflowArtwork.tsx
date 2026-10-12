import type { CSSProperties } from "react";

type WorkflowArtworkProps = {
  sectionLabel: string;
  title: string;
  seed: string;
  variant?: "thumbnail" | "hero";
};

const PALETTES = [
  ["#10283f", "#2e6680", "#d4a96b"],
  ["#2f2638", "#765477", "#d7ad72"],
  ["#173b35", "#3e7b67", "#d5b977"],
  ["#3e2d25", "#865d49", "#d3a267"],
  ["#202d45", "#4d6591", "#c99d65"],
  ["#3c303b", "#8b5d70", "#e0b17a"],
] as const;

function hash(value: string) {
  let result = 0;
  for (let index = 0; index < value.length; index += 1) result = (result * 31 + value.charCodeAt(index)) >>> 0;
  return result;
}

function motifFor(value: string) {
  const text = value.toLowerCase();
  if (/(appeal|denial|reconsider|hearing|claim)/.test(text)) return "layers";
  if (/(record|foia|document|request|evidence)/.test(text)) return "folders";
  if (/(permit|inspection|code|property|zoning)/.test(text)) return "grid";
  if (/(tenant|lease|rent|housing|landlord|repair)/.test(text)) return "home";
  if (/(dispute|debt|credit|billing|payment|fraud)/.test(text)) return "bars";
  if (/(business|vendor|contract|invoice|customer)/.test(text)) return "ledger";
  if (/(trust|probate|estate|beneficiary)/.test(text)) return "seal";
  return "letter";
}

export function WorkflowArtwork({ sectionLabel, title, seed, variant = "thumbnail" }: WorkflowArtworkProps) {
  const value = hash(seed);
  const palette = PALETTES[value % PALETTES.length];
  const motif = motifFor(`${sectionLabel} ${title}`);
  const rotate = (value % 9) - 4;
  const style = { "--art-ink": palette[0], "--art-mid": palette[1], "--art-accent": palette[2] } as CSSProperties;

  return (
    <div className={`wf-artwork wf-artwork--${variant}`} style={style} aria-hidden="true">
      <div className="wf-artwork-noise" />
      <div className="wf-artwork-paper" style={{ transform: `rotate(${rotate}deg)` }}>
        <span className="wf-artwork-rule" />
        <span className="wf-artwork-rule wf-artwork-rule--short" />
        <span className="wf-artwork-seal" />
      </div>
      <svg className={`wf-artwork-motif wf-artwork-motif--${motif}`} viewBox="0 0 180 120" fill="none">
        {motif === "layers" && <><path d="m18 70 72-34 72 34-72 34-72-34Z" /><path d="m18 52 72-34 72 34-72 34-72-34Z" /><path d="m18 34 72-34 72 34-72 34-72-34Z" /></>}
        {motif === "folders" && <><path d="M18 34h43l11 12h90v58H18V34Z" /><path d="M18 51h144" /><path d="M38 69h78M38 82h58" /></>}
        {motif === "grid" && <><rect x="28" y="18" width="124" height="84" rx="3" /><path d="M70 18v84M111 18v84M28 46h124M28 74h124" /></>}
        {motif === "home" && <><path d="m22 58 68-42 68 42" /><path d="M38 52v54h104V52M72 106V76h32v30" /></>}
        {motif === "bars" && <><path d="M24 100V74h23v26M60 100V50h23v50M96 100V28h23v72M132 100V60h23v40" /><path d="M18 106h142" /></>}
        {motif === "ledger" && <><rect x="27" y="18" width="126" height="88" rx="3" /><path d="M27 43h126M27 70h126M60 18v88M112 18v88M39 57h9M72 57h25M124 57h17M39 84h9M72 84h25M124 84h17" /></>}
        {motif === "seal" && <><circle cx="90" cy="59" r="39" /><circle cx="90" cy="59" r="25" /><path d="m79 59 8 8 16-18" /><path d="m57 95-8 24 20-10 21 10-5-22M123 95l8 24-20-10-21 10 5-22" /></>}
        {motif === "letter" && <><rect x="24" y="27" width="132" height="78" rx="3" /><path d="m26 31 64 49 64-49M26 101l43-35M154 101l-43-35" /></>}
      </svg>
      {variant === "hero" && <div className="wf-artwork-caption"><span>{sectionLabel}</span><strong>{title}</strong></div>}
    </div>
  );
}
