import { Body, Controller, Delete, Get, Param, Patch, Post } from '@nestjs/common';
import { CreateRentRecordDto } from './dto/create-rent-record.dto';
import { RentRecordsService } from './rent-records.service';

@Controller('rent-records')
export class RentRecordsController {
  constructor(private readonly service: RentRecordsService) {}

  @Post('import') importMany(@Body() rows: CreateRentRecordDto[]) { return this.service.importMany(rows); }
  @Get() findAll() { return this.service.findAll(); }
  @Get(':id') findOne(@Param('id') id: string) { return this.service.findOne(id); }
  @Post() create(@Body() dto: CreateRentRecordDto) { return this.service.create(dto); }
  @Patch(':id') update(@Param('id') id: string, @Body() dto: CreateRentRecordDto) { return this.service.update(id, dto); }
  @Delete(':id') remove(@Param('id') id: string) { return this.service.remove(id); }
}
