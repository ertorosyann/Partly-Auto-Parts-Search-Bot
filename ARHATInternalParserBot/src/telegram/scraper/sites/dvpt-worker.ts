import { parentPort } from 'worker_threads';
import puppeteer, { Puppeteer } from 'puppeteer';
import { ScrapedProduct } from 'src/types/context.interface';
import { BRANDS, SOURCE_URLS } from 'src/constants/constants';

let browser: any;

async function scrapeSingleProduct(article: string): Promise<ScrapedProduct[]> {
  const result: ScrapedProduct[] = [];
  console.log(article);

  if (!browser) {
    browser = await puppeteer.launch({
      headless: true,
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        // add more args here to optimize performance if needed
      ],
    });
  }

  const page = await browser.newPage();

  try {
    await page.setUserAgent(
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36',
    );
    await page.setViewport({ width: 1280, height: 800 });

    await page.goto(SOURCE_URLS.dvpt, {
      waitUntil: 'domcontentloaded',
      timeout: 30000,
    });

    await page.type('#search_form_input', article);

    await Promise.all([
      page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 20000 }),
      page.click('input[type="submit"][title="Искать"]'),
    ]);

    const firstLink = await page.$('.goods a[itemprop="url"]');
    if (!firstLink) {
      await page.close();
      return result;
    }

    // await Promise.all([
    //   page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 20000 }),
    //   firstLink.click(),
    // ]);

    // await page.waitForSelector('.goods_wrapper', { timeout: 10000 });
    // const products = await page.evaluate((article) => {
    //   const results: ScrapedProduct[] = [];

    //   const items = document.querySelectorAll('.goods .goods_btn_qt');
    //   return items.length;
    //   items.forEach((el) => {
    //     const title =
    //       el
    //         .querySelector('a[itemprop="url"] span.name')
    //         ?.textContent?.trim() ?? '';

    //     const url =
    //       el.querySelector('a[itemprop="url"]')?.getAttribute('href') ?? '';

    //     const priceText =
    //       el.querySelector('.price')?.textContent?.trim() ?? '0';
    //     const price = parseInt(priceText.replace(/[^\d]/g, ''), 10) || 0;

    //     const brandStyle =
    //       el.querySelector('.brand_img')?.getAttribute('style') ?? '';
    //     const brandMatch = /url\(([^)]+)\)/.exec(brandStyle);
    //     const brandImageUrl = brandMatch ? brandMatch[1] : '';

    //     const inStockText =
    //       el.querySelector('.info.inStock')?.textContent?.trim() ?? '';
    //     const stock = inStockText.includes('В наличии')
    //       ? 'In stock'
    //       : 'Out of stock';
    //     let brand = '';
    //     if (brandImageUrl) {
    //       const parts = brandImageUrl.split('/');
    //       const fileName = parts[parts.length - 1]; // e.g. Swift Plant Spares LTD.jpg
    //       brand = fileName.replace(/\.[^/.]+$/, ''); // remove .jpg or any extension
    //     }
    //     results.push({
    //       name: title,
    //       price: priceText,
    //       brand,
    //       shop: 'dvot',
    //     });
    //   });

    //   return results;
    // }, article);
    const products = await page.evaluate((article) => {
      const items = document.querySelectorAll('[itemprop="itemListElement"]');
      const results: any = [];

      items.forEach((item) => {
        const nameElement = item.querySelector(
          '[itemprop="name"]',
        ) as HTMLElement | null;
        const priceElement = item.querySelector('.price') as HTMLElement | null;
        const brandElement = item.querySelector(
          '.brand_img',
        ) as HTMLElement | null;

        const name = nameElement?.textContent?.trim() ?? null;
        const price = priceElement?.textContent?.trim() ?? null;

        // Extract brand name from background image URL
        let brand: string | null = null;
        if (brandElement?.style.backgroundImage) {
          const match =
            brandElement.style.backgroundImage.match(/\/([^\/]+)\.jpg/i);
          brand = match ? decodeURIComponent(match[1]) : null;
        }

        results.push({ name, price, brand, article });
      });
      return results;
    }, article);

    await page.close();

    return products as ScrapedProduct[];
  } catch (err) {
    console.error(`Error scraping ${article}:`, err);
    await page.close();

    return [];
  }
}

parentPort!.on('message', async (productName: string) => {
  try {
    const result = await scrapeSingleProduct(productName);
    parentPort!.postMessage(result);
  } catch (err) {
    parentPort!.postMessage({ shop: 'dvpt', found: false });
  }
});

// Clean up browser on exit
process.on('exit', async () => {
  if (browser) {
    await browser.close();
  }
});
