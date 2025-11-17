import React, { useMemo, useState, useEffect, useRef } from "react";
import { AlertCircle, CheckCircle, Truck, MapPin, Clock, Users, Building, DollarSign, Package, Phone, Mail, User, Calendar, Shield, Send, ChevronRight, ChevronLeft, Menu, Loader } from "lucide-react";
import { Loader as GoogleMapsLoader } from '@googlemaps/js-api-loader';

// =====================
// TIPOS
// =====================
type Urgency = "Estandar" | "Express";
type SeguroTipo = "basico" | "ampliado";

interface PricingParams {
  baseName: string;
  baseCoords: { lat: number; lng: number };
  vehiculo_cost_km: number;
  costo_hora_nodo: number;
  costo_hora_ayudante: number;
  costo_hora_traslado: number;
  espera_hora: number;
  margen: number;
  recargo_express: number;
  recargo_por_vuelta_extra: number;
  minimo_servicio: number;
  tolerancia_espera_min: number;
  piso_extra_fee: number;
  descuento_elevador: number;
  seguro_ampliado_porcentaje: number;
  seguro_ampliado_minimo: number;
  horario_inicio: number;
  horario_fin: number;
  velocidad_promedio_kmh: number;
}

interface Breakdown {
  kmTotal: number;
  costoKm: number;
  costoNodo: number;
  costoAyudantes: number;
  costoEspera: number;
  costoTraslado: number;
  costoPisos: number;
  costoSeguro: number;
  costoVueltasExtras: number;
  costoBase: number;
  precioTeorico: number;
  precioConExpress: number;
  precioFinal: number;
  minimoAplicado: boolean;
  detalleVueltas: Array<{ num: number; ruta: string; km: number }>;
  horasTraslado: number;
}

const PARAMS: PricingParams = {
  baseName: "Mercado Los Portales, León Gto.",
  baseCoords: { lat: 21.1236, lng: -101.6849 },
  vehiculo_cost_km: 8.4,
  costo_hora_nodo: 45,
  costo_hora_ayudante: 80,
  costo_hora_traslado: 40,
  espera_hora: 80,
  margen: 0.4,
  recargo_express: 120,
  recargo_por_vuelta_extra: 150,
  minimo_servicio: 350,
  tolerancia_espera_min: 20,
  piso_extra_fee: 50,
  descuento_elevador: 0.5,
  seguro_ampliado_porcentaje: 0.01,
  seguro_ampliado_minimo: 250,
  horario_inicio: 9,
  horario_fin: 21,
  velocidad_promedio_kmh: 40,
};

const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

export default function CotizadorIntegrixMobile() {
  const [currentStep, setCurrentStep] = useState(1);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [showPriceDetail, setShowPriceDetail] = useState(false);

  const [origen, setOrigen] = useState("");
  const [destino, setDestino] = useState("");
  const [trips, setTrips] = useState(1);
  const [cargaDescripcion, setCargaDescripcion] = useState("");

  const [kmBaseToOrigen, setKmBaseToOrigen] = useState<number | "">("");
  const [kmOrigenToDestino, setKmOrigenToDestino] = useState<number | "">("");
  const [kmDestinoToBase, setKmDestinoToBase] = useState<number | "">("");

  const [loadMinutes, setLoadMinutes] = useState(30);
  const [waitMinutes, setWaitMinutes] = useState(0);
  const [helpers, setHelpers] = useState(0);
  const [urgency, setUrgency] = useState<Urgency>("Estandar");

  const [pisoOrigen, setPisoOrigen] = useState<number | "">(1);
  const [pisoDestino, setPisoDestino] = useState<number | "">(1);
  const [elevadorOrigen, setElevadorOrigen] = useState(false);
  const [elevadorDestino, setElevadorDestino] = useState(false);

  const [seguroTipo, setSeguroTipo] = useState<SeguroTipo>("basico");
  const [valorDeclarado, setValorDeclarado] = useState<number | "">("");

  const [when, setWhen] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [notasEspeciales, setNotasEspeciales] = useState("");

  const [nodoPhone, setNodoPhone] = useState("");
  const [nodoName, setNodoName] = useState("");

  const [errors, setErrors] = useState<Record<string, string>>({});

  // Google Maps state
  const [isLoadingDistances, setIsLoadingDistances] = useState(false);
  const [mapsLoaded, setMapsLoaded] = useState(false);
  const [origenCoords, setOrigenCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [destinoCoords, setDestinoCoords] = useState<{ lat: number; lng: number } | null>(null);

  const origenInputRef = useRef<HTMLInputElement>(null);
  const destinoInputRef = useRef<HTMLInputElement>(null);
  const autocompleteOrigenRef = useRef<google.maps.places.Autocomplete | null>(null);
  const autocompleteDestinoRef = useRef<google.maps.places.Autocomplete | null>(null);
  const distanceServiceRef = useRef<google.maps.DistanceMatrixService | null>(null);

  // Cargar Google Maps API
  useEffect(() => {
    if (!GOOGLE_MAPS_API_KEY) {
      console.error('Google Maps API key no configurada');
      return;
    }

    const loader = new GoogleMapsLoader({
      apiKey: GOOGLE_MAPS_API_KEY,
      version: 'weekly',
      libraries: ['places']
    });

    loader.load().then(() => {
      setMapsLoaded(true);
      distanceServiceRef.current = new google.maps.DistanceMatrixService();
    }).catch((error) => {
      console.error('Error cargando Google Maps:', error);
    });
  }, []);

  // Inicializar autocomplete para origen
  useEffect(() => {
    if (!mapsLoaded || !origenInputRef.current) return;

    autocompleteOrigenRef.current = new google.maps.places.Autocomplete(origenInputRef.current, {
      componentRestrictions: { country: 'mx' },
      fields: ['formatted_address', 'geometry']
    });

    autocompleteOrigenRef.current.addListener('place_changed', () => {
      const place = autocompleteOrigenRef.current?.getPlace();
      if (place?.formatted_address && place?.geometry?.location) {
        setOrigen(place.formatted_address);
        setOrigenCoords({
          lat: place.geometry.location.lat(),
          lng: place.geometry.location.lng()
        });
      }
    });
  }, [mapsLoaded]);

  // Inicializar autocomplete para destino
  useEffect(() => {
    if (!mapsLoaded || !destinoInputRef.current) return;

    autocompleteDestinoRef.current = new google.maps.places.Autocomplete(destinoInputRef.current, {
      componentRestrictions: { country: 'mx' },
      fields: ['formatted_address', 'geometry']
    });

    autocompleteDestinoRef.current.addListener('place_changed', () => {
      const place = autocompleteDestinoRef.current?.getPlace();
      if (place?.formatted_address && place?.geometry?.location) {
        setDestino(place.formatted_address);
        setDestinoCoords({
          lat: place.geometry.location.lat(),
          lng: place.geometry.location.lng()
        });
      }
    });
  }, [mapsLoaded]);

  // Calcular distancias automáticamente
  useEffect(() => {
    if (!mapsLoaded || !origenCoords || !destinoCoords || !distanceServiceRef.current) {
      return;
    }

    setIsLoadingDistances(true);

    const origins = [
      new google.maps.LatLng(PARAMS.baseCoords.lat, PARAMS.baseCoords.lng),
      new google.maps.LatLng(origenCoords.lat, origenCoords.lng),
      new google.maps.LatLng(destinoCoords.lat, destinoCoords.lng)
    ];

    const destinations = [
      new google.maps.LatLng(origenCoords.lat, origenCoords.lng),
      new google.maps.LatLng(destinoCoords.lat, destinoCoords.lng),
      new google.maps.LatLng(PARAMS.baseCoords.lat, PARAMS.baseCoords.lng)
    ];

    // Calcular Base → Origen
    distanceServiceRef.current.getDistanceMatrix({
      origins: [origins[0]],
      destinations: [destinations[0]],
      travelMode: google.maps.TravelMode.DRIVING,
      unitSystem: google.maps.UnitSystem.METRIC
    }, (response, status) => {
      if (status === 'OK' && response?.rows[0]?.elements[0]?.distance) {
        const km = response.rows[0].elements[0].distance.value / 1000;
        setKmBaseToOrigen(parseFloat(km.toFixed(1)));
      }
    });

    // Calcular Origen → Destino
    distanceServiceRef.current.getDistanceMatrix({
      origins: [origins[1]],
      destinations: [destinations[1]],
      travelMode: google.maps.TravelMode.DRIVING,
      unitSystem: google.maps.UnitSystem.METRIC
    }, (response, status) => {
      if (status === 'OK' && response?.rows[0]?.elements[0]?.distance) {
        const km = response.rows[0].elements[0].distance.value / 1000;
        setKmOrigenToDestino(parseFloat(km.toFixed(1)));
      }
    });

    // Calcular Destino → Base
    distanceServiceRef.current.getDistanceMatrix({
      origins: [origins[2]],
      destinations: [destinations[2]],
      travelMode: google.maps.TravelMode.DRIVING,
      unitSystem: google.maps.UnitSystem.METRIC
    }, (response, status) => {
      if (status === 'OK' && response?.rows[0]?.elements[0]?.distance) {
        const km = response.rows[0].elements[0].distance.value / 1000;
        setKmDestinoToBase(parseFloat(km.toFixed(1)));
      }
      setIsLoadingDistances(false);
    });
  }, [origenCoords, destinoCoords, mapsLoaded]);

  const validateStep = (step: number): boolean => {
    const newErrors: Record<string, string> = {};

    if (step === 1) {
      if (!origen.trim()) newErrors.origen = "Ingresa la dirección de origen";
      if (!destino.trim()) newErrors.destino = "Ingresa la dirección de destino";
      if (!kmBaseToOrigen || kmBaseToOrigen <= 0) newErrors.kmBaseToOrigen = "Esperando cálculo de distancia...";
      if (!kmOrigenToDestino || kmOrigenToDestino <= 0) newErrors.kmOrigenToDestino = "Esperando cálculo de distancia...";
      if (!kmDestinoToBase || kmDestinoToBase <= 0) newErrors.kmDestinoToBase = "Esperando cálculo de distancia...";
    }

    if (step === 3) {
      if (!when) newErrors.when = "Selecciona fecha y hora";
      if (when) {
        const selectedDate = new Date(when);
        const hour = selectedDate.getHours();
        if (hour < PARAMS.horario_inicio || hour >= PARAMS.horario_fin) {
          newErrors.when = `Horario: ${PARAMS.horario_inicio}:00-${PARAMS.horario_fin}:00`;
        }
      }
      if (!customerName.trim()) newErrors.customerName = "Ingresa el nombre";
      if (!customerPhone.trim()) newErrors.customerPhone = "Ingresa el teléfono";
      if (customerEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail)) {
        newErrors.customerEmail = "Email inválido";
      }
      if (seguroTipo === "ampliado" && (!valorDeclarado || valorDeclarado <= 0)) {
        newErrors.valorDeclarado = "Ingresa el valor";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const nextStep = () => {
    if (validateStep(currentStep)) {
      if (currentStep === 3) {
        setShowConfirmation(true);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        setCurrentStep(Math.min(3, currentStep + 1));
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }
  };

  const prevStep = () => {
    setCurrentStep(Math.max(1, currentStep - 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const breakdown: Breakdown = useMemo(() => {
    const km1 = Number(kmBaseToOrigen || 0);
    const km2 = Number(kmOrigenToDestino || 0);
    const km3 = km2;
    const km4 = Number(kmDestinoToBase || 0);

    const detalleVueltas: Array<{ num: number; ruta: string; km: number }> = [];

    if (trips === 1) {
      detalleVueltas.push({ num: 1, ruta: "Origen → Destino", km: km1 + km2 + km4 });
    } else {
      for (let i = 1; i <= trips; i++) {
        if (i === 1) {
          detalleVueltas.push({ num: i, ruta: "Origen → Destino", km: km1 + km2 });
        } else if (i === trips) {
          detalleVueltas.push({ num: i, ruta: "Destino → Origen → Destino", km: km3 + km2 + km4 });
        } else {
          detalleVueltas.push({ num: i, ruta: "Destino → Origen → Destino", km: km3 + km2 });
        }
      }
    }

    const kmTotal = detalleVueltas.reduce((sum, v) => sum + v.km, 0);
    const costoKm = kmTotal * PARAMS.vehiculo_cost_km;

    const horasTraslado = kmTotal / PARAMS.velocidad_promedio_kmh;
    const costoTraslado = horasTraslado * PARAMS.costo_hora_traslado;

    const horasManiobra = Math.max(0, Number(loadMinutes || 0) / 60);
    const horasEspera = Math.max(0, (Number(waitMinutes || 0) - PARAMS.tolerancia_espera_min) / 60);

    const costoNodo = horasManiobra * PARAMS.costo_hora_nodo;
    const costoBaseAyudantes = helpers * 100;
    const costoTiempoAyudantes = helpers * horasManiobra * PARAMS.costo_hora_ayudante;
    const costoAyudantes = costoBaseAyudantes + costoTiempoAyudantes;
    const costoEspera = horasEspera * PARAMS.espera_hora;

    const vueltasExtras = Math.max(0, trips - 1);
    const costoVueltasExtras = vueltasExtras * PARAMS.recargo_por_vuelta_extra;

    const pOrigen = Number(pisoOrigen || 1);
    const pDestino = Number(pisoDestino || 1);
    const origenFee = Math.max(0, pOrigen - 1) * PARAMS.piso_extra_fee;
    const destinoFee = Math.max(0, pDestino - 1) * PARAMS.piso_extra_fee;
    const origenDescuento = elevadorOrigen ? origenFee * PARAMS.descuento_elevador : 0;
    const destinoDescuento = elevadorDestino ? destinoFee * PARAMS.descuento_elevador : 0;
    const costoPisos = origenFee + destinoFee - origenDescuento - destinoDescuento;

    let costoSeguro = 0;
    if (seguroTipo === "ampliado" && valorDeclarado) {
      costoSeguro = Math.max(
        Number(valorDeclarado) * PARAMS.seguro_ampliado_porcentaje,
        PARAMS.seguro_ampliado_minimo
      );
    }

    const costoBase = costoKm + costoTraslado + costoNodo + costoAyudantes + costoEspera + costoPisos + costoSeguro + costoVueltasExtras;
    const precioTeorico = costoBase / (1 - PARAMS.margen);
    const precioConExpress = precioTeorico + (urgency === "Express" ? PARAMS.recargo_express : 0);

    const precioRedondeado = Math.ceil(precioConExpress / 10) * 10;
    const precioFinal = Math.max(precioRedondeado, PARAMS.minimo_servicio);
    const minimoAplicado = precioFinal === PARAMS.minimo_servicio && precioConExpress < PARAMS.minimo_servicio;

    return {
      kmTotal,
      costoKm,
      costoTraslado,
      costoNodo,
      costoAyudantes,
      costoEspera,
      costoPisos,
      costoSeguro,
      costoVueltasExtras,
      costoBase,
      precioTeorico,
      precioConExpress,
      precioFinal,
      minimoAplicado,
      detalleVueltas,
      horasTraslado,
    };
  }, [
    kmBaseToOrigen, kmOrigenToDestino, kmDestinoToBase, trips,
    loadMinutes, waitMinutes, helpers, pisoOrigen, pisoDestino, elevadorOrigen,
    elevadorDestino, urgency, seguroTipo, valorDeclarado
  ]);

  const clienteWhatsMsg = useMemo(() => {
    const parts = [
      `🚚 *INTEGRIX FLETES - COTIZACIÓN*`,
      ``,
      `Hola ${customerName.split(' ')[0]}, aquí está tu cotización:`,
      ``,
      `📍 *SERVICIO*`,
      `Origen: ${origen || "—"}`,
      `Destino: ${destino || "—"}`,
      `Fecha/Hora: ${when ? new Date(when).toLocaleString('es-MX', { dateStyle: 'long', timeStyle: 'short' }) : "por definir"}`,
      ``,
      `📦 *DETALLES*`,
      cargaDescripcion ? `Carga: ${cargaDescripcion}` : "",
      `Distancia: ${breakdown.kmTotal.toFixed(1)} km`,
      `Tiempo estimado: ${breakdown.horasTraslado.toFixed(1)} hrs`,
      trips > 1 ? `Vueltas: ${trips}` : "",
      helpers > 0 ? `Ayudantes: ${helpers}` : "",
      Number(pisoOrigen || 1) > 1 ? `Origen: Piso ${pisoOrigen}${elevadorOrigen ? ' (con elevador)' : ''}` : "",
      Number(pisoDestino || 1) > 1 ? `Destino: Piso ${pisoDestino}${elevadorDestino ? ' (con elevador)' : ''}` : "",
      urgency === "Express" ? `⚡ Servicio Express` : "",
      seguroTipo === "ampliado" ? `🛡️ Seguro ampliado: $${Number(valorDeclarado || 0).toLocaleString()}` : "",
      notasEspeciales ? `Notas: ${notasEspeciales}` : "",
      ``,
      `💰 *PRECIO TOTAL: $${breakdown.precioFinal.toLocaleString()} MXN*`,
      ``,
      `✅ *INCLUYE*`,
      `• Seguro básico de responsabilidad`,
      `• Chofer carga gratis en 1er piso`,
      `• Equipo de seguridad profesional`,
      `• ${PARAMS.tolerancia_espera_min} min de espera sin cargo`,
      `• Seguimiento con fotos por WhatsApp`,
      `• Garantía de puntualidad`,
      ``,
      `📝 *RECOMENDACIONES IMPORTANTES*`,
      `• El chofer ayuda SOLO en 1er piso. Si necesitas ayuda en pisos superiores, considera contratar ayudantes adicionales.`,
      `• Te recomendamos tener listo y organizado todo lo que se trasladará para agilizar el servicio.`,
      `• Por favor mantente pendiente de tu celular antes y durante el servicio.`,
      `• Si al llegar no hay respuesta, nos reservamos el derecho de retirarnos después de ${PARAMS.tolerancia_espera_min} minutos.`,
      `• Peajes y estacionamientos se cobran por separado con comprobante.`,
      ``,
      `Para confirmar tu servicio responde este mensaje o llámanos.`,
      ``,
      `¡Gracias por confiar en INTEGRIX Fletes! 🚚`,
    ].filter(Boolean);

    return encodeURIComponent(parts.join("\n"));
  }, [
    origen, destino, trips, breakdown, loadMinutes, waitMinutes, helpers,
    urgency, pisoOrigen, pisoDestino, elevadorOrigen, elevadorDestino,
    seguroTipo, valorDeclarado, when, customerName, cargaDescripcion, notasEspeciales
  ]);

  const nodoWhatsMsg = useMemo(() => {
    const parts = [
      `🚚 *INTEGRIX FLETES - SERVICIO ASIGNADO*`,
      ``,
      `📋 *INFORMACIÓN DEL SERVICIO*`,
      `Cliente: ${customerName || "—"}`,
      `Tel: ${customerPhone || "—"}`,
      ``,
      `📍 *RUTA*`,
      `Origen: ${origen || "—"}`,
      `Destino: ${destino || "—"}`,
      ``,
      `📅 *FECHA Y HORA*`,
      `${when ? new Date(when).toLocaleString('es-MX', { dateStyle: 'long', timeStyle: 'short' }) : "por definir"}`,
      ``,
      `📦 *DETALLES DEL SERVICIO*`,
      cargaDescripcion ? `Carga: ${cargaDescripcion}` : "",
      `Distancia total: ${breakdown.kmTotal.toFixed(1)} km`,
      `Tiempo estimado de traslado: ${breakdown.horasTraslado.toFixed(1)} hrs`,
      trips > 1 ? `Vueltas: ${trips}` : "",
      `Tiempo de carga/descarga: ${loadMinutes} min`,
      waitMinutes > 0 ? `Tiempo de espera: ${waitMinutes} min` : "",
      helpers > 0 ? `Ayudantes asignados: ${helpers}` : "Sin ayudantes",
      ``,
      `🏢 *ACCESOS*`,
      Number(pisoOrigen || 1) > 1 ? `Origen: Piso ${pisoOrigen}${elevadorOrigen ? ' - HAY ELEVADOR ✓' : ' - SIN ELEVADOR (escaleras)'}` : "Origen: Planta baja",
      Number(pisoDestino || 1) > 1 ? `Destino: Piso ${pisoDestino}${elevadorDestino ? ' - HAY ELEVADOR ✓' : ' - SIN ELEVADOR (escaleras)'}` : "Destino: Planta baja",
      ``,
      urgency === "Express" ? `⚡ *SERVICIO EXPRESS - PRIORIDAD MÁXIMA*` : "",
      notasEspeciales ? `📝 *NOTAS IMPORTANTES:*\n${notasEspeciales}` : "",
      ``,
      `💰 Precio cotizado al cliente: $${breakdown.precioFinal.toLocaleString()} MXN`,
      ``,
      `Confirma recepción de este servicio respondiendo este mensaje.`,
    ].filter(Boolean);

    return encodeURIComponent(parts.join("\n"));
  }, [
    origen, destino, trips, breakdown, loadMinutes, waitMinutes, helpers,
    urgency, pisoOrigen, pisoDestino, elevadorOrigen, elevadorDestino,
    when, customerName, customerPhone, cargaDescripcion, notasEspeciales
  ]);

  const ErrorMsg = ({ field }: { field: string }) => {
    if (!errors[field]) return null;
    return <p className="text-xs text-red-600 mt-1">{errors[field]}</p>;
  };

  // FICHA DE CONFIRMACIÓN
  if (showConfirmation) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 pb-6">
        {/* Header */}
        <div className="bg-gradient-to-r from-sky-600 to-violet-600 text-white px-4 py-6 rounded-b-3xl shadow-lg">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur flex items-center justify-center">
              <CheckCircle className="w-7 h-7" />
            </div>
            <div>
              <h1 className="text-xl font-bold">Cotización Lista</h1>
              <p className="text-sm text-sky-100">Lista para enviar</p>
            </div>
          </div>

          <div className="bg-white/20 backdrop-blur-sm rounded-2xl p-4">
            <p className="text-xs text-sky-100 mb-1">Precio total</p>
            <p className="text-4xl font-bold">${breakdown.precioFinal.toLocaleString()}</p>
            <p className="text-sm text-sky-100 mt-1">MXN</p>
          </div>
        </div>

        <div className="px-4 mt-4 space-y-4">
          {/* Cliente */}
          <div className="bg-white rounded-2xl p-4 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2">
              <User className="w-4 h-4 text-sky-600" />
              Cliente
            </h3>
            <div className="space-y-2 text-sm">
              <div><span className="text-slate-500">Nombre:</span> <span className="font-semibold">{customerName}</span></div>
              <div><span className="text-slate-500">Tel:</span> <span className="font-semibold">{customerPhone}</span></div>
              {customerEmail && <div><span className="text-slate-500">Email:</span> <span className="font-semibold text-xs">{customerEmail}</span></div>}
            </div>
          </div>

          {/* Ruta */}
          <div className="bg-white rounded-2xl p-4 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2">
              <MapPin className="w-4 h-4 text-sky-600" />
              Ruta
            </h3>
            <div className="space-y-2">
              <div className="flex items-start gap-2 p-3 bg-emerald-50 rounded-lg">
                <div className="w-6 h-6 rounded-full bg-emerald-500 text-white flex items-center justify-center text-xs font-bold flex-shrink-0">A</div>
                <div className="text-xs"><span className="font-semibold block text-emerald-700">ORIGEN</span>{origen}</div>
              </div>
              <div className="flex items-start gap-2 p-3 bg-violet-50 rounded-lg">
                <div className="w-6 h-6 rounded-full bg-violet-500 text-white flex items-center justify-center text-xs font-bold flex-shrink-0">B</div>
                <div className="text-xs"><span className="font-semibold block text-violet-700">DESTINO</span>{destino}</div>
              </div>
            </div>
            <div className="mt-3 flex gap-3 text-xs text-slate-600">
              <span>📏 {breakdown.kmTotal.toFixed(1)} km</span>
              <span>⏱️ {breakdown.horasTraslado.toFixed(1)} hrs</span>
              {trips > 1 && <span>🔄 {trips} vueltas</span>}
            </div>
          </div>

          {/* Fecha */}
          <div className="bg-white rounded-2xl p-4 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900 mb-2 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-sky-600" />
              Fecha y Hora
            </h3>
            <p className="text-sm font-semibold">
              {when ? new Date(when).toLocaleString('es-MX', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              }) : "Por definir"}
            </p>
          </div>

          {/* Desglose */}
          <div className="bg-white rounded-2xl p-4 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900 mb-3 flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-sky-600" />
              Desglose
            </h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-600">Vehículo</span>
                <span className="font-semibold">${breakdown.costoKm.toFixed(0)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Traslado</span>
                <span className="font-semibold">${breakdown.costoTraslado.toFixed(0)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-600">Chofer</span>
                <span className="font-semibold">${breakdown.costoNodo.toFixed(0)}</span>
              </div>
              {breakdown.costoAyudantes > 0 && (
                <div className="flex justify-between">
                  <span className="text-slate-600">Ayudantes</span>
                  <span className="font-semibold">${breakdown.costoAyudantes.toFixed(0)}</span>
                </div>
              )}
              {breakdown.costoVueltasExtras > 0 && (
                <div className="flex justify-between">
                  <span className="text-slate-600">Vueltas extra</span>
                  <span className="font-semibold text-amber-600">${breakdown.costoVueltasExtras.toFixed(0)}</span>
                </div>
              )}
              {urgency === "Express" && (
                <div className="flex justify-between">
                  <span className="text-slate-600">Express</span>
                  <span className="font-semibold text-amber-600">+${PARAMS.recargo_express}</span>
                </div>
              )}
              <div className="border-t pt-2 mt-2">
                <div className="flex justify-between items-center">
                  <span className="font-bold">TOTAL</span>
                  <span className="text-2xl font-bold text-sky-600">${breakdown.precioFinal.toLocaleString()}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Asignar Nodo */}
          <div className="bg-slate-50 rounded-2xl p-4">
            <h4 className="text-sm font-semibold text-slate-700 mb-3">Asignar Nodo (Opcional)</h4>
            <div className="space-y-2">
              <input
                type="text"
                value={nodoName}
                onChange={(e) => setNodoName(e.target.value)}
                placeholder="Nombre del chofer"
                className="w-full rounded-xl border-2 border-slate-300 px-4 py-3 text-sm"
              />
              <input
                type="tel"
                value={nodoPhone}
                onChange={(e) => setNodoPhone(e.target.value)}
                placeholder="Teléfono (4771234567)"
                className="w-full rounded-xl border-2 border-slate-300 px-4 py-3 text-sm"
              />
            </div>
          </div>

          {/* Botones de envío */}
          <div className="space-y-3">
            <a
              href={`https://wa.me/52${customerPhone.replace(/\D/g, '')}?text=${clienteWhatsMsg}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-center gap-3 w-full bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-bold py-4 rounded-2xl shadow-lg active:scale-95 transition-transform"
            >
              <Phone className="w-5 h-5" />
              <div className="text-left">
                <div className="text-sm">Enviar al Cliente</div>
                <div className="text-xs opacity-90">{customerName.split(' ')[0]}</div>
              </div>
            </a>

            {nodoPhone && (
              <a
                href={`https://wa.me/52${nodoPhone.replace(/\D/g, '')}?text=${nodoWhatsMsg}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-3 w-full bg-gradient-to-r from-violet-500 to-violet-600 text-white font-bold py-4 rounded-2xl shadow-lg active:scale-95 transition-transform"
              >
                <Send className="w-5 h-5" />
                <div className="text-left">
                  <div className="text-sm">Notificar al Nodo</div>
                  <div className="text-xs opacity-90">{nodoName || 'Chofer'}</div>
                </div>
              </a>
            )}

            <button
              onClick={() => {
                setShowConfirmation(false);
                setCurrentStep(1);
                // Reset form
                setOrigen("");
                setDestino("");
                setTrips(1);
                setCargaDescripcion("");
                setKmBaseToOrigen("");
                setKmOrigenToDestino("");
                setKmDestinoToBase("");
                setLoadMinutes(30);
                setWaitMinutes(0);
                setHelpers(0);
                setUrgency("Estandar");
                setPisoOrigen(1);
                setPisoDestino(1);
                setElevadorOrigen(false);
                setElevadorDestino(false);
                setSeguroTipo("basico");
                setValorDeclarado("");
                setWhen("");
                setCustomerName("");
                setCustomerPhone("");
                setCustomerEmail("");
                setNotasEspeciales("");
                setNodoPhone("");
                setNodoName("");
                setOrigenCoords(null);
                setDestinoCoords(null);
              }}
              className="w-full bg-slate-900 text-white font-bold py-4 rounded-2xl active:scale-95 transition-transform"
            >
              Nueva Cotización
            </button>
          </div>
        </div>
      </div>
    );
  }

  // FORMULARIO PRINCIPAL
  return (
    <div className="min-h-screen bg-slate-50 pb-32">
      {/* Header */}
      <div className="bg-gradient-to-r from-sky-600 to-violet-600 text-white px-4 py-4 sticky top-0 z-50 shadow-lg">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/20 backdrop-blur flex items-center justify-center">
            <Truck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold">INTEGRIX Fletes</h1>
            <p className="text-xs text-sky-100">Sistema de Cotización</p>
          </div>
        </div>
      </div>

      {/* Progress */}
      <div className="bg-white px-4 py-4 shadow-sm">
        <div className="flex items-center justify-between mb-2">
          {[1, 2, 3].map((step) => (
            <React.Fragment key={step}>
              <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold transition-all ${
                currentStep === step
                  ? 'bg-sky-600 text-white scale-110'
                  : currentStep > step
                  ? 'bg-emerald-500 text-white'
                  : 'bg-slate-200 text-slate-500'
              }`}>
                {currentStep > step ? <CheckCircle className="w-5 h-5" /> : step}
              </div>
              {step < 3 && (
                <div className={`flex-1 h-1 mx-2 ${currentStep > step ? 'bg-emerald-500' : 'bg-slate-200'}`} />
              )}
            </React.Fragment>
          ))}
        </div>
        <p className="text-center text-sm font-semibold text-slate-700">
          {currentStep === 1 ? 'Ruta y Distancias' : currentStep === 2 ? 'Detalles del Servicio' : 'Datos del Cliente'}
        </p>
      </div>

      {/* Content */}
      <div className="px-4 py-4">
        {/* PASO 1 */}
        {currentStep === 1 && (
          <div className="space-y-4">
            {!GOOGLE_MAPS_API_KEY && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-xs text-red-800">
                ⚠️ Google Maps API key no configurada. Por favor configura VITE_GOOGLE_MAPS_API_KEY en el archivo .env
              </div>
            )}

            <div>
              <label className="text-sm font-bold text-slate-900 mb-2 block">Origen *</label>
              <input
                ref={origenInputRef}
                value={origen}
                onChange={(e) => setOrigen(e.target.value)}
                placeholder="Escribe una dirección..."
                className={`w-full rounded-xl border-2 px-4 py-3 text-sm ${errors.origen ? 'border-red-300 bg-red-50' : 'border-slate-300'}`}
              />
              <ErrorMsg field="origen" />
              <p className="text-xs text-slate-500 mt-1">💡 La dirección se autocompleta al escribir</p>
            </div>

            <div>
              <label className="text-sm font-bold text-slate-900 mb-2 block">Destino *</label>
              <input
                ref={destinoInputRef}
                value={destino}
                onChange={(e) => setDestino(e.target.value)}
                placeholder="Escribe una dirección..."
                className={`w-full rounded-xl border-2 px-4 py-3 text-sm ${errors.destino ? 'border-red-300 bg-red-50' : 'border-slate-300'}`}
              />
              <ErrorMsg field="destino" />
              <p className="text-xs text-slate-500 mt-1">💡 La dirección se autocompleta al escribir</p>
            </div>

            {isLoadingDistances && (
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 text-xs text-blue-800 flex items-center gap-2">
                <Loader className="w-4 h-4 animate-spin" />
                Calculando distancias automáticamente...
              </div>
            )}

            {mapsLoaded && origenCoords && destinoCoords && !isLoadingDistances && (
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-xs text-emerald-800">
                ✓ Distancias calculadas automáticamente con Google Maps
              </div>
            )}

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-xs font-bold text-slate-700 mb-1 block">Base→Origen</label>
                <input
                  type="number"
                  step="0.1"
                  value={kmBaseToOrigen}
                  onChange={(e) => setKmBaseToOrigen(e.target.value === "" ? "" : Number(e.target.value))}
                  placeholder="0"
                  readOnly={mapsLoaded}
                  className={`w-full rounded-lg border-2 px-3 py-2 text-sm font-bold ${errors.kmBaseToOrigen ? 'border-red-300' : 'border-slate-300'} ${mapsLoaded ? 'bg-slate-100' : ''}`}
                />
                <p className="text-xs text-slate-500 mt-1">km</p>
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 mb-1 block">Origen↔Destino</label>
                <input
                  type="number"
                  step="0.1"
                  value={kmOrigenToDestino}
                  onChange={(e) => setKmOrigenToDestino(e.target.value === "" ? "" : Number(e.target.value))}
                  placeholder="0"
                  readOnly={mapsLoaded}
                  className={`w-full rounded-lg border-2 px-3 py-2 text-sm font-bold ${errors.kmOrigenToDestino ? 'border-red-300' : 'border-slate-300'} ${mapsLoaded ? 'bg-slate-100' : ''}`}
                />
                <p className="text-xs text-slate-500 mt-1">km</p>
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 mb-1 block">Destino→Base</label>
                <input
                  type="number"
                  step="0.1"
                  value={kmDestinoToBase}
                  onChange={(e) => setKmDestinoToBase(e.target.value === "" ? "" : Number(e.target.value))}
                  placeholder="0"
                  readOnly={mapsLoaded}
                  className={`w-full rounded-lg border-2 px-3 py-2 text-sm font-bold ${errors.kmDestinoToBase ? 'border-red-300' : 'border-slate-300'} ${mapsLoaded ? 'bg-slate-100' : ''}`}
                />
                <p className="text-xs text-slate-500 mt-1">km</p>
              </div>
            </div>

            <div>
              <label className="text-sm font-bold text-slate-900 mb-2 block">¿Qué va a transportar?</label>
              <input
                value={cargaDescripcion}
                onChange={(e) => setCargaDescripcion(e.target.value)}
                placeholder="Ej: Muebles, cajas, electrodomésticos..."
                className="w-full rounded-xl border-2 border-slate-300 px-4 py-3 text-sm"
              />
            </div>

            <div>
              <label className="text-sm font-bold text-slate-900 mb-2 block">¿Cuántas vueltas?</label>
              <div className="flex items-center gap-3">
                <input
                  type="number"
                  min={1}
                  max={4}
                  value={trips}
                  onChange={(e) => setTrips(Math.min(4, Math.max(1, Number(e.target.value))))}
                  className="w-20 rounded-xl border-2 border-slate-300 px-4 py-3 text-sm font-bold text-center"
                />
                <span className="flex-1 text-xs text-slate-600">
                  {trips === 1 ? 'Una sola vuelta' : `${trips} vueltas (+$${PARAMS.recargo_por_vuelta_extra * (trips - 1)})`}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* PASO 2 */}
        {currentStep === 2 && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-bold text-slate-700 mb-1 block">Carga (min)</label>
                <input
                  type="number"
                  min={10}
                  step={5}
                  value={loadMinutes}
                  onChange={(e) => setLoadMinutes(Math.max(10, Number(e.target.value)))}
                  className="w-full rounded-xl border-2 border-slate-300 px-3 py-3 text-sm font-bold text-center"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 mb-1 block">Espera (min)</label>
                <input
                  type="number"
                  min={0}
                  step={5}
                  value={waitMinutes}
                  onChange={(e) => setWaitMinutes(Math.max(0, Number(e.target.value)))}
                  className="w-full rounded-xl border-2 border-slate-300 px-3 py-3 text-sm font-bold text-center"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-slate-700 mb-1 block">Ayudantes</label>
                <input
                  type="number"
                  min={0}
                  max={2}
                  value={helpers}
                  onChange={(e) => setHelpers(Math.min(2, Math.max(0, Number(e.target.value))))}
                  className="w-full rounded-xl border-2 border-slate-300 px-3 py-3 text-sm font-bold text-center"
                />
              </div>
            </div>

            {helpers > 0 && (
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 text-xs text-blue-800">
                💡 Cada ayudante: $100 base + tiempo
              </div>
            )}

            <div>
              <label className="text-sm font-bold text-slate-900 mb-2 block">Pisos en Origen</label>
              <div className="flex gap-2">
                <input
                  type="number"
                  min={1}
                  value={pisoOrigen}
                  onChange={(e) => setPisoOrigen(e.target.value === "" ? "" : Math.max(1, Number(e.target.value)))}
                  className="w-20 rounded-xl border-2 border-slate-300 px-3 py-3 text-sm font-bold text-center"
                />
                <button
                  onClick={() => setElevadorOrigen(!elevadorOrigen)}
                  className={`flex-1 rounded-xl py-3 text-sm font-bold transition-all ${
                    elevadorOrigen ? 'bg-emerald-100 text-emerald-700 border-2 border-emerald-300' : 'bg-white border-2 border-slate-300'
                  }`}
                >
                  {elevadorOrigen ? '✓ Con elevador' : 'Sin elevador'}
                </button>
              </div>
            </div>

            <div>
              <label className="text-sm font-bold text-slate-900 mb-2 block">Pisos en Destino</label>
              <div className="flex gap-2">
                <input
                  type="number"
                  min={1}
                  value={pisoDestino}
                  onChange={(e) => setPisoDestino(e.target.value === "" ? "" : Math.max(1, Number(e.target.value)))}
                  className="w-20 rounded-xl border-2 border-slate-300 px-3 py-3 text-sm font-bold text-center"
                />
                <button
                  onClick={() => setElevadorDestino(!elevadorDestino)}
                  className={`flex-1 rounded-xl py-3 text-sm font-bold transition-all ${
                    elevadorDestino ? 'bg-emerald-100 text-emerald-700 border-2 border-emerald-300' : 'bg-white border-2 border-slate-300'
                  }`}
                >
                  {elevadorDestino ? '✓ Con elevador' : 'Sin elevador'}
                </button>
              </div>
            </div>

            <div>
              <label className="text-sm font-bold text-slate-900 mb-2 block">Tipo de servicio</label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => setUrgency("Estandar")}
                  className={`p-3 rounded-xl border-2 transition-all ${
                    urgency === "Estandar" ? 'border-sky-500 bg-sky-50' : 'border-slate-200'
                  }`}
                >
                  <p className="font-bold text-sm">Estándar</p>
                  <p className="text-xs text-slate-600">Sin cargo</p>
                </button>
                <button
                  onClick={() => setUrgency("Express")}
                  className={`p-3 rounded-xl border-2 transition-all ${
                    urgency === "Express" ? 'border-amber-500 bg-amber-50' : 'border-slate-200'
                  }`}
                >
                  <p className="font-bold text-sm">Express ⚡</p>
                  <p className="text-xs text-amber-600">+${PARAMS.recargo_express}</p>
                </button>
              </div>
            </div>

            <div>
              <label className="text-sm font-bold text-slate-900 mb-2 block">Seguro</label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => setSeguroTipo("basico")}
                  className={`p-3 rounded-xl border-2 transition-all ${
                    seguroTipo === "basico" ? 'border-emerald-500 bg-emerald-50' : 'border-slate-200'
                  }`}
                >
                  <p className="font-bold text-sm">Básico</p>
                  <p className="text-xs text-emerald-600">Incluido</p>
                </button>
                <button
                  onClick={() => setSeguroTipo("ampliado")}
                  className={`p-3 rounded-xl border-2 transition-all ${
                    seguroTipo === "ampliado" ? 'border-violet-500 bg-violet-50' : 'border-slate-200'
                  }`}
                >
                  <p className="font-bold text-sm">Ampliado</p>
                  <p className="text-xs text-violet-600">1% del valor</p>
                </button>
              </div>
              {seguroTipo === "ampliado" && (
                <div className="mt-2">
                  <input
                    type="number"
                    value={valorDeclarado}
                    onChange={(e) => setValorDeclarado(e.target.value === "" ? "" : Number(e.target.value))}
                    placeholder="Valor a asegurar"
                    className={`w-full rounded-xl border-2 px-4 py-3 text-sm font-bold ${errors.valorDeclarado ? 'border-red-300' : 'border-slate-300'}`}
                  />
                  <ErrorMsg field="valorDeclarado" />
                </div>
              )}
            </div>
          </div>
        )}

        {/* PASO 3 */}
        {currentStep === 3 && (
          <div className="space-y-4">
            <div>
              <label className="text-sm font-bold text-slate-900 mb-2 block">Fecha y hora *</label>
              <input
                type="datetime-local"
                value={when}
                onChange={(e) => setWhen(e.target.value)}
                className={`w-full rounded-xl border-2 px-4 py-3 text-sm font-bold ${errors.when ? 'border-red-300' : 'border-slate-300'}`}
              />
              <ErrorMsg field="when" />
            </div>

            <div>
              <label className="text-sm font-bold text-slate-900 mb-2 block">Nombre del cliente *</label>
              <input
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Juan Pérez García"
                className={`w-full rounded-xl border-2 px-4 py-3 text-sm ${errors.customerName ? 'border-red-300' : 'border-slate-300'}`}
              />
              <ErrorMsg field="customerName" />
            </div>

            <div>
              <label className="text-sm font-bold text-slate-900 mb-2 block">Teléfono *</label>
              <input
                type="tel"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="4771234567"
                className={`w-full rounded-xl border-2 px-4 py-3 text-sm font-bold ${errors.customerPhone ? 'border-red-300' : 'border-slate-300'}`}
              />
              <ErrorMsg field="customerPhone" />
            </div>

            <div>
              <label className="text-sm font-bold text-slate-900 mb-2 block">Email (opcional)</label>
              <input
                type="email"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                placeholder="correo@ejemplo.com"
                className={`w-full rounded-xl border-2 px-4 py-3 text-sm ${errors.customerEmail ? 'border-red-300' : 'border-slate-300'}`}
              />
              <ErrorMsg field="customerEmail" />
            </div>

            <div>
              <label className="text-sm font-bold text-slate-900 mb-2 block">Notas especiales</label>
              <textarea
                value={notasEspeciales}
                onChange={(e) => setNotasEspeciales(e.target.value)}
                placeholder="Información adicional..."
                rows={3}
                className="w-full rounded-xl border-2 border-slate-300 px-4 py-3 text-sm resize-none"
              />
            </div>
          </div>
        )}
      </div>

      {/* Bottom Bar con Precio y Navegación */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 shadow-2xl">
        {/* Precio */}
        <button
          onClick={() => setShowPriceDetail(!showPriceDetail)}
          className="w-full px-4 py-3 flex items-center justify-between bg-gradient-to-r from-slate-900 to-slate-800 text-white"
        >
          <div className="text-left">
            <p className="text-xs text-slate-300">Precio estimado</p>
            <p className="text-2xl font-bold">${breakdown.precioFinal.toLocaleString()}</p>
          </div>
          <ChevronRight className={`w-5 h-5 transition-transform ${showPriceDetail ? 'rotate-90' : ''}`} />
        </button>

        {/* Detalle expandible */}
        {showPriceDetail && (
          <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 max-h-40 overflow-y-auto">
            <div className="space-y-1 text-xs">
              <div className="flex justify-between"><span>Vehículo:</span><span className="font-bold">${breakdown.costoKm.toFixed(0)}</span></div>
              <div className="flex justify-between"><span>Traslado:</span><span className="font-bold">${breakdown.costoTraslado.toFixed(0)}</span></div>
              {breakdown.costoAyudantes > 0 && <div className="flex justify-between"><span>Ayudantes:</span><span className="font-bold">${breakdown.costoAyudantes.toFixed(0)}</span></div>}
              {breakdown.costoVueltasExtras > 0 && <div className="flex justify-between"><span>Vueltas:</span><span className="font-bold">${breakdown.costoVueltasExtras.toFixed(0)}</span></div>}
            </div>
          </div>
        )}

        {/* Botones */}
        <div className="px-4 py-3 flex gap-3">
          {currentStep > 1 && (
            <button
              onClick={prevStep}
              className="flex items-center justify-center gap-2 px-6 py-4 rounded-2xl border-2 border-slate-300 font-bold active:scale-95 transition-transform"
            >
              <ChevronLeft className="w-5 h-5" />
              Atrás
            </button>
          )}
          <button
            onClick={nextStep}
            className="flex-1 flex items-center justify-center gap-2 bg-gradient-to-r from-sky-600 to-violet-600 text-white font-bold py-4 rounded-2xl shadow-lg active:scale-95 transition-transform"
          >
            {currentStep === 3 ? 'Generar Cotización' : 'Siguiente'}
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
