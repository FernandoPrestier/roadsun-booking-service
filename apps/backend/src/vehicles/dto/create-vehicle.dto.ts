import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsOptional,
  IsString,
  IsUUID,
  Length,
  ValidateIf,
} from 'class-validator';

export class CreateVehicleDto {
  @ApiProperty({ description: 'UUID de la marca (Brand)' })
  @IsUUID('4')
  brandId!: string;

  @ApiProperty({ description: 'UUID del modelo (VehicleModel)' })
  @IsUUID('4')
  modelId!: string;

  @ApiProperty({ description: 'UUID del año (VehicleYear)' })
  @IsUUID('4')
  yearId!: string;

  @ApiPropertyOptional({
    example: '1NXBR32E85Z000099',
    description: 'Número de serie VIN',
  })
  @ValidateIf((o: CreateVehicleDto) => !o.licensePlate || Boolean(o.vin))
  @IsString()
  @Length(5, 30)
  vin?: string;

  @ApiPropertyOptional({
    example: 'BCN-9999',
    description: 'Placas del vehículo',
  })
  @ValidateIf((o: CreateVehicleDto) => !o.vin || Boolean(o.licensePlate))
  @IsString()
  @Length(4, 20)
  licensePlate?: string;
}
