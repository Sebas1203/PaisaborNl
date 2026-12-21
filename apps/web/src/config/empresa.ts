// Identidad y datos de facturación de Paisabor: única fuente para el nombre comercial, el nombre
// fiscal y los datos legales que muestra la tienda.
// Fuente: factura Paisabor 1007-26 (Consulado General de Colombia, 16/12/2026).
// TODO: actualizar cuando se formalice la VOF.
import { EMAIL_CONTACTO, WHATSAPP_DISPLAY } from './contact';
import { direccionCorta } from './sedes';

export const EMPRESA = {
  /** Nombre registrado en factura */
  nombreFiscal: 'Paisabor',
  /** Marca comercial completa */
  marca: 'Paisabor Típico – El sabor de casa',
  /** Nombre corto de la marca (cabeceras, logotipo, metadata) */
  marcaCorta: 'Paisabor Típico',
  kvk: '87222485',
  btwId: 'NL004378252B18',
  /** Dirección fiscal según factura. No es la dirección del restaurante ni de recogida. */
  direccionFiscal: 'Nat King Cole straat 126, 1311 PL Almere, Nederland',
  /** Restaurante y punto de recogida (config/sedes.ts) */
  direccionRecogida: direccionCorta(),
  telefono: WHATSAPP_DISPLAY,
  email: EMAIL_CONTACTO,
  web: 'paisabor.com',
  webUrl: 'https://paisabor.com',
  // La cuenta bancaria (IBAN) no va en el código: el repositorio es público. Se indica en cada factura.
} as const;

/** "Paisabor · KvK 87222485 · BTW-ID NL004378252B18 · Nat King Cole straat 126, 1311 PL Almere, Nederland" */
export const lineaLegal = () =>
  [EMPRESA.nombreFiscal, `KvK ${EMPRESA.kvk}`, `BTW-ID ${EMPRESA.btwId}`, EMPRESA.direccionFiscal].join(' · ');
