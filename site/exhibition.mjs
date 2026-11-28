// One pen weight for chapter wayfinding and the smaller subject illustrations.
const drawings = {
  biology:'M7 6c3-3 9-2 11 2s2 9-2 11-11 1-13-3S3 9 7 6Z M14 10a3 3 0 1 0 0 6a3 3 0 0 0 0-6Z M7 13h.01',
  genes:'M4 3c1 10 15 8 16 18M17 3C16 13 7 12 6 21M6 6h9M9 9h4M10 16h6M8 19h10',
  risks:'M12 3v17m-5 0h10M3 7l18-2M5 7l-3 7h6L5 7Zm13-2-3 7h6l-3-7Z',
  statistics:'M3 3v17h18M7 15v-3m5 3V6m5 9V9', signs:'M2 13h5l3-8 4 14 3-8 2 2h3',
  screening:'M4 3v5a4 4 0 0 0 8 0V3M8 12v3a5 5 0 0 0 10 0v-2m0-6a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z',
  guide:'M4 4h16v17H4zM8 9l1 1 2-3m2 2h4M8 15l1 1 2-3m2 2h4',
  myths:'M3 4h13v10H8l-4 3v-3H3zM18 8h3v11h-3v2l-4-2h-4',
  prevention:'M20 3c1 11-3 16-10 14-7-3-5-10 1-11 3-1 6 0 9-3ZM4 21l11-11',
  treatment:'m9 4 10 10-6 6L3 10Zm-2 9 6-6m0 3v4m-2-2h4',
  markers:'m10 3 6 3-4 8-6-3Zm5 7c6 4 3 10-2 10H6m-3 1h18M4 15l6 3',
  initiative:'M4 21V7h16v14m-10 0v-4h4v4M9 11h6m-3-3v6',
  videos:'M3 5h18v14H3zM10 9l5 3-5 3z',quiz:'M3 4h18v16H3zM7 11l3 3 6-6',
  references:'M3 4c3 0 6 0 9 3 3-3 6-3 9-3v14c-3 0-6 0-9 3-3-3-6-3-9-3zM12 7v14',
  team:'M12 4a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm-6 16v-2a6 6 0 0 1 12 0v2M18 5a3 3 0 0 1 0 6m1 3q3 1 3 5M6 5a3 3 0 0 0 0 6m-1 3q-3 1-3 5',
  plate:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Zm0 4a5 5 0 1 0 0 10 5 5 0 0 0 0-10Z',
  movement:'M15 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4Zm-10 9 4-3 4 1 2 4 5 1m-8-5-3 6-6 3m7-5 4 3 1 5',
  smoke:'M3 14h15v4H3zM15 14v4m5-8c1-3-4-3-2-7M3 3l18 18',
  blood:'M12 2c-2 4-7 9-7 13a7 7 0 1 0 14 0c0-4-5-9-7-13Zm-4 13q0 3 3 4',
  bowel:'M3 8h17l-4-4M21 16H4l4 4', pain:'M4 5q-3 8 1 15M20 5q3 8-1 15m-8-11-2 5h4l-2 4',
  empty:'M4 6v10q0 3 3 3h8q4 0 4-4V7m-12 5h8',weight:'M4 4h16v16H4zM7 8q5-4 10 0l-5 5zM12 12l2-4',
  fit:'M8 3h8v3H8zM9 6v12a3 3 0 0 0 6 0V6m-6 7h6',surgery:'m5 19 9-9m-4 0 6-7 4 3-6 7z',
  radiotherapy:'M3 6h8v5H3zM11 8l4 2m-3 2 3 3m-5-2 1 4m-7 3h17',
  chemotherapy:'M8 3h8v11H8zM10 3V2m2 12v4q0 4 5 3m-7-14h4',targeted:'M12 5a7 7 0 1 0 7 7M12 9a3 3 0 1 0 3 3m-3 0 8-8m-3 0h3v3',
  immunotherapy:'m12 2 8 4v6c0 4-4 7-8 10-4-3-8-6-8-10V6zM8 12l3 3 5-6',
  apc:'M4 9h5v6H4zm11 0h5v6h-5zM9 12h6M5 6h14m-14 12h14',
  kras:'M6 14a2 2 0 1 0 0 4 2 2 0 0 0 0-4Zm12 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM7 13l9-7',
};
export const icon = key => `<svg class="line-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="${drawings[key]}"/></svg>`;

export function trifold(t) {
  return `<fieldset class="trifold"><legend class="sr-only">${t('استكشف وجهي المطوية','Explore both sides of the printed brochure')}</legend>
    <input class="sr-only" type="radio" id="face-outer" name="face" checked><input class="sr-only" type="radio" id="face-inner" name="face">
    <div class="print-stage" aria-hidden="true"><div class="paper-shadow"></div><div class="paper-sheet" dir="ltr"><i></i><i></i><i></i></div><svg class="anatomy-seal" viewBox="107 61 259 259"><circle cx="237" cy="190" r="126" fill="#102b5b" stroke="#ffbeaa" stroke-width="3"/><circle cx="237" cy="190" r="117" fill="none" stroke="#91b7d6" stroke-dasharray="2 7"/><use href="#drawing-colon"/></svg></div>
    <div class="paper-controls"><span>${t('المطوية المطبوعة','The printed brochure')}</span><div><label for="face-outer">${t('الوجه','Front')}</label><label for="face-inner">${t('الظهر','Reverse')}</label></div></div></fieldset>`;
}

export function labPlate() {
  return `<svg class="lab-plate" viewBox="0 0 220 128" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round"><g stroke="#b0d9ff" stroke-width="3"><path fill="#27508a" d="m70 12 24 12-22 43-24-12z"/><path d="m76 8 19 10m-42 39-4 8 11 6 4-8m22-22q35 13 15 50-7 15-36 15H40l-6 8h87l-8-8H91M32 76l46 12m-23 1-4 12"/><circle cx="91" cy="49" r="7" fill="#ffbea9"/></g><path d="M107 55q26-20 46-15" stroke="#9bdbd5" stroke-dasharray="3 5"/><circle cx="173" cy="43" r="24" stroke="#8ce0d4" fill="#184b68"/><g stroke="#e6c1c1" stroke-width="2"><ellipse cx="168" cy="36" rx="8" ry="5" transform="rotate(-22 168 36)"/><ellipse cx="180" cy="47" rx="6" ry="9" transform="rotate(25 180 47)"/><circle cx="162" cy="50" r="4"/></g></svg>`;
}

export const lining = polyp => `<svg class="lining" viewBox="0 0 180 62" aria-hidden="true" fill="none"><path d="${polyp?'M4 39Q39 34 68 40Q76 40 74 30C64 6 100 1 103 21Q105 28 98 34Q92 40 102 39Q145 34 176 40':'M4 39Q44 34 90 39T176 39'}V58H4Z" fill="#ffccb9" stroke="#b36b6b" stroke-width="2"/>${Array.from({length:14},(_,i)=>`<ellipse cx="${10+i*12}" cy="${47+Math.round(2*Math.cos(i))}" rx="3.4" ry="5" fill="#b96e7b"/>`).join('')}</svg>`;
