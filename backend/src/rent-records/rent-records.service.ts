import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Model } from 'mongoose';
import { CreateRentRecordDto } from './dto/create-rent-record.dto';
import { RentRecord, RentRecordDocument } from './schemas/rent-record.schema';

@Injectable()
export class RentRecordsService {
  constructor(@InjectModel(RentRecord.name) private model: Model<RentRecordDocument>) {}

  private calculate(dto: CreateRentRecordDto) {
    if (dto.electricityCurrent < dto.electricityPrevious) {
      throw new BadRequestException('Current electricity reading cannot be lower than previous reading.');
    }
    const electricityUnits = dto.electricityCurrent - dto.electricityPrevious;
    const electricityCost = electricityUnits * dto.perUnit;
    const other = dto.other ?? 0;
    const water = dto.water ?? 0;
    return {
      ...dto, paidDate: new Date(dto.paidDate), electricityUnits, electricityCost,
      other, water, total: electricityCost + dto.trash + water + dto.rent + other,
    };
  }

  async findAll() { return this.model.find().sort({ paidDate: -1 }).lean(); }

  async findOne(id: string) {
    this.checkId(id);
    const record = await this.model.findById(id).lean();
    if (!record) throw new NotFoundException('Rent record not found');
    return record;
  }

  async importMany(rows: CreateRentRecordDto[]) {
    if (!Array.isArray(rows) || rows.length === 0) {
      throw new BadRequestException('No valid rows found in the CSV file.');
    }
    const validRows = rows.filter((row) => row.month && row.paidDate && row.paidBy);
    if (!validRows.length) throw new BadRequestException('No valid rows found in the CSV file.');
    const documents = validRows.map((row) => this.calculate(row));
    return this.model.insertMany(documents);
  }

  async create(dto: CreateRentRecordDto) {
    return this.model.create(this.calculate(dto));
  }

  async update(id: string, dto: CreateRentRecordDto) {
    this.checkId(id);
    const record = await this.model.findByIdAndUpdate(id, this.calculate(dto), { new: true, runValidators: true }).lean();
    if (!record) throw new NotFoundException('Rent record not found');
    return record;
  }

  async remove(id: string) {
    this.checkId(id);
    const record = await this.model.findByIdAndDelete(id).lean();
    if (!record) throw new NotFoundException('Rent record not found');
    return { deleted: true };
  }

  private checkId(id: string) {
    if (!isValidObjectId(id)) throw new BadRequestException('Invalid record ID');
  }
}
