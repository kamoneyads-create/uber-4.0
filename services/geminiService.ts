
import { GoogleGenAI, Type } from "@google/genai";

// Banco de Dados de Viagens Programadas com endereços detalhados
const TRIP_DATABASE: Record<string, any[]> = {
  'São Paulo': [
    { 
      passengerName: 'Mariana Silva', p: 22.40, dist: '2.1 km', t: '6 min', tripDist: '8.2 km', tripDur: '15 min', 
      pickup: 'Rua das Flores, 123, Jardins, São Paulo - SP', 
      dest: 'Av. Paulista, 1000, Bela Vista, São Paulo - SP' 
    },
    { 
      passengerName: 'Ricardo Oliveira', p: 45.30, dist: '4.5 km', t: '12 min', tripDist: '14.8 km', tripDur: '28 min', 
      pickup: 'Rua Augusta, 1500, Consolação, São Paulo - SP', 
      dest: 'Praça Comandante Linneu Gomes, s/n, Aeroporto, São Paulo - SP' 
    },
    { 
      passengerName: 'Beatriz Costa', p: 15.20, dist: '0.8 km', t: '3 min', tripDist: '4.2 km', tripDur: '10 min', 
      pickup: 'Rua Oscar Freire, 800, Pinheiros, São Paulo - SP', 
      dest: 'Av. Pedro Álvares Cabral, s/n, Ibirapuera, São Paulo - SP' 
    }
  ],
  'Rio de Janeiro': [
    { 
      passengerName: 'Carlos Eduardo', p: 18.90, dist: '1.2 km', t: '4 min', tripDist: '5.5 km', tripDur: '12 min', 
      pickup: 'Av. Atlântica, 500, Copacabana, Rio de Janeiro - RJ', 
      dest: 'Av. Afrânio de Melo Franco, 290, Leblon, Rio de Janeiro - RJ' 
    },
    { 
      passengerName: 'Ana Paula', p: 52.00, dist: '3.8 km', t: '10 min', tripDist: '18.5 km', tripDur: '35 min', 
      pickup: 'Rua General Osório, 22, Ipanema, Rio de Janeiro - RJ', 
      dest: 'Av. Vinte de Janeiro, s/n, Galeão, Rio de Janeiro - RJ' 
    },
    { 
      passengerName: 'Lucas Santos', p: 12.50, dist: '0.5 km', t: '2 min', tripDist: '3.1 km', tripDur: '8 min', 
      pickup: 'Praça Mauá, 1, Centro, Rio de Janeiro - RJ', 
      dest: 'Av. Mem de Sá, 10, Lapa, Rio de Janeiro - RJ' 
    }
  ],
  'Belo Horizonte': [
    { 
      passengerName: 'Juliana Mendes', p: 21.30, dist: '2.5 km', t: '7 min', tripDist: '7.4 km', tripDur: '16 min', 
      pickup: 'Av. Afonso Pena, 1200, Centro, Belo Horizonte - MG', 
      dest: 'Praça da Liberdade, s/n, Savassi, Belo Horizonte - MG' 
    },
    { 
      passengerName: 'Felipe Rocha', p: 38.60, dist: '5.2 km', t: '14 min', tripDist: '13.2 km', tripDur: '25 min', 
      pickup: 'Rua da Bahia, 300, Lourdes, Belo Horizonte - MG', 
      dest: 'Av. Antônio Abrahão Caram, 1001, São José, Belo Horizonte - MG' 
    },
    { 
      passengerName: 'Isabela Lima', p: 14.80, dist: '1.5 km', t: '5 min', tripDist: '4.8 km', tripDur: '11 min', 
      pickup: 'Av. do Contorno, 4500, Funcionários, Belo Horizonte - MG', 
      dest: 'Av. Otacílio Negrão de Lima, 3000, Pampulha, Belo Horizonte - MG' 
    }
  ]
};

const GENERIC_TRIPS = [
  { 
    passengerName: 'João Silva', p: 15.00, dist: '1.0 km', t: '3 min', tripDist: '4.0 km', tripDur: '10 min', 
    pickup: 'Rua Central, 100, Bairro Novo, {CITY}', 
    dest: 'Av. das Américas, 500, Centro, {CITY}' 
  },
  { 
    passengerName: 'Fernanda Lima', p: 30.00, dist: '3.0 km', t: '8 min', tripDist: '10.0 km', tripDur: '20 min', 
    pickup: 'Rua do Comércio, 50, Vila Real, {CITY}', 
    dest: 'Terminal Rodoviário, 10, Centro, {CITY}' 
  },
  { 
    passengerName: 'Gabriel Costa', p: 22.00, dist: '2.0 km', t: '5 min', tripDist: '7.0 km', tripDur: '15 min', 
    pickup: 'Praça da Matriz, 10, Centro Histórico, {CITY}', 
    dest: 'Rua das Palmeiras, 200, Parque das Aves, {CITY}' 
  }
];

// Cache estático robusto
const CITY_FALLBACKS: Record<string, [number, number]> = {
  'São Paulo': [-23.5505, -46.6333],
  'Rio de Janeiro': [-22.9068, -43.1729],
  'Belo Horizonte': [-19.9167, -43.9345],
  'Brasília': [-15.7939, -47.8828],
  'Salvador': [-12.9714, -38.5014],
  'Fortaleza': [-3.7172, -38.5433],
  'Curitiba': [-25.4284, -49.2733],
  'Manaus': [-3.1190, -60.0217],
  'Recife': [-8.0539, -34.8811],
  'Porto Alegre': [-30.0346, -51.2177],
  'Belém': [-1.4558, -48.4902],
  'Goiânia': [-16.6869, -49.2648],
  'Guarulhos': [-23.4628, -46.5333],
  'Campinas': [-22.9099, -47.0626],
  'São Luís': [-2.5307, -44.3068],
  'São Gonçalo': [-22.8269, -43.0539],
  'Maceió': [-9.6658, -35.7350],
  'Duque de Caxias': [-22.7856, -43.3117],
  'Natal': [-5.7945, -35.2110],
  'Teresina': [-5.0920, -42.8038],
  'São Bernardo do Campo': [-23.6939, -46.5650],
  'Campo Grande': [-20.4697, -54.6201],
  'João Pessoa': [-7.1153, -34.8610],
  'Osasco': [-23.5325, -46.7917],
  'Santo André': [-23.6666, -46.5322],
  'Jaboatão dos Guararapes': [-8.1147, -35.0139],
  'Uberlândia': [-18.9186, -48.2772],
  'Contagem': [-19.9322, -44.0539],
  'Sorocaba': [-23.5017, -47.4581],
  'Ribeirão Preto': [-21.1704, -47.8103],
  'Cuiabá': [-15.6010, -56.0974],
  'Aracaju': [-10.9472, -37.0731],
  'Feira de Santana': [-12.2733, -38.9556],
  'Londrina': [-23.3103, -51.1628],
  'Joinville': [-26.3045, -48.8464],
  'Vitória': [-20.3155, -40.3128],
  'Florianópolis': [-27.5954, -48.5480],
  'Caxias do Sul': [-29.1678, -51.1794],
};

// Cache de sessão para evitar chamadas repetidas à API Gemini na mesma sessão
const SESSION_CITY_CACHE: Record<string, [number, number]> = {};

export const generateTripRequest = async (city: string, tripType: string, lastIndex?: number) => {
  const timestamp = Date.now();
  
  let seed: number;
  if (lastIndex !== undefined) {
    const availableIndices = [0, 1, 2].filter(idx => idx !== lastIndex);
    seed = availableIndices[Math.floor(Math.random() * availableIndices.length)];
  } else {
    seed = Math.floor(Math.random() * 3);
  }
  
  const cityTrips = TRIP_DATABASE[city] || GENERIC_TRIPS;
  const rawTrip = cityTrips[seed] || cityTrips[0];
  
  const pickupAddress = rawTrip.pickup.replace('{CITY}', city);
  const destAddress = rawTrip.dest.replace('{CITY}', city);
  
  const priceVariation = 0.98 + Math.random() * 0.04;
  const surgeValue = 1.5 + Math.random() * 4.5;
  
  return {
    id: `TRIP-${city.substring(0,3).toUpperCase()}-${timestamp}-${seed}`,
    passengerName: rawTrip.passengerName,
    rating: Number((4.7 + Math.random() * 0.3).toFixed(2)),
    ratingCount: Math.floor(Math.random() * 200) + 15,
    distanceToPickup: rawTrip.dist,
    timeToPickup: rawTrip.t,
    tripDistance: rawTrip.tripDist,
    duration: rawTrip.tripDur,
    price: (rawTrip.p * priceVariation),
    surgePrice: surgeValue,
    pickup: pickupAddress,
    destination: destAddress,
    type: tripType,
    index: seed
  };
};

export const getCityCoords = async (city: string): Promise<[number, number]> => {
  const normalized = city.trim();

  // 1. Verificação imediata no cache estático expandido
  if (CITY_FALLBACKS[normalized]) return CITY_FALLBACKS[normalized];

  // 2. Verificação no cache da sessão atual
  if (SESSION_CITY_CACHE[normalized]) return SESSION_CITY_CACHE[normalized];

  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: `Directly return the latitude and longitude of ${city}, Brazil as a JSON object with "lat" and "lng" keys. No explanation.`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            lat: { type: Type.NUMBER },
            lng: { type: Type.NUMBER }
          },
          required: ["lat", "lng"]
        }
      }
    });
    
    const data = JSON.parse(response.text || "{}");
    const result: [number, number] = [data.lat || -23.5505, data.lng || -46.6333];
    
    // 3. Salva no cache de sessão para uso futuro sem delay
    SESSION_CITY_CACHE[normalized] = result;
    
    return result;
  } catch (error) {
    return CITY_FALLBACKS['São Paulo'];
  }
};

export const getDriverAdvice = async (query: string) => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: query,
      config: {
        systemInstruction: "Você é um assistente virtual para motoristas da Uber. Forneça respostas curtas, úteis e profissionais em português.",
      }
    });
    return response.text || "Desculpe, não consegui processar sua solicitação.";
  } catch (error) {
    return "Estou com dificuldades de conexão, mas posso te ajudar com o que está salvo localmente.";
  }
};

const finalizeVehicleImage = (base64: string): Promise<string> => {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) { resolve(base64); return; }
      
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      
      ctx.save();
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(img, 0, 0);
      ctx.restore();
      
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imageData.data;
      const threshold = 235; 
      
      for (let i = 0; i < data.length; i += 4) {
        if (data[i] > threshold && data[i + 1] > threshold && data[i + 2] > threshold) {
          data[i] = 255; data[i + 1] = 255; data[i + 2] = 255;
        }
      }
      
      ctx.putImageData(imageData, 0, 0);
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => resolve(base64);
    img.src = base64;
  });
};

export const processVehicleImage = async (base64Image: string): Promise<string> => {
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    const data = base64Image.split(',')[1];
    const mimeType = base64Image.split(';')[0].split(':')[1];

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          { inlineData: { data: data, mimeType: mimeType } },
          { text: "Recorte o veículo da foto. Remova o fundo completamente deixando-o branco (#FFFFFF). Sem sombras no chão. Retorne apenas a imagem." }
        ],
      },
    });

    for (const part of response.candidates[0].content.parts) {
      if (part.inlineData) {
        return await finalizeVehicleImage(`data:image/png;base64,${part.inlineData.data}`);
      }
    }
    return await finalizeVehicleImage(base64Image);
  } catch (error: any) {
    console.error("Erro ao processar imagem:", error);
    return await finalizeVehicleImage(base64Image);
  }
};
