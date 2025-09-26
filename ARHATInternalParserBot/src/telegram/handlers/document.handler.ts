import { Injectable } from '@nestjs/common';
import { Context, ScrapedProduct } from 'src/types/context.interface';
import { Message } from 'telegraf/typings/core/types/typegram';
import { parseExcelFromTelegram } from '../exel/parse.and.read';
import { createResultExcelBuffer } from '../exel/generator.createResultExcel';
import { InputExelFile, ResultRowTest } from '../exel/exel.types';
import { getMainMenuKeyboard } from '../utils/manu';
import { UsersService } from '../authorization/users.service';
import { ExcelCacheLoaderService } from '../cache/cache.service';
import { normalizeInput } from '../utils/validator';
import { getLowestPriceProduct } from '../telegram.service';
import { scrapeAll } from '../scraper';
import { title } from 'process';

type ExcelData = {
  Sklad: Record<string, ProductData[]>;
  Solid: Record<string, ProductData[]>;
  Seltex: Record<string, ProductData[]>;
  IstkDeutz: Record<string, ProductData[]>;
  Voltag: Record<string, ProductData[]>;
  Shtren: Record<string, ProductData[]>;
  // UdtTexnika: Record<string, ProductData[]>;
  Camspart: Record<string, ProductData[]>;
  Dvpt: Record<string, ProductData[]>;
  Pcagroup: Record<string, ProductData[]>;
  Imachinery: Record<string, ProductData[]>;
  // Zipteh: Record<string, ProductData[]>;
  // Ixora: Record<string, ProductData[]>;
  // Recamgr: Record<string, ProductData[]>;
  SeventyFour: Record<string, ProductData[]>;
};

export type ProductData = {
  title: string;
  name?: string;
  price: number;
  stock?: string | number;
  brand?: string;
  article?: string;
};

@Injectable()
export class DocumentHandler {
  constructor(
    private readonly userService: UsersService,
    private readonly excelCacheLoaderService: ExcelCacheLoaderService,
  ) {}

  async handle(ctx: Context) {
    const message = ctx.message;
    if (!message || !('document' in message)) {
      return ctx.reply('❌ Пожалуйста, отправьте Excel‑файл.');
    }

    const { document } = message as Message.DocumentMessage;
    const fileName = document.file_name ?? '';

    if (!/\.xlsx?$/.test(fileName)) {
      return ctx.reply('❌ Загрузите файл с расширением `.xlsx` или `.xls`');
    }

    try {
      await ctx.reply('🔍 Идёт проверка по складу...');

      const inputItems: InputExelFile[] = await parseExcelFromTelegram(
        document.file_id,
        ctx.telegram,
      );
      const inputs = inputItems.map((e) => e['кат.номер']);
      const dvptResult: Record<string, ProductData[]> = await scrapeAll(inputs);

      const start = performance.now();

      if (!inputItems.length) {
        return ctx.reply('Ваш файл Excel пустой.');
      }

      await ctx.reply(
        '🌐 Идёт поиск по сайтам поставщиков. Пожалуйста, подождите...',
      );

      const finalResult: ResultRowTest[] = [];
      for (const element of inputItems) {
        let article = element['кат.номер'];
        const qtyStr = element['кол-во'] || 1;

        article = normalizeInput(article);

        const data: ExcelData = this.excelCacheLoaderService.getExcelData();
        // const res = await scrapeAll([article]);
        // const resp = res.filter((e) => e.shop === 'dvpt');
        // const getProducts = (article: string): ProductData[] => {
        //   console.log(article, 'dvptResult', dvptResult);

        //   const res: ScrapedProduct[] = dvptResult.filter((e) => {
        //     return e. === article;
        //   });
        //   console.log(res);

        //   const results: ProductData[] = res.map((e) => {
        //     return {
        //       title: e.name || ' ',
        //       price: Number(e.price) || 0,
        //       brand: e.brand || ' ',
        //     };
        //   });
        //   return results;
        // };
        // const dvpt = getProducts(article);
        // console.log('dvpt', dvpt);

        //   const cleanResult: ProductData = res.map((e) => {
        //     title: e.name;
        //     price: e.price;
        //     brand: e.brand;
        //   });
        //   return res;
        // };

        let combinedDataBySource: Record<keyof ExcelData, ProductData[]> = {
          Sklad: data.Sklad[article] || [],
          Solid: data.Solid[article] || [],
          Seltex: data.Seltex[article] || [],
          IstkDeutz: data.IstkDeutz[article] || [],
          Voltag: data.Voltag[article] || [],
          Shtren: data.Shtren[article] || [],
          Camspart: data.Camspart[article] || [],
          Dvpt: dvptResult[article] || [],
          Pcagroup: data.Pcagroup[article] || [],
          Imachinery: data.Imachinery[article] || [],
          SeventyFour: data.SeventyFour[article] || [],
        };

        combinedDataBySource = filterValidPriceProducts(combinedDataBySource);
        const best = getLowestPriceProduct(combinedDataBySource);
        const lowestPrice = best ? best.product.price : 0;
        const total = lowestPrice * qtyStr;

        finalResult.push({
          name: article,
          kalichestvo: qtyStr,
          luchshayaCena: lowestPrice,
          summa: total,
          luchshiyPostavshik: best?.shop,
          sklad: combinedDataBySource.Sklad,
          'solid-t': combinedDataBySource.Solid,
          pcagroup: combinedDataBySource.Pcagroup,
          camsparts: combinedDataBySource.Camspart,
          shtern: combinedDataBySource.Shtren,
          'istk-deutz': combinedDataBySource.IstkDeutz,
          dvpt: combinedDataBySource.Dvpt,
          voltag: combinedDataBySource.Voltag,
          seltex: combinedDataBySource.Seltex,
          imachinery: combinedDataBySource.Imachinery,
          sevenFour: combinedDataBySource.SeventyFour,
        });
      }
      // console.log(finalResult);

      const filePath = createResultExcelBuffer(finalResult);
      await ctx.replyWithDocument({
        source: filePath,
        filename: 'result.xlsx',
      });

      const durationSec = ((performance.now() - start) / 1000).toFixed(2);
      await ctx.reply(`⏱ Операция заняла ${durationSec} секунд.`);

      ctx.session.step = undefined;
      const x = await getMainMenuKeyboard(
        ctx.from?.username || '',
        this.userService,
      );

      await ctx.reply('👇 Выберите, что хотите сделать дальше:', {
        parse_mode: 'MarkdownV2',
        ...x,
      });
    } catch (err) {
      console.error('Ошибка при обработке Excel:', err);
      await ctx.reply('❌ Не удалось обработать файл.');
    }
  }
}

// ✅ Функция фильтрации с удалением дубликатов по title + price + brand
function filterValidPriceProducts(
  dataBySource: Record<keyof ExcelData, ProductData[]>,
): Record<keyof ExcelData, ProductData[]> {
  const result = {} as Record<keyof ExcelData, ProductData[]>;

  for (const source in dataBySource) {
    const products = dataBySource[source as keyof ExcelData];
    const uniqueMap = new Map<string, ProductData>();

    products.forEach((product) => {
      const rawPrice = product.price;

      if (rawPrice > 0 && product.title) {
        const normalizedTitle = product.title.trim().toLowerCase();
        const normalizedBrand = product.brand?.trim().toLowerCase() || '';
        const key = `${normalizedTitle}::${rawPrice}::${normalizedBrand}`;

        if (!uniqueMap.has(key)) {
          uniqueMap.set(key, {
            ...product,
            title: normalizedTitle,
            price: rawPrice,
            brand: product.brand?.trim(),
          });
        }
      }
    });

    result[source as keyof ExcelData] = Array.from(uniqueMap.values());
  }

  return result;
}
