import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { RentRecordsModule } from './rent-records/rent-records.module';

@Module({
  imports: [
    MongooseModule.forRoot(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/rent_recorder'),
    RentRecordsModule,
  ],
})
export class AppModule {}
