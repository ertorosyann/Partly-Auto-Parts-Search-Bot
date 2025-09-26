// import puppeteer from 'puppeteer';
// import { BRANDS, SOURCE_URLS } from 'src/constants/constants';
// import { ScrapedProduct } from 'src/types/context.interface';

// export async function scrapeSingleProduct(
//   name: string,
// ): Promise<ScrapedProduct> {
//   const result: ScrapedProduct = {
//     found: false,
//     shop: 'dvpt',
//   };

//   const browser = await puppeteer.launch({ headless: true });
//   const page = await browser.newPage();

//   try {
//     await page.setUserAgent(
//       'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36',
//     );
//     await page.setViewport({ width: 1280, height: 800 });

//     await page.goto(SOURCE_URLS.dvpt, {
//       waitUntil: 'domcontentloaded',
//       timeout: 30000,
//     });

//     await page.type('#search_form_input', name);
//     await Promise.all([
//       page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 10000 }),
//       page.click('input[type="submit"][title="Искать"]'),
//     ]);

//     const firstLink = await page.$('.goods a[itemprop="url"]');
//     if (!firstLink) return result;

//     await Promise.all([
//       page.waitForNavigation({ waitUntil: 'domcontentloaded' }),
//       firstLink.click(),
//     ]);
//     await page.waitForSelector('h1', { timeout: 10000 });

//     const data = await page.evaluate((BRANDS) => {
//       const title = document.querySelector('h1')?.textContent?.trim() ?? '';

//       const priceText =
//         document.querySelector('.price')?.textContent?.trim() ??
//         document.querySelector('.catalog_group_price')?.textContent?.trim() ??
//         '0';
//       const price = parseInt(priceText.replace(/[^\d]/g, ''), 10) || 0;

//       let brand = '';
//       document.querySelectorAll('.item').forEach((item) => {
//         const label = item.querySelector('.title span')?.textContent?.trim();
//         if (label === 'Бренд:') {
//           brand = item.querySelector('.values span')?.textContent?.trim() ?? '';
//         }
//       });

//       return { found: true, name: title, price, brand, shop: 'dvpt' };
//     }, BRANDS);

//     return data as ScrapedProduct;
//   } catch (err) {
//     console.error(`Error scraping ${name}:`, err);
//     return result;
//   } finally {
//     await browser.close();
//   }
// }
