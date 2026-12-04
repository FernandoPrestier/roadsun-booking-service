import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsOptional, IsString, MaxLength } from 'class-validator';

export class RescheduleAppointmentDto {
  @ApiProperty({
    example: '2026-12-08T17:00:00.000Z',
    description: 'Nueva fecha y hora de inicio en formato ISO 8601 UTC',
  })
  @IsDateString()
  newStartAt!: string;

  @ApiPropertyOptional({
    example: 'Cliente solicitó cambio de horario',
    description: 'Motivo opcional de la reprogramación',
  })
  @IsOptional()
  @IsString()
  @MaxLength(250)
  reason?: string;
}
