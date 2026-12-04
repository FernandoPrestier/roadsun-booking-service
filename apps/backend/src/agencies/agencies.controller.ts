import { Controller, Get, Param, ParseUUIDPipe, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { AgenciesService } from './agencies.service.js';
import { GetSlotsQueryDto } from './dto/get-slots-query.dto.js';

@ApiTags('Agencies')
@Controller('agencies')
export class AgenciesController {
  constructor(private readonly agenciesService: AgenciesService) {}

  @Get()
  @ApiOperation({
    summary: 'Listar agencias activas con sus horarios y servicios',
  })
  findAll() {
    return this.agenciesService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Obtener detalle de una agencia por ID' })
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.agenciesService.findOne(id);
  }

  @Get(':id/slots')
  @ApiOperation({
    summary: 'Consultar franjas horarias disponibles por fecha y servicio',
  })
  getSlots(
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: GetSlotsQueryDto,
  ) {
    return this.agenciesService.getAvailableSlots(
      id,
      query.date,
      query.agencyServiceId,
    );
  }
}
