import { Injectable } from '@nestjs/common';
import { Context } from 'src/types/context.interface';
// import { scrapeAll } from '../scraper';
import { Message } from 'telegraf/typings/core/types/typegram';
import { getMainMenuKeyboard } from '../utils/manu';
import { UsersService } from '../authorization/users.service';
// import { StockService } from 'src/stock/stock.service';
// import { ResultRow } from '../exel/exel.types';
// import { compareItems } from '../exel/comparator.exelFiles';

@Injectable()
export class TextHandler {
  constructor(
    private readonly usersService: UsersService,
    // private readonly stockService: StockService,
  ) {}

  async handle(ctx: Context) {
    if (ctx.session.step == 'add_user') {
      const message = ctx.message as Message.TextMessage;
      const textMessage = message?.text?.trim();

      if (!textMessage) {
        await ctx.reply('❌ Пожалуйста, введите ID пользователя.');
        return;
      }

      await this.usersService.addUser({
        telegramUsername: textMessage,
      });
      await ctx.reply('✅ Пользователь добавлен в базу данных.');
      ctx.session.step = undefined;
      await ctx.reply(
        'Пожалуйста, выберите, что вы хотите сделать:\n— ✍️ Написать сообщение пользователю\n— 📎 Отправить файл пользователю\n— 👥 Работать с несколькими пользователями',
        {
          parse_mode: 'MarkdownV2',
          ...(await getMainMenuKeyboard(
            ctx.from?.username || '',
            this.usersService,
          )),
        },
      );
      await ctx.reply(
        '📄 Отправьте текст или Excel-файл, и мы его обработаем.\n\n' +
          '📌 Также можете отправить вручную в одном из следующих форматов:\n\n' +
          '✅ Полный формат: 12345, 1, CAT\n' +
          '✅ Без бренда: 12345, 1\n' +
          '✅ Без количества: 12345, CAT\n' +
          '✅ Только артикул: 12345\n\n' +
          '🔁 Порядок: артикул, количество, бренд\n' +
          '❗️ Разделяйте значения запятой и соблюдайте порядок.',
      );
    } else if (ctx.session.step === 'delete_user') {
      const message = ctx.message as Message.TextMessage;
      const textMessage = message?.text?.trim();

      if (!textMessage) {
        await ctx.reply('❌ Пожалуйста, введите ID пользователя.');
        return;
      }
      const resultOfDelate = await this.usersService.deleteUser({
        telegramUsername: textMessage,
      });
      await ctx.reply(resultOfDelate);
      ctx.session.step = undefined;
      await ctx.reply(
        'Пожалуйста, выберите, что вы хотите сделать:\n— ✍️ Написать сообщение пользователю\n— 📎 Отправить файл пользователю\n— 👥 Работать с несколькими пользователями',
        {
          parse_mode: 'MarkdownV2',
          ...(await getMainMenuKeyboard(
            ctx.from?.username || '',
            this.usersService,
          )),
        },
      );
      await ctx.reply(
        '📄 Отправьте текст или Excel-файл, и мы его обработаем.\n\n' +
          '📌 Также можете отправить вручную в одном из следующих форматов:\n\n' +
          '✅ Полный формат: 12345, 1, CAT\n' +
          '✅ Без бренда: 12345, 1\n' +
          '✅ Без количества: 12345, CAT\n' +
          '✅ Только артикул: 12345\n\n' +
          '🔁 Порядок: артикул, количество, бренд\n' +
          '❗️ Разделяйте значения запятой и соблюдайте порядок.',
      );
    }
  }
}
