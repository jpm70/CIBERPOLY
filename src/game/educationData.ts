import { EducationDifficulty } from './types';

export interface TileEducation {
  whatItIs: string;
  mainRisk: string;
  defense: string;
}

export interface GlossaryTerm {
  term: string;
  category: 'Redes' | 'Ataques' | 'Defensa' | 'Normativa';
  definition: string;
}

export const TILE_EDUCATION: Record<number, TileEducation> = {
  0: {
    whatItIs: 'La cuenta o nodo raíz (root) con privilegios máximos en un sistema.',
    mainRisk: 'Si un atacante obtiene acceso root, controla por completo el equipo o servidor.',
    defense: 'Aplica el principio de mínimo privilegio y usa sudo solo cuando sea imprescindible.',
  },
  1: {
    whatItIs: 'Dispositivo que conecta la red local de casa con Internet mediante tu proveedor.',
    mainRisk: 'Contraseñas por defecto y firmware obsoleto facilitan el secuestro del router.',
    defense: 'Cambia la clave de administración, desactiva WPS y actualiza el firmware periódicamente.',
  },
  2: {
    whatItIs: 'Revisión sistemática de controles, permisos, registros y configuraciones.',
    mainRisk: 'No auditar permite que errores y brechas pasen desapercibidos durante meses.',
    defense: 'Programa auditorías periódicas y conserva registros (logs) íntegros y centralizados.',
  },
  3: {
    whatItIs: 'Red inalámbrica abierta disponible en cafeterías, aeropuertos u hoteles.',
    mainRisk: 'Ataques de intermediario (MitM) o puntos de acceso falsos para espiar tráfico.',
    defense: 'Usa una VPN confiable, prioriza HTTPS y evita operaciones sensibles en redes abiertas.',
  },
  4: {
    whatItIs: 'Sanción regulatoria por vulnerar el Reglamento General de Protección de Datos europeo.',
    mainRisk: 'Brechas de datos personales sin notificar o falta de base legal pueden costar millones.',
    defense: 'Minimiza datos recogidos, cifra información sensible y notifica las brechas en 72 horas.',
  },
  5: {
    whatItIs: 'Cable submarino de fibra óptica que transporta la mayoría del tráfico intercontinental.',
    mainRisk: 'Cortes físicos accidentales, sabotaje o interceptación pasiva de tráfico no cifrado.',
    defense: 'Cifra extremo a extremo (TLS/IPsec) y diseña rutas redundantes entre continentes.',
  },
  6: {
    whatItIs: 'Protocolo clásico para transferir archivos entre cliente y servidor.',
    mainRisk: 'FTP envía usuarios, contraseñas y archivos en texto plano sin cifrado.',
    defense: 'Sustituye FTP por SFTP (sobre SSH) o FTPS y desactiva el acceso anónimo.',
  },
  7: {
    whatItIs: 'Evento inesperado que compromete la confidencialidad, integridad o disponibilidad.',
    mainRisk: 'Improvisar durante un ataque agrava el impacto y alarga el tiempo de recuperación.',
    defense: 'Ten un plan de respuesta a incidentes probado con roles y copias offline.',
  },
  8: {
    whatItIs: 'Sistema de nombres de dominio que traduce nombres legibles en direcciones IP.',
    mainRisk: 'Envenenamiento de caché DNS o secuestro para redirigir a webs fraudulentas.',
    defense: 'Habilita DNSSEC, DNS sobre HTTPS (DoH) y monitoriza consultas anómalas.',
  },
  9: {
    whatItIs: 'Servidor intermedio que recibe peticiones externas antes de reenviarlas al backend.',
    mainRisk: 'Mala configuración puede exponer servicios internos o permitir inyecciones HTTP.',
    defense: 'Termina TLS en el proxy, limita tasas (rate limit) y oculta la IP real del origen.',
  },
  10: {
    whatItIs: 'Entorno aislado (sandbox) donde se analizan archivos sospechosos o cuentas bloqueadas.',
    mainRisk: 'Ejecutar código desconocido en producción facilita la propagación lateral.',
    defense: 'Detona adjuntos y binarios dudosos siempre en entornos aislados sin acceso a la red.',
  },
  11: {
    whatItIs: 'Barrera de red que filtra el tráfico entrante y saliente según reglas de seguridad.',
    mainRisk: 'Reglas demasiado permisivas (puertos abiertos innecesarios) abren la puerta a ataques.',
    defense: 'Aplica política de denegación por defecto y revisa las reglas trimestralmente.',
  },
  12: {
    whatItIs: 'Infraestructura compartida en centros de datos para escalar cómputo bajo demanda.',
    mainRisk: 'Buckets públicos mal configurados y claves IAM con exceso de permisos.',
    defense: 'Activa MFA, cifra los datos en reposo y audita permisos con herramientas CSPM.',
  },
  13: {
    whatItIs: 'Sistemas que detectan (IDS) o bloquean automáticamente (IPS) tráfico malicioso.',
    mainRisk: 'Muchos falsos positivos hacen que el equipo ignore alertas críticas reales.',
    defense: 'Mantén firmas actualizadas y combina detección con análisis de comportamiento.',
  },
  14: {
    whatItIs: 'Túnel cifrado que permite acceder de forma segura a la red interna desde el exterior.',
    mainRisk: 'Vulnerabilidades en la puerta VPN sin parchear permiten entrada directa a la intranet.',
    defense: 'Exige autenticación multifactor, parchea de inmediato y segmenta el acceso por rol.',
  },
  15: {
    whatItIs: 'Red de enrutamiento cebolla que anonimiza el tráfico mediante múltiples saltos cifrados.',
    mainRisk: 'Nodos de salida pueden inspeccionar tráfico sin cifrar y algunos actores abusan del anonimato.',
    defense: 'Usa siempre HTTPS sobre Tor y monitoriza conexiones corporativas no autorizadas.',
  },
  16: {
    whatItIs: 'Servicio de directorio de Microsoft para gestionar identidades, equipos y políticas.',
    mainRisk: 'Escalada de privilegios hacia Domain Admin compromete toda la organización.',
    defense: 'Separa cuentas privilegiadas, protege contra Kerberoasting y audita cambios en GPO.',
  },
  17: {
    whatItIs: 'Evaluación formal para verificar que los controles de seguridad funcionan de verdad.',
    mainRisk: 'Confiar solo en documentación en papel sin pruebas técnicas reales.',
    defense: 'Combina revisiones de cumplimiento con ejercicios de pentesting periódicos.',
  },
  18: {
    whatItIs: 'Infraestructura que envía y recibe correo electrónico corporativo.',
    mainRisk: 'Principal vector de phishing, suplantación (spoofing) y distribución de malware.',
    defense: 'Configura SPF, DKIM y DMARC, filtra adjuntos y forma al equipo contra el phishing.',
  },
  19: {
    whatItIs: 'Almacén estructurado donde se guardan datos de clientes, transacciones y usuarios.',
    mainRisk: 'Inyección SQL (SQLi) y copias de seguridad accesibles o sin cifrar.',
    defense: 'Usa consultas parametrizadas, cifra columnas sensibles y restringe el acceso por red.',
  },
  20: {
    whatItIs: 'Fondo colectivo de incidentes imprevistos y vulnerabilidades recién descubiertas.',
    mainRisk: 'Un fallo 0-Day no tiene parche oficial aún, elevando el riesgo de explotación rápida.',
    defense: 'Compensa con defensa en profundidad, parches virtuales y monitorización continua.',
  },
  21: {
    whatItIs: 'Orquestador de contenedores que automatiza despliegue, escalado y recuperación.',
    mainRisk: 'Paneles expuestos, contenedores como root o secretos sin cifrar en manifiestos.',
    defense: 'Aplica RBAC estricto, políticas de red entre pods y escanea imágenes antes de desplegar.',
  },
  22: {
    whatItIs: 'Alteración de seguridad que requiere triaje, contención, erradicación y recuperación.',
    mainRisk: 'Pérdida de evidencia forense si se reinician equipos comprometidos sin plan.',
    defense: 'Documenta cada paso, aísla el activo afectado y comunica según el protocolo interno.',
  },
  23: {
    whatItIs: 'Puerta de entrada única que gestiona autenticación, cuotas y enrutamiento de APIs.',
    mainRisk: 'APIs sin autorización adecuada (BOLA/IDOR) o sin límite de peticiones.',
    defense: 'Valida tokens JWT en cada llamada, aplica esquemas estrictos y oculta endpoints internos.',
  },
  24: {
    whatItIs: 'Repositorio masivo que almacena datos estructurados y sin estructurar a gran escala.',
    mainRisk: 'Concentrar información crítica convierte el Data Lake en un objetivo de alto valor.',
    defense: 'Clasifica los datos, cifra en reposo y controla quién accede a cada conjunto.',
  },
  25: {
    whatItIs: 'Proveedor troncal de Internet que intercambia rutas globales vía BGP sin pagar tránsito.',
    mainRisk: 'Secuestros de rutas BGP (route hijacking) pueden desviar tráfico de países enteros.',
    defense: 'Implementa validación RPKI y acuerdos estrictos de filtrado de prefijos.',
  },
  26: {
    whatItIs: 'Centro de Operaciones de Seguridad especializado en amenazas avanzadas e investigación forense.',
    mainRisk: 'Fatiga de alertas y falta de contexto retrasan la detección de intrusiones silenciosas.',
    defense: 'Automatiza triaje repetitivo y coordina inteligencia de amenazas con caza proactiva.',
  },
  27: {
    whatItIs: 'Plataforma que recopila, correlaciona y alerta sobre logs de toda la infraestructura.',
    mainRisk: 'No enviar logs clave (como identidad o cloud) deja puntos ciegos graves.',
    defense: 'Centraliza fuentes críticas, define alertas accionables y conserva histórico suficiente.',
  },
  28: {
    whatItIs: 'Centro de datos de máxima disponibilidad con redundancia eléctrica y refrigeración 2N+1.',
    mainRisk: 'Cortes de energía o fallos físicos pueden detener operaciones críticas.',
    defense: 'Evalúa continuidad de negocio, generadores probados y replicación geográfica.',
  },
  29: {
    whatItIs: 'Arquitectura que nunca confía por defecto: verifica siempre usuario, dispositivo y contexto.',
    mainRisk: 'Confiar en la red interna permite que un atacante se mueva libremente tras entrar.',
    defense: 'Microsegmenta servicios, aplica verificación continua y exige acceso por aplicación.',
  },
  30: {
    whatItIs: 'Bloqueo inmediato de cuenta o IP tras detectar comportamiento malicioso grave.',
    mainRisk: 'Un bloqueo excesivo sin revisión también puede dejar fuera a usuarios legítimos.',
    defense: 'Combina detección automática con revisión rápida y políticas claras de desbloqueo.',
  },
  31: {
    whatItIs: 'Enlace espacial de comunicaciones vital para zonas remotas, aviación y defensa.',
    mainRisk: 'Interferencias (jamming), suplantación de señal y falta de cifrado en enlaces antiguos.',
    defense: 'Cifra el canal de datos y protege estaciones terrestres frente a acceso físico.',
  },
  32: {
    whatItIs: 'Sistemas industriales de control que operan redes eléctricas, agua y plantas críticas.',
    mainRisk: 'Conectar tecnología operativa (OT) antigua directamente a Internet.',
    defense: 'Aísla redes OT/IT con zonas desmilitarizadas industriales y monitorización pasiva.',
  },
  33: {
    whatItIs: 'Comprobación periódica que garantiza que la seguridad evoluciona frente a nuevas amenazas.',
    mainRisk: 'Configuraciones que nacen seguras se degradan con cambios rápidos del negocio.',
    defense: 'Automatiza comprobaciones de configuración en cada despliegue (DevSecOps).',
  },
  34: {
    whatItIs: 'Red móvil de quinta generación con baja latencia y millones de dispositivos conectados.',
    mainRisk: 'Superficie de ataque ampliada por dispositivos IoT y segmentación virtual compleja.',
    defense: 'Asegura cada slice de red, exige autenticación robusta en IoT y cifra señalización.',
  },
  35: {
    whatItIs: 'Constelación satelital de órbita baja para conectividad global de alta velocidad.',
    mainRisk: 'Dependencia de un único proveedor o terminales expuestas físicamente en campo.',
    defense: 'Gestiona enlaces redundantes y protege terminales con VPN y controles físicos.',
  },
  36: {
    whatItIs: 'Suceso de ciberseguridad con potencial de daño reputacional, legal o económico.',
    mainRisk: 'Falta de simulacros hace que el equipo pierda minutos críticos al coordinarse.',
    defense: 'Realiza ejercicios tabletop periódicos con dirección, legal y equipo técnico.',
  },
  37: {
    whatItIs: 'Plataforma financiera central que procesa liquidaciones, cuentas y transferencias.',
    mainRisk: 'Fraude interno, compromiso de credenciales o caída del sistema de pagos.',
    defense: 'Doble autorización en cambios críticos, cifrado fuerte y alta resiliencia operativa.',
  },
  38: {
    whatItIs: 'Software malicioso que cifra archivos y exige un rescate económico para liberarlos.',
    mainRisk: 'Pagar el rescate no garantiza recuperar los datos y financia nuevos ataques.',
    defense: 'Mantén copias 3-2-1 inmutables/offline, parchea sistemas y bloquea macros peligrosas.',
  },
  39: {
    whatItIs: 'Centro de máxima seguridad preparado para la era de la criptografía post-cuántica.',
    mainRisk: 'La estrategia “recopilar hoy, descifrar mañana” amenaza datos con larga vida útil.',
    defense: 'Inventaría tu criptografía actual y planifica migración a algoritmos post-cuánticos.',
  },
};

export const CARD_LESSONS: Record<string, string> = {
  'inc-01': 'Los programas de Bug Bounty incentivan a investigadores éticos a reportar fallos antes de que se exploten.',
  'inc-02': 'Nunca subas claves o tokens a Git: usa gestores de secretos y escaneo automático en repositorios.',
  'inc-03': 'Un 0-Day no tiene parche oficial todavía; la detección por comportamiento ayuda a frenarlo.',
  'inc-04': 'Controlar privilegios y aplicar mínimo acceso evita escalaciones hacia cuentas root.',
  'inc-05': 'Clasificar y cifrar datos en reposo reduce drásticamente el impacto de una exfiltración.',
  'inc-06': 'Un firewall bien configurado bloquea tráfico lateral y exposiciones innecesarias.',
  'inc-07': 'Validar prefijos BGP con RPKI evita desvíos maliciosos de tráfico en Internet.',
  'inc-08': 'La redundancia entre zonas y proveedores minimiza el impacto de una caída de servicio.',
  'inc-09': 'Realizar despliegues graduales y pruebas previas permite revertir fallos en segundos.',
  'inc-10': 'Un rootkit oculta su presencia; los arranques verificados e integridad del sistema ayudan a detectarlo.',
  'inc-11': 'Las consultas parametrizadas previenen la mayoría de los ataques de inyección SQL.',
  'inc-12': 'Verifica siempre remitente, dominio real y urgencia antes de abrir enlaces o dar credenciales.',
  'inc-13': 'Los servicios anti-DDoS y la limitación de tasa mantienen operativas las aplicaciones bajo carga.',
  'inc-14': 'Los ejercicios de Red Team simulan ataques reales para descubrir debilidades antes que un atacante.',
  'inc-15': 'La criptografía post-cuántica protege secretos de larga duración frente a ordenadores futuros.',
  'inc-16': 'El cifrado de extremo a extremo mantiene la privacidad incluso si la fibra física es interceptada.',
  'aud-01': 'ISO 27001 estructura un sistema continuo de gestión de riesgos, no solo un certificado puntual.',
  'aud-02': 'Mantener un inventario actualizado de software permite saber rápido si te afecta un nuevo 0-Day.',
  'aud-03': 'Automatizar la renovación TLS evita caídas inesperadas por certificados caducados.',
  'aud-04': 'Sin logs centralizados ni inmutables es casi imposible reconstruir cómo ocurrió una intrusión.',
  'aud-05': 'Invertir en prevención suele ser mucho más barato que recuperarse de un ataque grave.',
  'aud-06': 'Priorizar parches por explotabilidad real y exposición evita saturar al equipo técnico.',
  'aud-07': 'Eliminar recursos cloud abandonados ahorra costes y reduce la superficie de ataque.',
  'aud-08': 'Cifra siempre los backups y logs que puedan contener datos personales o tokens.',
  'aud-09': 'Un ciberseguro complementa, pero nunca sustituye, a los controles técnicos y copias offline.',
  'aud-10': 'Las pruebas de penetración periódicas revelan fallos encadenados que los escáneres no ven.',
  'aud-11': 'Monitorizar métricas y consumos anómalos también ayuda a detectar abuso de APIs o criptominería.',
  'aud-12': 'Compartir aprendizajes con la comunidad fortalece la defensa colectiva del sector.',
  'aud-13': 'Borra y certifica la destrucción de los discos antes de retirar o vender hardware antiguo.',
  'aud-14': 'Zero Trust asume que la brecha puede ocurrir y exige verificar cada acceso por contexto.',
  'aud-15': 'Sincronizar relojes (NTP) en toda la red es crucial para correlacionar eventos forenses.',
  'aud-16': 'Clasificar y priorizar reportes de vulnerabilidad con claridad mejora la relación con investigadores.',
};

export const GLOSSARY_TERMS: GlossaryTerm[] = [
  { term: 'CVE', category: 'Ataques', definition: 'Identificador público único asignado a una vulnerabilidad de seguridad conocida.' },
  { term: 'Zero-Day (0-Day)', category: 'Ataques', definition: 'Vulnerabilidad desconocida para el fabricante que aún no tiene parche disponible.' },
  { term: 'Ransomware', category: 'Ataques', definition: 'Malware que cifra archivos o bloquea sistemas exigiendo un rescate para liberarlos.' },
  { term: 'Phishing', category: 'Ataques', definition: 'Engaño mediante correo, SMS o web falsa para robar credenciales o dinero.' },
  { term: 'DDoS', category: 'Ataques', definition: 'Ataque distribuido que satura un servicio con tráfico masivo para dejarlo inaccesible.' },
  { term: 'Inyección SQL (SQLi)', category: 'Ataques', definition: 'Fallo que permite ejecutar comandos maliciosos en una base de datos mediante entradas sin validar.' },
  { term: 'Rootkit', category: 'Ataques', definition: 'Conjunto de herramientas diseñado para ocultar presencia maliciosa con altos privilegios.' },
  { term: 'MitM (Intermediario)', category: 'Ataques', definition: 'Ataque en el que un tercero intercepta o altera la comunicación entre dos partes.' },
  { term: 'DNS', category: 'Redes', definition: 'Sistema que traduce nombres de dominio legibles en direcciones IP.' },
  { term: 'Proxy Inverso', category: 'Redes', definition: 'Servidor que actúa como intermediario frontal ante los servidores internos de una aplicación.' },
  { term: 'VPN', category: 'Redes', definition: 'Red privada virtual que crea un túnel cifrado para conectar dispositivos de forma segura.' },
  { term: 'BGP / RPKI', category: 'Redes', definition: 'BGP enruta tráfico entre redes de Internet; RPKI valida criptográficamente el origen de las rutas.' },
  { term: 'Tor', category: 'Redes', definition: 'Red descentralizada que cifra el tráfico en múltiples capas para proteger el anonimato.' },
  { term: 'TLS / HTTPS', category: 'Redes', definition: 'Protocolo criptográfico que protege la confidencialidad e integridad del tráfico web.' },
  { term: 'Firewall', category: 'Defensa', definition: 'Sistema que permite o bloquea tráfico de red según reglas de seguridad definidas.' },
  { term: 'IDS / IPS', category: 'Defensa', definition: 'IDS detecta intrusiones y alerta; IPS además bloquea el tráfico sospechoso automáticamente.' },
  { term: 'Zero Trust', category: 'Defensa', definition: 'Modelo que exige verificar explícitamente cada acceso sin confiar automáticamente en la red interna.' },
  { term: 'SOC', category: 'Defensa', definition: 'Equipo y centro que monitoriza, detecta y responde a incidentes de seguridad 24/7.' },
  { term: 'SIEM', category: 'Defensa', definition: 'Plataforma que centraliza y correlaciona registros de seguridad para detectar amenazas.' },
  { term: 'Sandbox', category: 'Defensa', definition: 'Entorno aislado para ejecutar y analizar archivos sospechosos sin poner en riesgo la red.' },
  { term: 'MFA', category: 'Defensa', definition: 'Autenticación multifactor: combina contraseña con un segundo factor como app o llave física.' },
  { term: 'SCADA / OT', category: 'Redes', definition: 'Sistemas de control industrial que gestionan infraestructuras físicas como energía o agua.' },
  { term: 'RGPD', category: 'Normativa', definition: 'Reglamento europeo de protección de datos personales con estrictos deberes y sanciones.' },
  { term: 'ISO 27001', category: 'Normativa', definition: 'Estándar internacional para implantar y auditar un Sistema de Gestión de Seguridad de la Información.' },
];

export const EDUCATION_DIFFICULTY_META: Record<
  EducationDifficulty,
  { label: string; description: string }
> = {
  basico: { label: 'Básico', description: 'conceptos esenciales y uso diario' },
  intermedio: { label: 'Intermedio', description: 'redes, nube y defensa corporativa' },
  avanzado: { label: 'Avanzado', description: 'arquitectura, Active Directory, normativa y criptografía' },
};
