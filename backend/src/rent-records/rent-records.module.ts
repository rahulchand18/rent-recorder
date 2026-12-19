import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { RentRecordsController } from './rent-records.controller';
import { RentRecordsService } from './rent-records.service';
import { RentRecord, RentRecordSchema } from './schemas/rent-record.schema';

@Module({
  imports: [MongooseModule.forFeature([{ name: RentRecord.name, schema: RentRecordSchema }])],
  controllers: [RentRecordsController],
  providers: [RentRecordsService],
})
export class RentRecordsModule {}
