import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class CancelAppointmentDto {
  @ApiPropertyOptional({
    example: 'Cliente canceló por imprevisto',
    description: 'Motivo opcional de la cancelación',
  })
  @IsOptional()
  @IsString()
  @MaxLength(250)
  reason?: string;
}
