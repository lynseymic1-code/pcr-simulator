/** 22 premières + 22 dernières bases : les extrémités où se fixent les amorces. */
export function displaySequence(seq) {
  return seq.length <= 44 ? seq : seq.slice(0, 22) + seq.slice(-22);
}
