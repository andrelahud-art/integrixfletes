# 🚀 Guía Rápida de Instalación - INTEGRIX Fletes

## Paso 1: Obtener tu Google Maps API Key

### 1.1 Crear cuenta en Google Cloud
1. Ve a [Google Cloud Console](https://console.cloud.google.com/)
2. Inicia sesión con tu cuenta de Google
3. Si es primera vez, acepta los términos de servicio

### 1.2 Crear un proyecto
1. Haz clic en el selector de proyecto (arriba a la izquierda)
2. Clic en **"Proyecto nuevo"**
3. Nombre: "INTEGRIX Fletes" (o el que prefieras)
4. Clic en **"Crear"**

### 1.3 Habilitar las APIs necesarias
1. En el menú lateral, ve a **"APIs y servicios" > "Biblioteca"**
2. Busca y habilita estas 3 APIs (una por una):
   - **Places API** → Clic en "Habilitar"
   - **Distance Matrix API** → Clic en "Habilitar"
   - **Maps JavaScript API** → Clic en "Habilitar"

### 1.4 Crear la API Key
1. Ve a **"APIs y servicios" > "Credenciales"**
2. Clic en **"Crear credenciales"** → Selecciona **"Clave de API"**
3. ✅ Se creará tu API key
4. **COPIA la clave** (se verá así: `AIzaSyAbc123...`)

### 1.5 (Opcional pero IMPORTANTE) Restringir la API Key
Para evitar uso no autorizado:

**Para desarrollo local:**
1. Clic en tu API key creada
2. En "Restricciones de aplicación" selecciona **"Direcciones IP"**
3. Agrega: `127.0.0.1` y `localhost`

**Para producción (Vercel):**
1. Clic en tu API key
2. En "Restricciones de aplicación" selecciona **"Referencias HTTP"**
3. Agrega tu dominio: `https://tu-sitio.vercel.app/*`

## Paso 2: Configurar el Proyecto

### 2.1 Abrir el archivo .env
1. Abre el archivo `.env` en la raíz del proyecto
2. Pega tu API key donde dice:
```env
VITE_GOOGLE_MAPS_API_KEY=AIzaSyAbc123_TU_API_KEY_AQUI
```

### 2.2 Instalar dependencias
Abre una terminal en la carpeta del proyecto y ejecuta:
```bash
npm install
```

### 2.3 Iniciar el proyecto
```bash
npm run dev
```

Abre tu navegador en: `http://localhost:5173`

## Paso 3: Verificar que funciona

1. **Paso 1 del formulario**: Escribe una dirección en "Origen"
2. ✅ Deberías ver sugerencias de direcciones al escribir
3. Selecciona una dirección
4. Haz lo mismo en "Destino"
5. ✅ Las distancias deberían calcularse automáticamente

### Si no funciona:
- Verifica que copiaste bien la API key en el archivo `.env`
- Reinicia el servidor (Ctrl+C y luego `npm run dev` de nuevo)
- Abre la consola del navegador (F12) y revisa si hay errores

## Paso 4: Desplegar en Vercel (Producción)

### 4.1 Preparar el repositorio
```bash
git add .
git commit -m "Configuración inicial con Google Maps"
git push origin main
```

### 4.2 Crear cuenta en Vercel
1. Ve a [vercel.com](https://vercel.com)
2. Clic en **"Sign Up"** (registrarse)
3. Conecta con tu cuenta de GitHub

### 4.3 Importar proyecto
1. Clic en **"Add New..." > "Project"**
2. Selecciona tu repositorio `integrixfletes`
3. Clic en **"Import"**

### 4.4 Configurar variables de entorno
1. Antes de hacer deploy, ve a **"Environment Variables"**
2. Agrega:
   - **Name**: `VITE_GOOGLE_MAPS_API_KEY`
   - **Value**: Tu API key de Google Maps
3. Clic en **"Add"**
4. Clic en **"Deploy"**

### 4.5 ¡Listo!
- Vercel te dará una URL como: `https://integrix-fletes.vercel.app`
- Tu aplicación estará en línea en 2-3 minutos

## 💰 Costos de Google Maps

- **Crédito gratis**: $200 USD al mes
- **Costo por uso**:
  - Places Autocomplete: $2.83 por 1,000 solicitudes
  - Distance Matrix: $5 por 1,000 solicitudes

**Ejemplo**: Con $200 USD gratis al mes puedes hacer aproximadamente:
- **40,000 cotizaciones** al mes (más que suficiente para la mayoría de negocios)
- Si pasas ese límite, Google te cobrará automáticamente

**Recomendación**: Configura alertas de facturación en Google Cloud Console.

## 🔒 Seguridad

**NUNCA compartas tu API key públicamente**:
- ❌ No la subas a GitHub sin restricciones
- ❌ No la pongas en código JavaScript visible
- ✅ Siempre usa el archivo `.env`
- ✅ Restringe la API key por dominio/IP

## 📞 Ayuda

Si tienes problemas:
1. Revisa la consola del navegador (F12)
2. Verifica que las 3 APIs estén habilitadas en Google Cloud
3. Confirma que la API key esté bien copiada en `.env`
4. Reinicia el servidor de desarrollo

---

**¡Listo para cotizar! 🚚**
