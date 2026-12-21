// CARTA DE PAISABOR (catálogo de reserva: la tienda lee la tabla menu de Supabase y usa esta lista
// solo en modo demo o si la base no responde). Debe coincidir con supabase/carta.sql.
// Fuente: «Paisabor Típico: tienda online — Información y contenidos» (Diana, 20/12/2026): menú fijo
// del 17/12/2026, con sancocho de res y tamal incorporados con aprobación de Diana.
// Precios en EUR con BTW incluido. Fotos en apps/web/public/images/menu/<id>.jpg (si no existe, el logo).
// Los platos que se llaman igual que un producto de la tienda llevan el sufijo "-carta" en el id.

import { BTW_RATE } from "@/config/fiscal";
import type { Plato, SeccionMenu, SeccionMenuId } from "./tipos";

// TODO: información de alérgenos obligatoria (UE), verificada por cocina, antes de publicarla.

// TODO: confirmar con contador si bebidas y platos preparados llevan 9% o 21%.
export const BTW_ALIMENTOS = BTW_RATE;

/** Secciones de la carta, en el orden en que se muestran */
export const SECCIONES_MENU: SeccionMenu[] = [
  { id: "platos-principales", nombre: "Platos principales" },
  { id: "desayunos-entradas", nombre: "Desayunos, entradas y antojitos" },
  { id: "parrilla-postres", nombre: "Parrilla, degustación, panadería y postres" },
  { id: "bebidas-carta", nombre: "Bebidas de la carta" },
  { id: "extras", nombre: "Extras" },
];

const plato = (seccion: SeccionMenuId, id: string, nombre: string, precio: number, descripcion?: string): Plato => ({
  id,
  nombre,
  tipo: "menu",
  precio,
  btw: BTW_ALIMENTOS,
  disponible: true,
  imagen: `/images/menu/${id}.jpg`,
  descripcion,
  seccion,
});

export const PLATOS: Plato[] = [
  // Platos principales
  plato("platos-principales", "bandeja-paisa", "Bandeja paisa", 27, "Fríjoles, arroz, carne molida, chicharrón, chorizo, huevo frito, plátano maduro, aguacate y arepa."),
  plato("platos-principales", "cazuela-de-frijoles", "Cazuela de fríjoles", 23, "Fríjoles cremosos con chicharrón, maduro, maíz, aguacate y arroz."),
  plato("platos-principales", "sancocho-campesino", "Sancocho campesino", 20, "Pollo o gallina, yuca, plátano verde, papa y mazorca; arroz y aguacate."),
  // Pendiente: confirmar acompañamientos y receta
  plato("platos-principales", "sancocho-de-res-pecho", "Sancocho de res", 23, "Sopa tradicional con res, yuca, papa, plátano y mazorca."),
  plato("platos-principales", "mondongo", "Mondongo antioqueño", 22, "Mondongo, cerdo y verduras, acompañado de arroz, aguacate y banano."),
  plato("platos-principales", "sobrebarriga", "Sobrebarriga", 25, "Carne de res de cocción lenta en salsa criolla, arroz, papa y maduro."),
  plato("platos-principales", "arroz-paisa", "Arroz paisa", 21, "Arroz salteado con carnes, chorizo, chicharrón y maduro, al estilo de la casa."),
  // Pendiente: confirmar la composición exacta del relleno
  plato("platos-principales", "porcion-de-lechona", "Lechona", 17, "Lechona tradicional colombiana con arepa y hogao."),
  plato("platos-principales", "menu-del-dia", "Menú del día", 19, "Sopa, proteína del día, arroz, acompañamiento y bebida. Composición variable."),
  // Pendiente: confirmar relleno
  plato("platos-principales", "tamal-antioqueno-trifasico", "Tamal antioqueño", 17, "Masa de maíz con carnes y verduras, envuelta en hoja de plátano; acompañado de arepa."),

  // Desayunos, entradas y antojitos
  plato("desayunos-entradas", "desayuno-ejecutivo", "Desayuno ejecutivo", 15, "Huevos pericos, arepa, quesito y chocolate o café."),
  plato("desayunos-entradas", "desayuno-tipico", "Desayuno típico", 18, "Calentado, chorizo antioqueño, huevo, arepa y quesito."),
  // Pendiente: confirmar la receta exacta (sin descripción publicable todavía)
  plato("desayunos-entradas", "migado-montanero", "Migado montañero", 13),
  plato("desayunos-entradas", "empanada-de-carne-carta", "Empanada de carne", 3.5, "Masa de maíz con carne y guiso; 1 unidad."),
  plato("desayunos-entradas", "empanada-de-pollo-carta", "Empanada de pollo", 3.5, "Masa de maíz rellena de pollo; 1 unidad."),
  plato("desayunos-entradas", "empanada-de-queso-carta", "Empanada de queso", 4, "Masa de maíz con queso; 1 unidad."),
  // Pendiente: confirmar opciones de relleno
  plato("desayunos-entradas", "miniempanadas", "Miniempanadas", 8, "5 unidades."),
  plato("desayunos-entradas", "tequenos", "Tequeños", 10, "5 unidades de palitos de queso envueltos en masa."),
  plato("desayunos-entradas", "chorizo-con-arepa", "Chorizo con arepa", 10, "Chorizo antioqueño servido con arepa."),
  plato("desayunos-entradas", "morcilla-con-arepa", "Morcilla con arepa", 10, "Morcilla colombiana acompañada de arepa."),
  plato("desayunos-entradas", "chicharron-con-arepa", "Chicharrón con arepa", 13, "Chicharrón carnudo y crujiente servido con arepa."),
  plato("desayunos-entradas", "arepa-de-chocolo", "Arepa de chócolo", 8, "Arepa de maíz tierno con queso."),
  plato("desayunos-entradas", "patacon-con-queso-y-hogao", "Patacón con queso y hogao", 8, "Plátano verde frito, queso y hogao."),
  plato("desayunos-entradas", "patacon-con-carne-desmechada", "Patacón con carne desmechada", 15, "Plátano verde frito con carne desmechada."),
  plato("desayunos-entradas", "patacon-con-chicharron", "Patacón con chicharrón", 14, "Plátano verde frito con chicharrón."),

  // Parrilla, degustación, panadería y postres
  plato("parrilla-postres", "chuzo-de-pollo", "Chuzo de pollo", 17, "Brocheta de pollo a la parrilla."),
  plato("parrilla-postres", "chuzo-de-cerdo", "Chuzo de cerdo", 16, "Brocheta de cerdo a la parrilla."),
  plato("parrilla-postres", "chuzo-de-res", "Chuzo de res", 18, "Brocheta de res a la parrilla."),
  // Pendiente: confirmar acompañamientos
  plato("parrilla-postres", "carne-asada-montanera", "Carne asada montañera", 20, "Carne a la parrilla al estilo antioqueño."),
  plato("parrilla-postres", "picada-x1-persona", "Picada individual", 25, "Selección de carnes, chicharrón, chorizo, morcilla, papa, arepa y patacón."),
  plato("parrilla-postres", "picada-para-2", "Picada para 2", 45, "Picada Paisabor para compartir entre dos personas."),
  plato("parrilla-postres", "picada-para-4", "Picada para 4", 85, "Picada Paisabor para compartir entre cuatro personas."),
  plato("parrilla-postres", "experiencia-paisabor-para-dos", "Experiencia Paisabor para dos", 29.5, "Miniempanadas, chicharrón, chorizo, patacones, arepitas, hogao y ají."),
  plato("parrilla-postres", "almojabana-carta", "Almojábana", 4, "Panecillo colombiano de queso y harina de maíz; 1 unidad."),
  plato("parrilla-postres", "pandebono", "Pandebono", 4, "Panecillo de queso y almidón de yuca; 1 unidad."),
  plato("parrilla-postres", "bunuelo-carta", "Buñuelo", 4, "Bocado tradicional frito de queso y almidón; 1 unidad."),
  // Pendiente: confirmar si incluye leche
  plato("parrilla-postres", "mazamorra-con-panela", "Mazamorra con panela", 6, "Maíz cocido con panela."),
  plato("parrilla-postres", "arroz-con-leche", "Arroz con leche", 5.5, "Postre cremoso de arroz, leche y azúcar."),
  plato("parrilla-postres", "brevas-con-arequipe", "Brevas con arequipe", 6, "Brevas en dulce acompañadas de arequipe."),
  plato("parrilla-postres", "quesito-con-bocadillo", "Quesito con bocadillo", 5, "Queso fresco con dulce de guayaba."),

  // Bebidas de la carta. Volúmenes aprobados por Diana (20/12/2026); el chocolate (200–250 ml) se elige en el panel.
  { ...plato("bebidas-carta", "aguapanela-con-limon", "Aguapanela con limón", 3.5, "Panela, agua y limón."), volumen: "400 ml" },
  // Pendiente: confirmar opciones
  { ...plato("bebidas-carta", "jugos-tropicales", "Jugos tropicales", 5.5, "Fruta o pulpa, agua o leche."), volumen: "400 ml" },
  { ...plato("bebidas-carta", "limonada-natural", "Limonada natural", 4.5, "Limón, agua y azúcar según receta."), volumen: "400 ml" },
  // Pendiente: confirmar receta
  { ...plato("bebidas-carta", "limonada-de-coco", "Limonada de coco", 6.5, "Limón y coco."), volumen: "400 ml" },
  { ...plato("bebidas-carta", "postobon-colombiana-carta", "Postobón / Colombiana", 3.5, "Refresco envasado."), volumen: "350 ml" },
  plato("bebidas-carta", "chocolate-colombiano", "Chocolate colombiano", 4, "Bebida caliente de chocolate."),
  plato("bebidas-carta", "cafe-colombiano", "Café colombiano", 3, "Café; formato según preparación."),
  { ...plato("bebidas-carta", "claro-de-mazamorra", "Claro de mazamorra", 4, "Bebida de cocción del maíz."), volumen: "400 ml" },

  // Extras
  plato("extras", "extra-de-aji", "Extra de ají", 1, "Salsa de ají colombiano."),
  plato("extras", "porcion-de-arroz", "Porción de arroz", 4, "Arroz blanco."),
  plato("extras", "porcion-de-sopa", "Porción de sopa", 10, "Sopa del día; composición variable."),
];

/** Platos de una sección, en el orden de la lista */
export const platosDeSeccion = (platos: Plato[], seccion: SeccionMenuId) => platos.filter((p) => p.seccion === seccion);
