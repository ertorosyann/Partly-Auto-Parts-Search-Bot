import { Worker } from 'worker_threads';
import * as path from 'path';
import { ScrapedProduct } from 'src/types/context.interface';

export async function scrapeDvPt(
  productNumbers: string[],
): Promise<ScrapedProduct[]> {
  const maxThreads = 8; // Fixed number of workers
  const results: ScrapedProduct[] = [];
  const queue = [...productNumbers]; // Copy of products
  const workers: Worker[] = [];
  const idleWorkers: Worker[] = [];
  const workerResults: Map<Worker, ScrapedProduct[]> = new Map();

  return new Promise((resolve) => {
    // Create and start workers
    for (let i = 0; i < maxThreads; i++) {
      const worker = new Worker(path.join(__dirname, 'dvpt-worker.js'));
      workers.push(worker);
      idleWorkers.push(worker);
      workerResults.set(worker, []);

      worker.on('message', (result: ScrapedProduct) => {
        // Save the result for this worker
        workerResults.get(worker)!.push(result);

        // Assign next product or mark worker idle
        if (queue.length > 0) {
          const nextProduct = queue.shift()!;
          worker.postMessage(nextProduct);
        } else {
          // No more products, mark worker idle
          idleWorkers.push(worker);

          // Check if all done
          if (idleWorkers.length === maxThreads) {
            // Collect all results
            for (const resList of workerResults.values()) {
              results.push(...resList);
            }
            // Cleanup workers
            for (const w of workers) w.terminate();
            resolve(results);
          }
        }
      });

      worker.on('error', (err) => {
        console.error('Worker error:', err);
        // On error, push fallback result and assign next or finish
        workerResults.get(worker)!.push({ shop: 'dvpt', found: false });
        if (queue.length > 0) {
          const nextProduct = queue.shift()!;
          worker.postMessage(nextProduct);
        } else {
          idleWorkers.push(worker);
          if (idleWorkers.length === maxThreads) {
            for (const resList of workerResults.values()) {
              results.push(...resList);
            }
            for (const w of workers) w.terminate();
            resolve(results);
          }
        }
      });

      // When worker is ready, send first product if any
      worker.once('online', () => {
        if (queue.length > 0) {
          const product = queue.shift()!;
          worker.postMessage(product);
          // Remove from idle since busy now
          idleWorkers.splice(idleWorkers.indexOf(worker), 1);
        }
      });
    }
  });
}
