// Shipping quote: packs an order into boxes, largest items first, each into the first box it fits.
const BOX = 20; // litres
const PRICE_PER_BOX = 4;

/** The shipping price for items of these sizes, in litres. */
export async function quote(sizes) {
  const space = []; // litres left in each box
  for (const size of [...sizes].sort((a, b) => b - a)) {
    const i = space.findIndex(left => left >= size);
    if (i < 0) space.push(BOX - size); else space[i] -= size;
  }
  return { boxes: space.length, shipping: space.length * PRICE_PER_BOX };
}
