import { IsDateString, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateRentRecordDto {
  @IsString() month: string;
  @IsDateString() paidDate: string;
  @IsString() paidBy: string;
  @Type(() => Number) @IsNumber() @Min(0) electricityPrevious: number;
  @Type(() => Number) @IsNumber() @Min(0) electricityCurrent: number;
  @Type(() => Number) @IsNumber() @Min(0) perUnit: number;
  @Type(() => Number) @IsNumber() @Min(0) trash: number;
  @Type(() => Number) @IsNumber() @Min(0) rent: number;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) water?: number;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) other?: number;
}
