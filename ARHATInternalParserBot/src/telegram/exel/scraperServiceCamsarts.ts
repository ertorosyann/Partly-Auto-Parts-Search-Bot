import axios from 'axios';
import * as path from 'path';
import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import * as cheerio from 'cheerio';
import * as XLSX from 'xlsx';
import * as xml2js from 'xml2js';
import { Worker } from 'worker_threads';

interface ProductData {
  title: string;
  articul: string;
  price: string;
  brand: string;
  url: string;
}

@Injectable()
export class ScraperCamspartService {
  private readonly sitemapUrl = 'https://spb.camsparts.ru/sitemap.xml';
  private readonly logger = new Logger(ScraperCamspartService.name);

  constructor() {
    this.scrapeAndExport().catch((err) =>
      this.logger.error('Initial scraping failed:', err),
    );
  }

  @Cron(CronExpression.EVERY_3_HOURS)
  async handleCron() {
    this.logger.log('Running scheduled scraping...');
    try {
      await this.scrapeAndExport();
      this.logger.log('✅ Scheduled scraping completed.');
    } catch (error) {
      this.logger.error('Scheduled scraping failed:', error);
    }
  }

  // ✅ Made public and now returns a string (file path) or null
  public async scrapeAndExport(): Promise<string | null> {
    this.logger.log(`Fetching sitemap: ${this.sitemapUrl}`);
    const productUrls = await this.getProductUrlsFromSitemap(this.sitemapUrl);

    const filteredUrls = productUrls.filter((url) =>
      url.includes('katalog-cummins'),
    );

    if (filteredUrls.length === 0) {
      this.logger.warn('No valid product URLs found.');
      return null;
    }

    const concurrency = 6;
    const chunks: string[][] = [];
    const chunkSize = Math.ceil(filteredUrls.length / concurrency);

    for (let i = 0; i < filteredUrls.length; i += chunkSize) {
      chunks.push(filteredUrls.slice(i, i + chunkSize));
    }

    this.logger.log(`🧵 Launching ${chunks.length} worker threads...`);

    try {
      const results = await Promise.all(
        chunks.map((chunk, i) => {
          this.logger.log(
            `➡️ Worker ${i + 1} started with ${chunk.length} URLs`,
          );
          return runWorker(chunk);
        }),
      );

      const products = results.flat();

      if (products.length === 0) {
        this.logger.warn('No products were scraped by workers.');
        return null;
      }

      const filePath = path.join(
        process.cwd(),
        'src',
        'telegram',
        'scraper',
        'camsparts.xlsx',
      );

      this.saveProductsToExcel(filePath, products);
      this.logger.log(`✅ Excel file saved: ${filePath}`);
      return filePath;
    } catch (error) {
      this.logger.error('Worker scraping failed:', error.message || error);
      return null;
    }
  }

  private async getProductUrlsFromSitemap(
    sitemapUrl: string,
  ): Promise<string[]> {
    try {
      const response = await axios.get(sitemapUrl);
      const parser = new xml2js.Parser();
      const result = await parser.parseStringPromise(response.data);

      if (!result.urlset || !result.urlset.url) {
        throw new Error('Invalid sitemap structure');
      }

      return result.urlset.url.map((urlObj: any) => urlObj.loc[0]);
    } catch (error) {
      this.logger.error(
        'Failed to fetch or parse sitemap.',
        error.message || error,
      );
      return [];
    }
  }

  private async getProductData(url: string): Promise<ProductData | null> {
    try {
      const { data: html } = await axios.get(url);
      const $ = cheerio.load(html);

      const titleRaw = $('.shop_product__title[itemprop="name"]').text().trim();
      const title = titleRaw.toUpperCase();
      if (!title) return null;

      const articulRaw = $(
        '.shop_product__article span[itemprop="productID"]',
      ).text();
      const articul = articulRaw.replace(/Артикул:\s*/i, '').trim();

      const price = $('.price__new [itemprop="price"]').text().trim();

      const brandMatch = title.match(/\b[A-ZА-Я]{3,}\b/);
      const brand = brandMatch ? brandMatch[0] : '';

      return { title, articul, price, brand, url };
    } catch (error) {
      this.logger.warn(
        `Failed to scrape product data from: ${url}`,
        error.message || error,
      );
      return null;
    }
  }

  private saveProductsToExcel(filePath: string, products: ProductData[]) {
    const worksheetData = products.map((p) => ({
      Articule: p.articul,
      Name: p.title,
      Price: p.price,
      Brand: p.brand,
      URL: p.url,
    }));

    const worksheet = XLSX.utils.json_to_sheet(worksheetData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Products');

    XLSX.writeFile(workbook, filePath);
  }
}
function runWorker(urls: string[]): Promise<ProductData[]> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(
      path.join(__dirname, 'scraperCamspart.worker.js'),
      {
        workerData: { urls },
      },
    );

    worker.on('message', (data) => resolve(data));
    worker.on('error', reject);
    worker.on('exit', (code) => {
      if (code !== 0) {
        reject(new Error(`Worker stopped with exit code ${code}`));
      }
    });
  });
}
