import { parentPort, workerData } from 'worker_threads';
import type { ScrapedProduct } from 'src/types/context.interface';

// workerData = { fnPath: string; fnName: string; products: string[]; withPage: boolean }
(async () => {
  try {
    const mod = await import(workerData.fnPath);
    const scraperFn = workerData.withPage
      ? mod[workerData.fnName].bind(null, workerData.products) // puppeteer will supply page later
      : mod[workerData.fnName].bind(null, workerData.products);

    const result: ScrapedProduct[] = await scraperFn();
    parentPort!.postMessage({ ok: true, result });
  } catch (err) {
    parentPort!.postMessage({ ok: false, err: (err as Error).message });
  }
})();
