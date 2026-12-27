# CIBERPOLY — Monopoly de Ciberseguridad

Juego de mesa digital completo inspirado en el Monopoly clásico, ambientado en el mundo de la ciberseguridad y la infraestructura crítica. Funciona **100 % en el cliente** (sin backend, sin base de datos y sin claves API externas) y está preparado para desplegarse directamente en **GitHub Pages** mediante rutas relativas (`base: './'`).

---

## Características principales

- **Tablero clásico de 40 casillas (CSS Grid 11×11):** 4 esquinas ampliadas, 9 casillas por lado, franjas de color orientadas hacia el interior, arte temático de fondo e iconos dedicados en cada casilla.
- **De 2 a 6 jugadores (Humano o CPU):** nombres personalizables, 6 fichas únicas (*Candado*, *Terminal*, *Escudo*, *Bug*, *Satélite* y *Calavera*), turnos automáticos para la IA y opción de bote en **Zero-Day Pool**.
- **Reglas oficiales completas:**
  - Moneda del juego: **CiberCréditos (`₿`)**, saldo inicial de **1.500 ₿** por jugador.
  - Dados dobles con turno extra; **3 dobles seguidos** envían a **Cuarentena / Sandbox**.
  - Compra directa o **subasta pública** entre todos los jugadores activos (con pujas automáticas de la IA).
  - Alquileres reales: base, **doble con monopolio**, progresión de **1 a 4 Nodos** (casas) y **1 Búnker** (hotel), **Backbones** (25 / 50 / 100 / 200 ₿) y **Servicios** (4× o 10× el valor de los dados).
  - Regla de **construcción y venta uniforme** de mejoras.
  - **Hipotecas** al 50 % del precio y deshipoteca con un **10 % de interés**.
  - **Negociación (Trade):** intercambio de propiedades, dinero y cartas *Exploit 0-Day* con evaluación de justicia por parte de la IA.
  - **Cuarentena (Cárcel):** salir pagando 50 ₿, usando una carta *Exploit 0-Day* o sacando dobles (máximo 3 intentos).
  - **Bancarrota y victoria:** liquidación automática o manual; gana el último operador solvente.
- **32 cartas temáticas únicas:** 16 de **INCIDENTE** (*Suerte*) y 16 de **AUDITORÍA** (*Caja de Comunidad*).
- **Audio sintetizado y persistencia:** efectos de sonido con **Web Audio API** (con opción de silenciar) y autoguardado automático en `localStorage` para continuar la partida tras recargar la página.

---

## Modo educativo integrado

1. **Modo Quiz con descuentos en partida:** activable desde la configuración inicial en 3 niveles de dificultad (**Básico**, **Intermedio** y **Avanzado**, 30 preguntas en total). Responder correctamente otorga:
   - **−20 %** al comprar una propiedad libre.
   - **−25 %** al pagar alquileres, impuestos o penalizaciones de cartas.
2. **Guía didáctica en cada Escritura:** al pulsar cualquier casilla del tablero se abre su ficha oficial con las pestañas **Alquileres / Resumen** y **Guía didáctica** (*Qué es en la vida real*, *Riesgo principal* y *Buena práctica defensiva*).
3. **Glosario buscable:** accesible desde el botón **Glosario** del panel lateral, con 24 términos de ciberseguridad filtrables por búsqueda de texto y categoría (**Todos**, **Redes**, **Ataques**, **Defensa** y **Normativa**).
4. **Lección práctica en las cartas:** cada carta de *Incidente* y *Auditoría* incluye una explicación breve aplicada al entorno real.
5. **Resumen de aprendizaje al finalizar:** la pantalla de victoria muestra el porcentaje de precisión, aciertos, fallos, temas dominados y temas recomendados para repasar.

---

## Cómo jugar

1. **Configura la partida** en la ventana inicial:
   - Elige entre **2 y 6 jugadores**, asigna nombres, selecciona **Humano** o **CPU** y elige una ficha para cada uno.
   - Marca o desmarca **Activar bote en Zero-Day Pool** (Parking Gratuito).
   - Marca o desmarca **Activar Modo Quiz educativo** y selecciona la dificultad (**Básico**, **Intermedio** o **Avanzado**).
   - Si existe una partida guardada en el navegador, pulsa **Continuar partida** para retomarla.
2. **En tu turno:**
   - Pulsa **Tirar dados** para avanzar (o **Pagar 50 ₿** / **Usar 0-Day** si estás en Cuarentena).
   - Si caes en una casilla libre, puedes **Comprar**, **Subastar** o intentar un **Reto educativo (−20 %)**.
   - Si caes en una propiedad ajena, un impuesto o una carta con penalización, podrás pagar directamente o responder un **Reto educativo (−25 %)**.
   - Usa **Gestionar** para construir o vender Nodos y Búnkers, hipotecar y deshipotecar.
   - Usa **Negociar** para proponer acuerdos a otros jugadores.
   - Pulsa **Terminar turno** cuando hayas finalizado tus acciones.
3. **Inspecciona casillas y aprende:** haz clic en cualquier casilla del tablero para abrir su Escritura y consulta el **Glosario** en cualquier momento desde la esquina superior del panel lateral.

### Atajos de teclado

| Tecla | Acción |
| --- | --- |
| `M` | Activar o silenciar los efectos de sonido |
| `Esc` | Cerrar la Escritura, Gestionar, Negociar o el Glosario |
| `Enter` / `Espacio` | Iniciar partida desde la pantalla de configuración (cuando el foco no esté en un campo o botón) |

---

## Mapa del tablero (40 casillas)

| # | Casilla | Tipo / Grupo | Precio |
| --- | --- | --- | --- |
| 0 | **SALIDA (ROOT)** | Esquina (+200 ₿ al pasar o caer) | — |
| 1 | Router Doméstico | Marrón | 60 ₿ |
| 2 | AUDITORÍA | Carta (Comunidad) | — |
| 3 | Wi-Fi Pública | Marrón | 60 ₿ |
| 4 | MULTA RGPD | Impuesto | −200 ₿ |
| 5 | Fibra Transatlántica | Backbone | 200 ₿ |
| 6 | Servidor FTP | Azul Claro | 100 ₿ |
| 7 | INCIDENTE | Carta (Suerte) | — |
| 8 | Servidor DNS | Azul Claro | 100 ₿ |
| 9 | Proxy Inverso | Azul Claro | 120 ₿ |
| 10 | **CUARENTENA / SANDBOX** | Esquina (Cárcel / Solo visita) | — |
| 11 | Firewall Perimetral | Rosa | 140 ₿ |
| 12 | Granja Cloud | Servicio | 150 ₿ |
| 13 | Sistema IDS / IPS | Rosa | 140 ₿ |
| 14 | VPN Corporativa | Rosa | 160 ₿ |
| 15 | Nodo Tor | Backbone | 200 ₿ |
| 16 | Active Directory | Naranja | 180 ₿ |
| 17 | AUDITORÍA | Carta (Comunidad) | — |
| 18 | Servidor de Correo | Naranja | 180 ₿ |
| 19 | Base de Datos SQL | Naranja | 200 ₿ |
| 20 | **ZERO-DAY POOL** | Esquina (Parking Gratuito) | — |
| 21 | Clúster Kubernetes | Rojo | 220 ₿ |
| 22 | INCIDENTE | Carta (Suerte) | — |
| 23 | API Gateway | Rojo | 220 ₿ |
| 24 | Data Lake | Rojo | 240 ₿ |
| 25 | Backbone Tier-1 | Backbone | 200 ₿ |
| 26 | SOC Nivel 3 | Amarillo | 260 ₿ |
| 27 | SIEM Empresarial | Amarillo | 260 ₿ |
| 28 | Central Tier-IV | Servicio | 150 ₿ |
| 29 | Zero Trust Hub | Amarillo | 280 ₿ |
| 30 | **¡BANEADO! VE A CUARENTENA** | Esquina (Ir a la cárcel) | — |
| 31 | Satélite Comms | Verde | 300 ₿ |
| 32 | Red Eléctrica SCADA | Verde | 300 ₿ |
| 33 | AUDITORÍA | Carta (Comunidad) | — |
| 34 | Infraestructura 5G | Verde | 320 ₿ |
| 35 | Enlace Starlink | Backbone | 200 ₿ |
| 36 | INCIDENTE | Carta (Suerte) | — |
| 37 | Core Bancario Mundial | Azul Oscuro | 350 ₿ |
| 38 | RESCATE RANSOMWARE | Impuesto de lujo | −100 ₿ |
| 39 | Búnker Cuántico Root | Azul Oscuro | 400 ₿ |

---

## Instalación y desarrollo local

### Requisitos

- **Node.js** 18 o superior
- **npm** (incluido con Node.js)

### Pasos

```bash
# 1. Clonar el repositorio
git clone <URL_DEL_REPOSITORIO>
cd <CARPETA_DEL_PROYECTO>

# 2. Instalar dependencias
npm install

# 3. Iniciar servidor de desarrollo (puerto 3000)
npm run dev
```

Abre `http://localhost:3000` en tu navegador.

### Comandos disponibles

| Comando | Descripción |
| --- | --- |
| `npm run dev` | Inicia el servidor de desarrollo con Vite en el puerto `3000` |
| `npm run build` | Genera la compilación de producción en la carpeta `dist/` |
| `npm run preview` | Sirve localmente la compilación generada en `dist/` |
| `npm run lint` | Verifica los tipos de TypeScript (`tsc --noEmit`) |
| `npm run clean` | Elimina los artefactos de compilación (`dist/`) |
| `npx tsx --test src/game/rules.test.ts` | Ejecuta los tests unitarios de reglas y contenido educativo |

---

## Despliegue en GitHub Pages

El proyecto ya tiene configurado `base: './'` en `vite.config.ts` e importa las imágenes de fondo de forma estática mediante ES modules para que todas las rutas funcionen correctamente bajo cualquier subruta de GitHub Pages (`https://<usuario>.github.io/<repositorio>/`).

### Opción 1: GitHub Actions (recomendada)

1. En tu repositorio de GitHub ve a **Settings → Pages → Build and deployment**.
2. En **Source**, selecciona **GitHub Actions**.
3. Crea el archivo `.github/workflows/deploy.yml` con este contenido:

```yaml
name: Desplegar en GitHub Pages

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm
      - run: npm ci
      - run: npm run build
      - uses: actions/upload-pages-artifact@v3
        with:
          path: dist

  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4
```

4. Haz `push` a la rama `main`; el sitio se publicará automáticamente.

### Opción 2: Publicación manual desde `dist/`

```bash
npm run build
```

Sube el contenido de la carpeta `dist/` a la rama `gh-pages` (o al hosting estático de tu preferencia: Netlify, Vercel, Cloudflare Pages, etc.).

---

## Estructura del proyecto

```text
├── index.html                  # Punto de entrada HTML y metadatos
├── vite.config.ts              # Configuración de Vite (base: './' para GitHub Pages)
├── package.json                # Dependencias y scripts
└── src/
    ├── main.tsx                # Montaje de React
    ├── index.css               # Tailwind CSS v4, cuadrícula 11×11 y animaciones
    ├── App.tsx                 # Estado global, flujo de turnos e IA
    ├── assets/images/          # Imágenes de fondo temáticas para las casillas
    ├── game/
    │   ├── types.ts            # Tipos TypeScript del juego y del modo educativo
    │   ├── boardData.ts        # 40 casillas, grupos, fichas y 32 cartas
    │   ├── educationData.ts    # Guías didácticas, lecciones, glosario y 30 preguntas
    │   ├── rules.ts            # Reglas puras (alquileres, mejoras, hipotecas, trades, quiz)
    │   ├── rules.test.ts       # Pruebas unitarias con node:test
    │   ├── audio.ts            # Motor de sonido sintetizado (Web Audio API)
    │   ├── storage.ts          # Guardado y carga en localStorage
    │   └── tileArt.ts          # Asignación de fondos e iconos por casilla
    └── components/
        ├── Board.tsx           # Tablero 11×11, centro, mazos y registro de eventos
        ├── Dice.tsx            # Dados animados
        ├── Icons.tsx           # Logotipo y fichas SVG de jugadores
        ├── HudPanel.tsx        # Panel lateral de control y listado de jugadores
        ├── SetupModal.tsx      # Configuración inicial (jugadores, bote y modo educativo)
        ├── TitleDeedModal.tsx  # Escritura oficial con pestaña de Guía didáctica
        ├── ActionModals.tsx    # Compra, subasta, carta, deuda y victoria
        ├── ManageModal.tsx     # Construcción/venta de mejoras e hipotecas
        ├── TradeModal.tsx      # Negociación entre jugadores
        ├── QuizModal.tsx       # Retos interactivos con explicación inmediata
        └── GlossaryModal.tsx   # Glosario buscable y filtrable por categorías
```

---

## Privacidad y almacenamiento

- No se envía ningún dato a servidores externos ni se requieren cuentas o claves API.
- La partida en curso se guarda únicamente en el `localStorage` del navegador bajo la clave `ciberpoly_save_v1`, y se borra al iniciar una nueva partida o al finalizar la actual.

---

## Licencia

Distribuido bajo licencia Apache-2.0 (según las cabeceras SPDX del proyecto).
