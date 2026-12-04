import { ApiProperty } from '@nestjs/swagger';
import {
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsString,
  MinLength,
} from 'class-validator';
import type { AuthAccountType } from '../interfaces/jwt-payload.interface.js';

export class LoginDto {
  @ApiProperty({
    example: 'centro@roadsun.demo',
    description: 'Correo electrónico registrado del asesor o cliente',
  })
  @IsEmail({}, { message: 'El formato del correo electrónico no es válido' })
  @IsNotEmpty()
  email!: string;

  @ApiProperty({
    example: 'RoadsunDemo2026!',
    description: 'Contraseña del usuario',
  })
  @IsString()
  @MinLength(6, { message: 'La contraseña debe tener al menos 6 caracteres' })
  password!: string;

  @ApiProperty({
    enum: ['USER', 'CUSTOMER'],
    example: 'USER',
    description: 'Tipo de cuenta: USER (asesor de ventas) o CUSTOMER (cliente)',
  })
  @IsIn(['USER', 'CUSTOMER'], {
    message: 'accountType debe ser USER o CUSTOMER',
  })
  accountType!: AuthAccountType;
}
