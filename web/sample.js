export const sample = [
  [
    "Shift log",
    "Shift log\n2026-05-12   |   Dispatch team\nShift start: 08:00\nDelivery confirmed: Yes\nThe daily register records a signed receipt.",
  ],
  [
    "HR response",
    "HR response\n2026-05-14   |   Records office\nShift start: 09:00\nDelivery confirmed: No\nThe original receipt was not attached.",
  ],
  [
    "Delivery note",
    "Delivery note\n2026-05-13   |   Warehouse\nA driver reported leaving a parcel with reception.\nNo signature was recorded.",
  ],
].map(([name, text], i) => ({ name, id: "EX-0" + (i + 1), pages: [{ text }] }));
export const memo = [
  [
    "Purpose",
    "Compare the recorded shift times and determine what the available sources establish about delivery.",
  ],
  [
    "Summary of evidence",
    "The shift log records an 08:00 start. The HR response lists 09:00. The delivery note places a parcel at reception.",
  ],
  [
    "Preliminary observations",
    "The log refers to a signed receipt. The other records do not identify a signatory. Delivery to the intended recipient remains unresolved.",
  ],
  [
    "Next steps",
    "Request the original receipt and compare both times against the clock record.",
  ],
];
