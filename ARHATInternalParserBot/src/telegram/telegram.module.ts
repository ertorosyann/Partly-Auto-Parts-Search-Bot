import { Module } from '@nestjs/common';
import { TelegrafModule } from 'nestjs-telegraf';
import { session } from 'telegraf';
import { TelegramService } from './telegram.service';
import { HttpModule } from '@nestjs/axios';
import { StartHandler } from './handlers/start.handler';
import { TextHandler } from './handlers/text.handler';
import { HelpHandler } from './handlers/help.handler';
import { DocumentHandler } from './handlers/document.handler';
import { UsersService } from './authorization/users.service';
import { MongooseModule } from '@nestjs/mongoose';
import { User, UserSchema } from './authorization/schema/schema';
import { UserHandler } from './handlers/user.handleer';
import { ExcelCacheLoaderService } from './cache/cache.service';
import { ScheduleModule } from '@nestjs/schedule';

@Module({
  imports: [
    // StockModule,
    TelegrafModule.forRootAsync({
      useFactory: () => ({
        token: '7559110061:AAF0PoNa0rpNkEfwPG-PJq1xdhRjrgrzUtE',
        middlewares: [session()],
      }),
    }),
    HttpModule,
    MongooseModule.forFeature([{ name: User.name, schema: UserSchema }]), // ✅
    ScheduleModule.forRoot(),
  ],
  providers: [
    TelegramService,
    StartHandler,
    HelpHandler,
    TextHandler,
    DocumentHandler,
    UserHandler,
    UsersService,
    ExcelCacheLoaderService,
    // CombineService,
    // SkladService, // + done
    // ScraperService74Parts, // ++ done
    // ScraperServiceIxora, // ++ done
    // ScraperServiceZipteh, // ++done
    // ScraperServiceDvPt, // ++done
    // ScraperServiceUdtTechnika, //++ done
    // ScraperImachineryService, //++ done
    // ScraperRecamgrService, // chilnum  interestik.info
    // ScraperServicePcagroup, //++ done
    // ScraperCamspartService, //++ done
    // ScraperServiceIstkDeutz, // ++done
    // ScraperServiceShtren, //++ done
    // ScraperServiceVoltag, //++ done
    // ScraperSolidService, //++done
    // ScraperRecamgrService,
  ],
})
export class TelegramModule {}

// mirdiesel -- empty web page
// truckdrive -- exel chka
// truckmir -- exel chka u dandaxa

// vipBlumac -- orakan limit uni
// impart --> proxy

// intertrek.info ??
