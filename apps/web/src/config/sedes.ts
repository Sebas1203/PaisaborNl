// Sedes de Paisabor: única fuente para direcciones y puntos de recogida.
// Es la dirección del restaurante y de recogida; la dirección fiscal está en config/empresa.ts.

export interface Sede {
  id: string;
  nombre: string;
  direccion: string;
  ciudad: string;
  pais: string;
  /** Se puede recoger el pedido en esta sede */
  recoger: boolean;
}

// El horario se edita en /admin/horario (configuracion.horario). No anunciar una segunda sede hasta que haya fecha confirmada.
export const SEDES: Sede[] = [
  {
    id: 'singel-494',
    nombre: 'Paisabor Típico',
    direccion: 'Singel 494',
    ciudad: 'Ámsterdam',
    pais: 'Países Bajos',
    recoger: true,
  },
];

export const SEDE_PRINCIPAL = SEDES[0];

/** "Singel 494, Ámsterdam" */
export const direccionCorta = (sede: Sede = SEDE_PRINCIPAL) => `${sede.direccion}, ${sede.ciudad}`;
