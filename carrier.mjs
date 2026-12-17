// Stand-in for the shipping carrier's price API. Like a real one, it is usually quick and sometimes slow.
import { setTimeout as delay } from 'node:timers/promises';

export async function carrierRate() {
  await delay(250 - 600 * Math.log(1 - Math.random())); // milliseconds, with a long tail
  return 4; // dollars for each box
}
