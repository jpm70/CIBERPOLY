<div align="center">
  <a href="https://www.unfantasmaenelsistema.com/">
    <img src="./public/logo.png" alt="Logo de Un Fantasma en el Sistema" width="96" />
  </a>

# GhostBunker

**[▶ Abrir GhostBunker](https://unfantasmaenelsistema.github.io/GhostBunker/)**
</div>

Juego de mesa de ciberseguridad para el aula. De dos a seis jugadores (personas o CPU) comparten pantalla, compran infraestructura, la refuerzan y sobreviven a incidentes y auditorías. Funciona en el navegador, **sin cuentas, sin servidor y sin instalar nada**.

Proyecto de [Un Fantasma en el Sistema](https://www.unfantasmaenelsistema.com/).

![Partida con cuatro jugadores](./docs/screenshots/tablero.png)

![Reto de ciberseguridad](./docs/screenshots/reto.png)

## Qué se aprende jugando

- **60 retos** en tres niveles (básico, intermedio y avanzado). Acertar rebaja un 20 % la compra o un 25 % el pago. Las opciones se barajan y siempre hay explicación.
- **Guía didáctica en las 40 casillas:** qué es, su riesgo principal y una buena práctica.
- **32 cartas** de incidente y auditoría con una lección práctica.
- **Glosario** con buscador.
- **Resumen final** con aciertos por jugador, temas dominados y temas para repasar.

## Reglas básicas

- Se empieza con 2.000 ₿ (CiberCréditos) y se cobran 240 ₿ al pasar por SALIDA.
- Una propiedad libre se compra o se subasta entre todos.
- Con un grupo de color completo se instalan Nodos y, después, un Búnker. Se construye y se vende de forma uniforme.
- Se puede hipotecar, deshipotecar e intercambiar propiedades. Un trato entre personas necesita que la otra acepte.
- De Cuarentena se sale con dobles, pagando 80 ₿ o con una carta Exploit 0-Day.
- La partida acaba cuando queda un solo jugador solvente o al llegar al **límite de rondas** (10, 20 o 30), y entonces gana el mayor patrimonio. Para una clase conviene poner límite.

Mientras alguien lee una ficha o el glosario, la CPU espera. La partida se guarda sola y se retoma en el mismo punto. La tecla `M` silencia el sonido y `Esc` cierra las ventanas.

## Límites

- Todos juegan en la misma pantalla; no hay partida en red.
- La partida guardada se queda en ese navegador. Si se borran sus datos, se pierde.
- Las respuestas están en el código de la página, así que no sirve para poner nota.
- Las tipografías se cargan de Google Fonts; sin conexión se usan las del sistema.

## Desarrollo

Con [Bun](https://bun.sh/):

```bash
bun install
bun run dev
```

| Comando | Qué hace |
| --- | --- |
| `bun run test` | Pruebas de reglas y de partidas completas |
| `bun run lint` | Comprobación de tipos |
| `bun run build` | Compila en `dist/` |

| Archivo | Contenido |
| --- | --- |
| `src/game/engine.ts` | Motor de la partida, sin interfaz ni temporizadores |
| `src/game/rules.ts` | Alquileres, mejoras, hipotecas y valoración de tratos |
| `src/game/boardData.ts` | Casillas y cartas |
| `src/game/quizData.ts` | Banco de retos |
| `src/game/educationData.ts` | Guías, lecciones y glosario |
| `src/components/` | Interfaz |

Cada cambio en `main` pasa las pruebas y se publica en GitHub Pages.

## Licencia

Código bajo licencia [MIT](./LICENSE). GhostBunker es un proyecto educativo independiente, sin relación con los fabricantes de otros juegos de mesa.
