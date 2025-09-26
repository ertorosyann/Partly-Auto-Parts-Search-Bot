import { Cluster } from 'puppeteer-cluster';
import { ScrapedProduct } from 'src/types/context.interface';

import { scrapeSeltex } from './sites/seltex'; // done 100% ++++++++++++++++++
import { scrapeIMachinery } from './sites/imachinery'; // done 100% ++++++++++++++++++
import { scrape74Parts } from './sites/74parts'; // done 100% ++++++++++++++++++
import { scrapePcaGroup } from './sites/pcagroup'; // done 100% ++++++++++++++++++
import { scrapeCamsParts } from './sites/camsparts'; // done 100% ++++++++++++++++++
import { scrapeRecamgr } from './sites/recamgr'; // done 100% ++++++++++++++++++
import { scrapeIstkDeutz } from './sites/istk-deutz'; // done 100% ++++++++++++++++++
import { intertrek } from './sites/intertrek.info'; // done 100% ++++++++++++++++++
import { scrapeIxora } from './sites/ixora'; // done 100% ++++++++++++++++++  hamapatasxanox brand chka
import { udtTechnika } from './sites/udtTechnika';
import { scrapeImpart } from './sites/impart'; // done 100% ++++++++++++++++++
import { scrapeDvPt } from './sites/scrapeDvPt';
import { scrapeVoltag } from './sites/voltag'; //
import { scrapeTruckdrive } from './sites/truckdrive'; //piti nayvi errora qcum u chisht artikul dnenq toshni chi
// src/types/context.interface.ts

type GroupedByArticle = Record<string, ProductData[]>;

// import { scrapeShtren } from './sites/shtren'; // done 100% ++++++++++++++++++   miqich dandaxacnuma
// import { scrapeTruckmir } from './sites/truckmir'; // dandax

import { scrapeMirDiesel } from './sites/mirdiesel'; // done 100% ++++++++++++++++++
import { scrapeShtren } from './sites/shtren';
import { log } from 'util';
import { ProductData } from '../handlers/document.handler';

// Scrapers config
const scrapers: {
  name: string;
  fn: (productNames: string[], page?: any) => Promise<ScrapedProduct[]>;
  usePuppeteer?: boolean;
  exelova?: boolean;
}[] = [
  // { name: 'Seltex', fn: scrapeSeltex, exelova: true }, //+ fast
  // { name: 'Voltag', fn: scrapeVoltag, exelova: true }, //+ fast
  // { name: 'Shtren', fn: scrapeShtren, exelova: true }, // + dandax 5000
  // { name: '74Parts', fn: scrape74Parts, exelova: true }, // + dandax
  // { name: 'istk-deutz', fn: scrapeIstkDeutz, exelova: true }, // + dandax // exelova
  // { name: 'camsparts', fn: scrapeCamsParts, usePuppeteer: false }, // + fast
  // { name: 'Pcagroup', fn: scrapePcaGroup, usePuppeteer: false }, // + fast
  // { name: 'Imachinery', fn: scrapeIMachinery, usePuppeteer: false }, //+ fast
  // { name: 'Recamgr', fn: scrapeRecamgr, usePuppeteer: false }, // + fast
  // + fast
  // { name: 'udtTechnika', fn: udtTechnika, usePuppeteer: false,exelova: true }, // +  dandax
  // { name: 'b2b.ixora-auto', fn: scrapeIxora, usePuppeteer: false,exelova: true }, // +
  // { name: 'Intertrek.info', fn: intertrek, usePuppeteer: false,exelova: true }, // + dandax
  // {
  //   name: 'istk-deutz',
  //   fn: scrapeIstkDeutz,
  //   exelova: true,
  // },
  // { name: 'Truckdrive', fn: scrapeTruckdrive, usePuppeteer: false,exelova: true }, // + dandax
  // { name: 'Impart', fn: scrapeImpart, usePuppeteer: false,exelova: true }, // + dandax
  // { name: 'Truckmir', fn: scrapeTruckmir, usePuppeteer: false, exelova: true }, // shaaaaat dandaxa
  // { name: 'Mirdiesel', fn: scrapeMirDiesel, usePuppeteer: false,exelova: true }, // posible server dont wokr
  { name: 'Dv-Pt', fn: scrapeDvPt }, // + dandax
];

export async function scrapeAll(
  productNames: string[],
): Promise<GroupedByArticle> {
  console.log('scrapAll ', productNames);

  const puppeteerScrapers = scrapers.filter(
    (s) =>
      s.usePuppeteer &&
      s.name !== 'Dv-Pt' && // skip this since it uses worker_threads
      s.name !== 'istk-deutz' &&
      s.name !== '74Parts' &&
      s.name !== 'Shtren' &&
      s.name !== 'Seltex' &&
      s.name !== 'Voltag',
  );

  const axiosScrapers = scrapers.filter(
    (s) =>
      !s.usePuppeteer &&
      s.name !== 'istk-deutz' &&
      s.name !== '74Parts' &&
      s.name !== 'Shtren' &&
      s.name !== 'Seltex' &&
      s.name !== 'Voltag',
  );

  // const fromExcelScrapers = scrapers.filter((e) => e.exelova === true);

  const puppeteerResults: ScrapedProduct[] = [];
  const axiosResults: ScrapedProduct[] = [];
  const fromExcelResults: ScrapedProduct[] = [];
  // for (const scraper of fromExcelScrapers) {
  //   const res = await scraper.fn(productNames);
  //   fromExcelResults.push(...res);
  // }
  // if (puppeteerScrapers.length) {
  //   const cluster = await Cluster.launch({
  //     concurrency: Cluster.CONCURRENCY_PAGE,
  //     maxConcurrency: 4,
  //     puppeteerOptions: {
  //       headless: true,
  //       args: ['--no-sandbox', '--disable-setuid-sandbox'],
  //     },
  //   });

  //   // Individual scraper tasks
  //   await Promise.all(
  //     puppeteerScrapers.map(async (scraper) => {
  //       try {
  //         console.log(`🚀 Running Puppeteer scraper: ${scraper.name}`);
  //         const result = await cluster.execute(async ({ page }) => {
  //           return scraper.fn(productNames, page);
  //         });
  //         puppeteerResults.push(...result);
  //       } catch (err) {
  //         console.error(`❌ ${scraper.name} failed`, err);
  //         puppeteerResults.push({ shop: scraper.name, found: false });
  //       }
  //     }),
  //   );

  //   await cluster.idle();
  //   await cluster.close();
  // }

  // Run axios scrapers normally
  const start = performance.now();
  const resultOfDvpt = await axiosScrapers[0].fn(productNames);

  // await Promise.all(
  //   axiosScrapers.map(async (scraper) => {
  //     console.log('mapi mej', productNames);
  //     try {
  //       // console.log(`🔍 Running Axios scraper: ${scraper.name}`);
  //       const result = await scraper.fn(productNames);

  //       axiosResults.push(...result);
  //     } catch (err: any) {
  //       console.error(
  //         `❌ Axios scraper failed in index: ${scraper.name}`,
  //         err.message,
  //       );
  //       axiosResults.push({ shop: scraper.name, found: false });
  //     }
  //   }),
  // );

  // const allResults = [...resultOfDvpt];
  const productDataArr = resultOfDvpt.flat().map(toProductData);

  return groupByArticle(productDataArr);
  // const results = await Promise.all(scrapers.map((s) => s.fn(productNames)));

  // const res = results.map((i) => i[0]);
  // console.z' = res', res);

  // return res;
}

function groupByArticle(products: ProductData[]): GroupedByArticle {
  return products.reduce<GroupedByArticle>((acc, product) => {
    if (!product.article) return acc; // skip rows without an article
    (acc[product.article] ??= []).push(product);
    return acc;
  }, {});
}
/**
 * Normalise one ScrapedProduct into a valid ProductData.
 *  - guarantees `price` is a number
 *  - guarantees `title` (falls back to `name` if missing)
 *  - keeps useful optional fields
 */
function toProductData(p: ScrapedProduct): ProductData {
  // 1. Make sure we have a number
  const priceNum =
    typeof p.price === 'string'
      ? Number(
          p.price // "12 660  Р"
            .replace(/\s+/g, '') // "12660Р"
            .replace(/[^\d.]/g, ''), // "12660"
        ) || 0
      : (p.price ?? 0);

  return {
    title: p.title ?? p.name ?? '—', // always present
    name: p.name ?? undefined,
    price: priceNum,
    stock: p.found !== undefined ? (p.found ? 1 : 0) : undefined,
    brand: p.brand,
    article: p.article ?? p.articul, // keep whichever field you scraped
  };
}
