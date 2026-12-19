import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type RentRecordDocument = HydratedDocument<RentRecord>;

@Schema({ timestamps: true })
export class RentRecord {
  @Prop({ required: true, trim: true }) month: string;
  @Prop({ required: true }) paidDate: Date;
  @Prop({ required: true, trim: true }) paidBy: string;
  @Prop({ required: true, min: 0 }) electricityPrevious: number;
  @Prop({ required: true, min: 0 }) electricityCurrent: number;
  @Prop({ required: true, min: 0 }) electricityUnits: number;
  @Prop({ required: true, min: 0 }) perUnit: number;
  @Prop({ required: true, min: 0 }) electricityCost: number;
  @Prop({ required: true, min: 0, default: 0 }) trash: number;
  @Prop({ required: true, min: 0, default: 0 }) rent: number;
  @Prop({ required: true, min: 0, default: 0 }) water: number;
  @Prop({ required: true, min: 0, default: 0 }) other: number;
  @Prop({ required: true, min: 0 }) total: number;
}

export const RentRecordSchema = SchemaFactory.createForClass(RentRecord);
RentRecordSchema.index({ paidDate: -1 });
