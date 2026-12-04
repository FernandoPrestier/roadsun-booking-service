import { ApiProperty } from '@nestjs/swagger';
import { IsDateString, IsUUID } from 'class-validator';

export class GetSlotsQueryDto {
  @ApiProperty({
    example: '2026-12-07',
    description: 'Fecha a consultar en formato YYYY-MM-DD',
  })
  @IsDateString({}, { message: 'date debe tener formato válido YYYY-MM-DD' })
  date!: string;

  @ApiProperty({
    description: 'ID de AgencyService seleccionado para la agencia',
  })
  @IsUUID('4', { message: 'agencyServiceId debe ser un UUID válido' })
  agencyServiceId!: string;
}
