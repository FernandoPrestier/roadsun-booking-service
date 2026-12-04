# Citas de servicio multiagencia    

> **Descripcion**
> Un grupo automotriz con varias agencias quiere que sus clientes agenden citas de servicio. 
>  -   Al menos tres agencias, cada una con horario y capacidad por franja.
>  -   El cliente agenda eligiendo agencia, vehículo (VIN o placas), servicio, fecha y hora. Una franja no debe sobrevenderse, aun si dos personas reservan al mismo tiempo.
>  -   El asesor ve solo las citas de su agencia y puede confirmarlas, reprogramarlas o cancelarlas, con historial de cambios.
>  -   Un recordatorio simulado mediante una cola o tarea programada que registre el envío. No se requiere WhatsApp real.
>  -   El sistema de taller se simula con un servicio que a veces tarda o falla; la aplicación debe tolerarlo.

>**Stack sugerido**
>TypeScript, React, Node (Fastify o similar), PostgreSQL y Prisma. Puede usar otro si justifica la elección.

## Interpretación por hechos:
1.  (N) Agencias automotrices 
	→ Tienen **citas de servicios.**
	→ Tiene horario
	→ Tiene capacidad por franja (bloque de tiempo)
2. (X) Cliente
	→ Selecciona agencia
	→ Selecciona vehículo (vin o placas)
	→ Selecciona servicio
	→ Selecciona Fecha y hora (sin sobre vender - cta al mismo tiempo)
3. (X) Asesor
	→ Tiene (x) agencia
	→ Ve citas de servicio
	→ Aprueba citas de servicio
	→ Reprograma citas de servicio
	→ Cancela citas de servicio
	→ Historial cambios

<br/>

## Plan de desarrollo

### 1. Stack tecnológico

|Área|Tecnología|
|--|--|
|Frontend|Angular Standalone + CSR|
|Lenguaje|TypeScript|
|Estilos|Tailwind CSS|
|Backend|NestJS|
|API|REST|
|Base de datos|PostgreSQL|
|ORM|Prisma|
|Validaciones|class-validator|
|Documentación API|Swagger / OpenAPI|
|Contratos compartido|TypeScript + OpenAPI Generator|
|Autenticación|JWT|
|Infraestructura|Docker Compose|
|Pruebas|Jest|

### 2. Estructura del proyecto
```
citas-multiagencia/
│
├── apps/
│   ├── frontend/              # Angular Standalone
│   └── backend/               # NestJS
│
├── libs/
│   └── shared/
│       └── contracts/         # Enums y tipos compartidos
│
├── prisma/
│   ├── schema.prisma
│   └── seed.ts
│
├── docs/
│
├── docker-compose.yml
├── package.json
└── README.md

```

### Checklist final de aceptación

#### Agencias

-   Existen al menos tres agencias.
-   Cada agencia tiene horarios propios.
-   Cada agencia tiene capacidad por franja.
-   Las franjas pueden consultarse.

#### Clientes

-   Pueden seleccionar agencia.
-   Pueden seleccionar vehículo.
-   Pueden seleccionar servicio.
-   Pueden seleccionar fecha y hora.
-   Pueden crear reservaciones.

#### Concurrencia

-   Las reservaciones utilizan transacciones.
-   No existe sobreventa.
-   Los errores revierten las operaciones.
-   Se realizan pruebas simultáneas.

#### Asesores

-   Pueden estar asignados a agencias.
-   Solo ven citas autorizadas.
-   Pueden confirmar.
-   Pueden reprogramar.
-   Pueden cancelar.
-   Se registra el historial.

### Entrega

-   Angular funcional.
-   NestJS funcional.
-   PostgreSQL funcional.
-   Prisma configurado.
-   Swagger disponible.
-   Docker Compose funcional.
-   Documentación completa.
-   Pruebas ejecutadas.
