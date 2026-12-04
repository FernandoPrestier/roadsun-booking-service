import { ApiProperty } from '@nestjs/swagger';
import {
  IsDateString,
  IsNotEmpty,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';

export class CreateAppointmentDto {
  @ApiProperty({ description: 'UUID de la agencia seleccionada' })
  @IsUUID('4')
  agencyId!: string;

  @ApiProperty({ description: 'UUID del vehículo del cliente' })
  @IsUUID('4')
  vehicleId!: string;

  @ApiProperty({
    description: 'UUID del servicio de la agencia (AgencyService)',
  })
  @IsUUID('4')
  agencyServiceId!: string;

  @ApiProperty({
    example: '2026-12-07T16:00:00.000Z',
    description: 'Fecha y hora de inicio en formato ISO 8601 UTC',
  })
  @IsDateString()
  startAt!: string;

  @ApiProperty({
    example: 'req-client-centro-20261207-1600',
    description: 'Clave única de idempotencia para evitar envíos duplicados',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  idempotencyKey!: string;
}
