# INTEGRIX Fletes - Sistema de Cotización

Sistema de cotización de fletes con integración de Google Maps para cálculo automático de distancias.

## 🚀 Características

- ✅ **Autocompletado de direcciones** con Google Places API
- ✅ **Cálculo automático de distancias** usando Google Distance Matrix API
- ✅ **Cotización dinámica** basada en distancia real
- ✅ **Diseño responsive** optimizado para móvil
- ✅ **Envío directo** a WhatsApp para cliente y chofer
- ✅ **Sistema de tarifas** personalizable

## 📋 Requisitos Previos

- Node.js 16+ instalado
- Una API Key de Google Maps Platform

## 🔑 Obtener Google Maps API Key

1. Ve a [Google Cloud Console](https://console.cloud.google.com/)
2. Crea un nuevo proyecto o selecciona uno existente
3. Ve a **APIs & Services > Credentials**
4. Haz clic en **Create Credentials > API Key**
5. **Importante**: Habilita las siguientes APIs:
   - Places API
   - Distance Matrix API
   - Maps JavaScript API
6. (Recomendado) Restringe tu API key:
   - Por dominio (para producción)
   - Por IP (para desarrollo local)

## 🛠️ Instalación

1. **Clona el repositorio**
```bash
git clone <url-del-repositorio>
cd integrixfletes
```

2. **Instala las dependencias**
```bash
npm install
```

3. **Configura las variables de entorno**

Crea un archivo `.env` en la raíz del proyecto:

```bash
cp .env.example .env
```

Edita el archivo `.env` y agrega tu API key:

```env
VITE_GOOGLE_MAPS_API_KEY=TU_API_KEY_AQUI
```

4. **Inicia el servidor de desarrollo**
```bash
npm run dev
```

5. **Abre tu navegador** en `http://localhost:5173`

## 📦 Construcción para Producción

```bash
npm run build
```

Los archivos optimizados se generarán en la carpeta `dist/`.

## 🚀 Despliegue en Vercel

1. **Conecta tu repositorio a Vercel**
   - Ve a [vercel.com](https://vercel.com)
   - Importa tu repositorio de Git

2. **Configura las variables de entorno**
   - En Vercel Dashboard > Settings > Environment Variables
   - Agrega: `VITE_GOOGLE_MAPS_API_KEY` = `tu-api-key`

3. **Deploy automático**
   - Cada push a tu rama principal desplegará automáticamente

## ⚙️ Configuración de Tarifas

Las tarifas se configuran en `src/App.tsx` en el objeto `PARAMS`:

```typescript
const PARAMS: PricingParams = {
  baseName: "Mercado Los Portales, León Gto.",
  baseCoords: { lat: 21.1236, lng: -101.6849 },  // Coordenadas de tu base
  vehiculo_cost_km: 8.4,                          // Costo por km del vehículo
  costo_hora_nodo: 45,                            // Costo por hora del chofer
  costo_hora_ayudante: 80,                        // Costo por hora de ayudante
  costo_hora_traslado: 40,                        // Costo por hora de traslado
  espera_hora: 80,                                // Costo por hora de espera
  margen: 0.4,                                    // Margen de ganancia (40%)
  recargo_express: 120,                           // Recargo por servicio express
  recargo_por_vuelta_extra: 150,                  // Costo por vuelta adicional
  minimo_servicio: 350,                           // Precio mínimo del servicio
  tolerancia_espera_min: 20,                      // Minutos de espera gratis
  piso_extra_fee: 50,                             // Cargo por piso adicional
  descuento_elevador: 0.5,                        // Descuento si hay elevador (50%)
  seguro_ampliado_porcentaje: 0.01,              // Seguro ampliado (1%)
  seguro_ampliado_minimo: 250,                   // Mínimo del seguro ampliado
  horario_inicio: 9,                              // Hora inicio de servicio
  horario_fin: 21,                                // Hora fin de servicio
  velocidad_promedio_kmh: 40                      // Velocidad promedio
};
```

## 📱 Uso de la Aplicación

### Paso 1: Ruta y Distancias
1. Escribe la dirección de **Origen** (se autocompletará)
2. Escribe la dirección de **Destino** (se autocompletará)
3. Las distancias se calcularán **automáticamente**
4. Describe la carga y número de vueltas

### Paso 2: Detalles del Servicio
1. Configura tiempos de carga/espera
2. Selecciona número de ayudantes
3. Indica pisos y si hay elevador
4. Elige tipo de servicio (Estándar/Express)
5. Selecciona tipo de seguro

### Paso 3: Datos del Cliente
1. Ingresa fecha/hora del servicio
2. Datos del cliente (nombre, teléfono, email)
3. Notas especiales (opcional)

### Confirmación
1. Revisa la cotización completa
2. Asigna un chofer (opcional)
3. Envía por WhatsApp al cliente
4. Notifica al chofer asignado

## 🔧 Tecnologías Utilizadas

- **React 18** - Framework UI
- **TypeScript** - Type safety
- **Vite** - Build tool ultra-rápido
- **Tailwind CSS** - Estilos utilitarios
- **Lucide React** - Iconos
- **Google Maps APIs**:
  - Places API (autocompletado)
  - Distance Matrix API (cálculo de distancias)

## 📝 Notas Importantes

- **Las distancias son automáticas**: Una vez configurada la API key, las distancias se calculan automáticamente al seleccionar origen y destino
- **Sin Google Maps**: Si no tienes API key, puedes ingresar las distancias manualmente
- **Costo de la API**: Google Maps ofrece $200 USD mensuales de crédito gratis (suficiente para ~40,000 cotizaciones/mes)
- **Restricciones recomendadas**: Por seguridad, restringe tu API key por dominio o IP

## 🐛 Solución de Problemas

### Las distancias no se calculan automáticamente

1. Verifica que tu API key esté correcta en el archivo `.env`
2. Asegúrate de haber habilitado las APIs necesarias en Google Cloud Console
3. Revisa la consola del navegador (F12) para errores

### Error "Google Maps API key no configurada"

- Verifica que el archivo `.env` exista y contenga `VITE_GOOGLE_MAPS_API_KEY=tu-key`
- Reinicia el servidor de desarrollo (`npm run dev`)

### Las direcciones no se autocomplet an

- Verifica que Places API esté habilitada en Google Cloud Console
- Revisa que tu API key tenga permisos para Places API

## 📄 Licencia

© 2024 INTEGRIX Fletes. Todos los derechos reservados.

## 🤝 Soporte

Para soporte y preguntas, contacta a: [tu-email@ejemplo.com]
