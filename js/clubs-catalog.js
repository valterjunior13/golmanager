/* ==========================================================================
   CATÁLOGO BASE DE 80 CLUBES FICTÍCIOS (4 SÉRIES × 20) & POOL DE ARTILHEIROS
   Extraído de js/config.js na Sprint 9 (v1.1) — re-exportado por config.js.
   Séries A e B têm camisas próprias (kits, no formato de js/kits.js); nas Séries C
   e D, as camisas saem do escudo.
   ========================================================================== */

export const INITIAL_CLUBS_DATA = [
  // =========================================================================
  // SÉRIE A (20 clubes — Força 73 a 85)
  // =========================================================================
  {
    id: 0, name: 'Gávea FC', abbr: 'GAV', city: 'Rio de Janeiro/RJ', div: 0, str: 85,
    crest: { shape: 'modern', c1: '#dc2626', c2: '#111827', c3: '#f8fafc', pat: 'halves-h', symbol: 'mountain', symbolColor: '#f8fafc', textMode: 'top', borderColor: '#dc2626' },
    kits: {
      k1: { d: 'h', c: ['#dc2626', '#111827'], sh: ['#f8fafc'], w: 'm', col: '#f8fafc' },
      k2: { d: 'hb', c: ['#f8fafc', '#dc2626', '#111827'], sh: ['#111827'], sl: '#111827', col: '#dc2626' }
    }
  },
  {
    id: 1, name: 'Palmeiral EC', abbr: 'PLM', city: 'São Paulo/SP', div: 0, str: 84,
    crest: { shape: 'classic', c1: '#14532d', c2: '#f8fafc', c3: '#facc15', pat: 'border', symbol: 'tree', symbolColor: '#f8fafc', textMode: 'band', borderColor: '#facc15' },
    kits: {
      k1: { d: 's', c: ['#14532d'], sh: ['#f8fafc'], col: '#f8fafc' },
      k2: { d: 's', c: ['#f8fafc'], sh: ['#14532d'], col: '#15803d' }
    }
  },
  {
    id: 2, name: 'Constelação Mineira', abbr: 'CON', city: 'Belo Horizonte/MG', div: 0, str: 83,
    crest: { shape: 'pentagon', c1: '#2563eb', c2: '#f8fafc', c3: '#38bdf8', pat: 'chevron', symbol: 'star', symbolColor: '#f8fafc', textMode: 'band', borderColor: '#2563eb' },
    kits: {
      k1: { d: 's', c: ['#2563eb'], sh: ['#f8fafc'], col: '#f8fafc' },
      k2: { d: 's', c: ['#f8fafc'], sh: ['#2563eb'], col: '#2563eb' }
    }
  },
  {
    id: 3, name: 'Laranjeiras FC', abbr: 'LAR', city: 'Rio de Janeiro/RJ', div: 0, str: 82,
    crest: { shape: 'classic', c1: '#881337', c2: '#f8fafc', c3: '#15803d', pat: 'tricolor-v', symbol: 'tree', symbolColor: '#facc15', textMode: 'band', borderColor: '#881337' },
    kits: {
      k1: { d: 'v', c: ['#881337', '#15803d', '#f8fafc'], sh: ['#f8fafc'], w: 'l', fil: true, col: '#f8fafc' },
      k2: { d: 's', c: ['#f8fafc'], sh: ['#881337'], col: '#881337' }
    }
  },
  {
    id: 4, name: 'Todos os Santos', abbr: 'TOS', city: 'Salvador/BA', div: 0, str: 82,
    crest: { shape: 'round', c1: '#2563eb', c2: '#f8fafc', c3: '#dc2626', pat: 'tricolor-h', symbol: 'sun', symbolColor: '#facc15', textMode: 'band', borderColor: '#2563eb' },
    kits: {
      k1: { d: 'hb', c: ['#f8fafc', '#2563eb', '#dc2626'], sh: ['#2563eb'], sl: '#2563eb', col: '#2563eb' },
      k2: { d: 'v', c: ['#2563eb', '#dc2626', '#f8fafc'], sh: ['#f8fafc'], w: 'l', fil: true, col: '#2563eb' }
    }
  },
  {
    id: 5, name: 'Baixada Curitibana', abbr: 'BAX', city: 'Curitiba/PR', div: 0, str: 81,
    crest: { shape: 'pointed', c1: '#111827', c2: '#dc2626', c3: '#f8fafc', pat: 'sash', symbol: 'bolt', symbolColor: '#f8fafc', textMode: 'top', borderColor: '#111827' },
    kits: {
      k1: { d: 's', c: ['#dc2626'], sh: ['#111827'], col: '#111827' },
      k2: { d: 's', c: ['#f8fafc'], sh: ['#dc2626'], col: '#dc2626' }
    }
  },
  {
    id: 6, name: 'Praiano da Vila', abbr: 'PRV', city: 'Santos/SP', div: 0, str: 81,
    crest: { shape: 'round', c1: '#f8fafc', c2: '#111827', c3: '#94a3b8', pat: 'border', symbol: 'wave', symbolColor: '#111827', textMode: 'band', borderColor: '#111827' },
    kits: {
      k1: { d: 's', c: ['#f8fafc'], sh: ['#f8fafc'], col: '#f8fafc' },
      k2: { d: 'v', c: ['#f8fafc', '#111827'], sh: ['#111827'], w: 'm', col: '#111827' }
    }
  },
  {
    id: 7, name: 'Estância Paulista', abbr: 'EST', city: 'Bragança Paulista/SP', div: 0, str: 80,
    crest: { shape: 'shield', c1: '#f8fafc', c2: '#dc2626', c3: '#111827', pat: 'chevron', symbol: 'mountain', symbolColor: '#dc2626', textMode: 'band', borderColor: '#dc2626' },
    kits: {
      k1: { d: 's', c: ['#f8fafc'], sh: ['#f8fafc'], col: '#dc2626' },
      k2: { d: 's', c: ['#111827'], sh: ['#111827'], col: '#dc2626' }
    }
  },
  {
    id: 8, name: 'Caravela Carioca', abbr: 'CAR', city: 'Rio de Janeiro/RJ', div: 0, str: 80,
    crest: { shape: 'classic', c1: '#111827', c2: '#f8fafc', c3: '#dc2626', pat: 'halves-h', symbol: 'wave', symbolColor: '#dc2626', textMode: 'top', borderColor: '#111827' },
    kits: {
      k1: { d: 'db', c: ['#111827', '#f8fafc'], sh: ['#111827'], col: '#f8fafc' },
      k2: { d: 'db', c: ['#f8fafc', '#111827'], sh: ['#f8fafc'], col: '#111827' }
    }
  },
  {
    id: 9, name: 'Alvinegro Mineiro', abbr: 'ALV', city: 'Belo Horizonte/MG', div: 0, str: 79,
    crest: { shape: 'shield', c1: '#111827', c2: '#f8fafc', c3: '#111827', pat: 'stripes', symbol: 'mountain', symbolColor: '#facc15', textMode: 'top', borderColor: '#111827' },
    kits: {
      k1: { d: 'v', c: ['#111827', '#f8fafc'], sh: ['#111827'], w: 'l', col: '#f8fafc' },
      k2: { d: 's', c: ['#f8fafc'], sh: ['#f8fafc'], col: '#111827' }
    }
  },
  {
    id: 10, name: 'Morumbi FC', abbr: 'MOR', city: 'São Paulo/SP', div: 0, str: 79,
    crest: { shape: 'round', c1: '#dc2626', c2: '#f8fafc', c3: '#111827', pat: 'tricolor-h', symbol: 'mountain', symbolColor: '#111827', textMode: 'band', borderColor: '#dc2626' },
    kits: {
      k1: { d: 'hb', c: ['#f8fafc', '#dc2626', '#111827'], sh: ['#f8fafc'], sl: '#f8fafc', col: '#dc2626' },
      k2: { d: 'v', c: ['#dc2626', '#111827', '#f8fafc'], sh: ['#111827'], w: 'm', col: '#f8fafc' }
    }
  },
  {
    id: 11, name: 'Parque São Jorge', abbr: 'PSJ', city: 'São Paulo/SP', div: 0, str: 78,
    crest: { shape: 'shield', c1: '#f8fafc', c2: '#111827', c3: '#dc2626', pat: 'quarters', symbol: 'shield-mini', symbolColor: '#dc2626', textMode: 'band', borderColor: '#111827' },
    kits: {
      k1: { d: 's', c: ['#f8fafc'], sh: ['#111827'], col: '#111827' },
      k2: { d: 'v', c: ['#111827', '#f8fafc'], sh: ['#f8fafc'], w: 'f', col: '#f8fafc' }
    }
  },
  {
    id: 12, name: 'Alto da Glória', abbr: 'ADG', city: 'Curitiba/PR', div: 0, str: 77,
    crest: { shape: 'diamond', c1: '#f8fafc', c2: '#14532d', c3: '#f8fafc', pat: 'hoops', symbol: 'crown', symbolColor: '#ca8a04', textMode: 'band', borderColor: '#14532d' },
    kits: {
      k1: { d: 'hb', c: ['#f8fafc', '#14532d'], sh: ['#111827'], sl: '#f8fafc', col: '#14532d' },
      k2: { d: 'v', c: ['#14532d', '#14532d', '#f8fafc'], sh: ['#14532d'], w: 'm', fil: true, col: '#f8fafc' }
    }
  },
  {
    id: 13, name: 'Triunfo Baiano', abbr: 'TRI', city: 'Salvador/BA', div: 0, str: 77,
    crest: { shape: 'pointed', c1: '#dc2626', c2: '#111827', c3: '#f8fafc', pat: 'stripes', symbol: 'crown', symbolColor: '#facc15', textMode: 'top', borderColor: '#dc2626' },
    kits: {
      k1: { d: 'v', c: ['#dc2626', '#111827'], sh: ['#111827'], w: 'm', col: '#111827' },
      k2: { d: 's', c: ['#f8fafc'], sh: ['#f8fafc'], col: '#dc2626' }
    }
  },
  {
    id: 14, name: 'Girassol EC', abbr: 'GIR', city: 'Mirassol/SP', div: 0, str: 76,
    crest: { shape: 'round', c1: '#15803d', c2: '#facc15', c3: '#15803d', pat: 'solid', symbol: 'sun', symbolColor: '#facc15', textMode: 'clean', borderColor: '#facc15' },
    kits: {
      k1: { d: 's', c: ['#facc15'], sh: ['#facc15'], col: '#15803d' },
      k2: { d: 's', c: ['#f8fafc'], sh: ['#f8fafc'], col: '#15803d' }
    }
  },
  {
    id: 15, name: 'Azenha Gaúcha', abbr: 'AZG', city: 'Porto Alegre/RS', div: 0, str: 76,
    crest: { shape: 'shield', c1: '#38bdf8', c2: '#111827', c3: '#f8fafc', pat: 'halves', symbol: 'sun', symbolColor: '#f8fafc', textMode: 'band', borderColor: '#111827' },
    kits: {
      k1: { d: 'v', c: ['#2563eb', '#111827', '#f8fafc'], sh: ['#111827'], w: 'l', fil: true, sl: '#111827', col: '#f8fafc' },
      k2: { d: 'ck', c: ['#f8fafc', '#38bdf8'], sh: ['#f8fafc'], col: '#2563eb' }
    }
  },
  {
    id: 16, name: 'Horizonte Paulista', abbr: 'HPA', city: 'Novo Horizonte/SP', div: 0, str: 75,
    crest: { shape: 'pentagon', c1: '#facc15', c2: '#111827', c3: '#f8fafc', pat: 'halves-h', symbol: 'sun', symbolColor: '#ea580c', textMode: 'top', borderColor: '#111827' },
    kits: {
      k1: { d: 'v', c: ['#facc15', '#111827'], sh: ['#111827'], w: 'm', col: '#111827' },
      k2: { d: 's', c: ['#f8fafc'], sh: ['#f8fafc'], col: '#111827' }
    }
  },
  {
    id: 17, name: 'Mocidade Serrana', abbr: 'MOC', city: 'Caxias do Sul/RS', div: 0, str: 74,
    crest: { shape: 'modern', c1: '#15803d', c2: '#f8fafc', c3: '#15803d', pat: 'halves', symbol: 'mountain', symbolColor: '#14532d', textMode: 'band', borderColor: '#15803d' },
    kits: {
      k1: { d: 'v', c: ['#15803d', '#f8fafc'], sh: ['#f8fafc'], w: 'm', col: '#15803d' },
      k2: { d: 's', c: ['#f8fafc'], sh: ['#15803d'], col: '#15803d' }
    }
  },
  {
    id: 18, name: 'Vila Goiana', abbr: 'VGO', city: 'Goiânia/GO', div: 0, str: 74,
    crest: { shape: 'classic', c1: '#dc2626', c2: '#f8fafc', c3: '#facc15', pat: 'sash', symbol: 'star', symbolColor: '#facc15', textMode: 'band', borderColor: '#dc2626' },
    kits: {
      k1: { d: 's', c: ['#dc2626'], sh: ['#f8fafc'], col: '#f8fafc' },
      k2: { d: 's', c: ['#f8fafc'], sh: ['#dc2626'], col: '#dc2626' }
    }
  },
  {
    id: 19, name: 'Forte Cearense', abbr: 'FCE', city: 'Fortaleza/CE', div: 0, str: 73,
    crest: { shape: 'shield', c1: '#2563eb', c2: '#f8fafc', c3: '#dc2626', pat: 'tricolor-v', symbol: 'shield-mini', symbolColor: '#1e3a8a', textMode: 'top', borderColor: '#2563eb' },
    kits: {
      k1: { d: 'h', c: ['#dc2626', '#2563eb', '#f8fafc'], sh: ['#2563eb'], w: 'l', fil: true, col: '#f8fafc' },
      k2: { d: 's', c: ['#f8fafc'], sh: ['#dc2626'], col: '#2563eb' }
    }
  },

  // =========================================================================
  // SÉRIE B (20 clubes — Força 65 a 75)
  // =========================================================================
  {
    id: 20, name: 'Enseada Carioca', abbr: 'ENS', city: 'Rio de Janeiro/RJ', div: 1, str: 75,
    crest: { shape: 'round', c1: '#111827', c2: '#f8fafc', c3: '#94a3b8', pat: 'pinstripes', symbol: 'wave', symbolColor: '#f8fafc', textMode: 'band', borderColor: '#111827' },
    kits: {
      k1: { d: 'v', c: ['#111827', '#f8fafc'], sh: ['#111827'], w: 'm', col: '#f8fafc' },
      k2: { d: 's', c: ['#111827'], sh: ['#f8fafc'], col: '#f8fafc' }
    }
  },
  {
    id: 21, name: 'Beira-Rio Gaúcho', abbr: 'BRG', city: 'Porto Alegre/RS', div: 1, str: 74,
    crest: { shape: 'round', c1: '#dc2626', c2: '#f8fafc', c3: '#dc2626', pat: 'chevron', symbol: 'wave', symbolColor: '#f8fafc', textMode: 'band', borderColor: '#dc2626' },
    kits: {
      k1: { d: 's', c: ['#dc2626'], sh: ['#f8fafc'], col: '#f8fafc' },
      k2: { d: 's', c: ['#f8fafc'], sh: ['#dc2626'], col: '#dc2626' }
    }
  },
  {
    id: 22, name: 'Regatas Guajará', abbr: 'RGJ', city: 'Belém/PA', div: 1, str: 73,
    crest: { shape: 'pointed', c1: '#1e3a8a', c2: '#f8fafc', c3: '#38bdf8', pat: 'chevron', symbol: 'wave', symbolColor: '#38bdf8', textMode: 'top', borderColor: '#1e3a8a' },
    kits: {
      k1: { d: 's', c: ['#1e3a8a'], sh: ['#1e3a8a'], col: '#f8fafc' },
      k2: { d: 's', c: ['#f8fafc'], sh: ['#1e3a8a'], col: '#1e3a8a' }
    }
  },
  {
    id: 23, name: 'Oeste Catarinense', abbr: 'OCT', city: 'Chapecó/SC', div: 1, str: 73,
    crest: { shape: 'modern', c1: '#15803d', c2: '#f8fafc', c3: '#facc15', pat: 'chevron', symbol: 'tree', symbolColor: '#facc15', textMode: 'band', borderColor: '#15803d' },
    kits: {
      k1: { d: 's', c: ['#15803d'], sh: ['#15803d'], col: '#f8fafc' },
      k2: { d: 's', c: ['#f8fafc'], sh: ['#f8fafc'], col: '#15803d' }
    }
  },
  {
    id: 24, name: 'Carbonífera Catarinense', abbr: 'CBF', city: 'Criciúma/SC', div: 1, str: 72,
    crest: { shape: 'pentagon', c1: '#facc15', c2: '#111827', c3: '#f8fafc', pat: 'hoops', symbol: 'flame', symbolColor: '#ea580c', textMode: 'band', borderColor: '#111827' },
    kits: {
      k1: { d: 'h', c: ['#facc15', '#111827', '#f8fafc'], sh: ['#111827'], w: 'm', col: '#111827' },
      k2: { d: 's', c: ['#f8fafc'], sh: ['#f8fafc'], col: '#111827' }
    }
  },
  {
    id: 25, name: 'Campininha das Flores', abbr: 'CPF', city: 'Goiânia/GO', div: 1, str: 72,
    crest: { shape: 'shield', c1: '#dc2626', c2: '#111827', c3: '#f8fafc', pat: 'sash', symbol: 'sun', symbolColor: '#f8fafc', textMode: 'band', borderColor: '#dc2626' },
    kits: {
      k1: { d: 'db', c: ['#dc2626', '#111827'], sh: ['#dc2626'], col: '#111827' },
      k2: { d: 'd2', c: ['#f8fafc', '#dc2626', '#111827'], sh: ['#f8fafc'], col: '#dc2626' }
    }
  },
  {
    id: 26, name: 'Praia de Pajuçara', abbr: 'PAJ', city: 'Maceió/AL', div: 1, str: 71,
    crest: { shape: 'round', c1: '#f8fafc', c2: '#dc2626', c3: '#f8fafc', pat: 'halves-h', symbol: 'sun', symbolColor: '#ca8a04', textMode: 'top', borderColor: '#dc2626' },
    kits: {
      k1: { d: 'hb', c: ['#f8fafc', '#dc2626'], sh: ['#dc2626'], sl: '#f8fafc', col: '#dc2626' },
      k2: { d: 'hb', c: ['#dc2626', '#f8fafc'], sh: ['#f8fafc'], sl: '#dc2626', col: '#f8fafc' }
    }
  },
  {
    id: 27, name: 'Serrinha Esmeralda', abbr: 'SER', city: 'Goiânia/GO', div: 1, str: 71,
    crest: { shape: 'diamond', c1: '#15803d', c2: '#f8fafc', c3: '#15803d', pat: 'border', symbol: 'mountain', symbolColor: '#f8fafc', textMode: 'clean', borderColor: '#15803d' },
    kits: {
      k1: { d: 's', c: ['#15803d'], sh: ['#f8fafc'], col: '#f8fafc' },
      k2: { d: 's', c: ['#f8fafc'], sh: ['#15803d'], col: '#15803d' }
    }
  },
  {
    id: 28, name: 'Ilha do Retiro', abbr: 'ILH', city: 'Recife/PE', div: 1, str: 71,
    crest: { shape: 'pentagon', c1: '#111827', c2: '#facc15', c3: '#dc2626', pat: 'tricolor-h', symbol: 'tree', symbolColor: '#facc15', textMode: 'band', borderColor: '#facc15' },
    kits: {
      k1: { d: 'h', c: ['#dc2626', '#111827'], sh: ['#111827'], w: 'm', col: '#facc15' },
      k2: { d: 's', c: ['#ca8a04'], sh: ['#dc2626'], sl: '#111827', col: '#111827' }
    }
  },
  {
    id: 29, name: 'Vila Oficinas', abbr: 'OFI', city: 'Ponta Grossa/PR', div: 1, str: 70,
    crest: { shape: 'modern', c1: '#111827', c2: '#f8fafc', c3: '#111827', pat: 'stripes', symbol: 'bolt', symbolColor: '#facc15', textMode: 'top', borderColor: '#111827' },
    kits: {
      k1: { d: 'v', c: ['#111827', '#f8fafc'], sh: ['#111827'], w: 'l', col: '#111827' },
      k2: { d: 's', c: ['#f8fafc'], sh: ['#f8fafc'], col: '#111827' }
    }
  },
  {
    id: 30, name: 'Vila Euclides', abbr: 'VEU', city: 'São Bernardo do Campo/SP', div: 1, str: 70,
    crest: { shape: 'classic', c1: '#facc15', c2: '#111827', c3: '#f8fafc', pat: 'sash-rev', symbol: 'star', symbolColor: '#f8fafc', textMode: 'band', borderColor: '#111827' },
    kits: {
      k1: { d: 's', c: ['#facc15'], sh: ['#111827'], col: '#111827' },
      k2: { d: 's', c: ['#f8fafc'], sh: ['#f8fafc'], col: '#facc15' }
    }
  },
  {
    id: 31, name: 'Vila Tibério', abbr: 'TIB', city: 'Ribeirão Preto/SP', div: 1, str: 69,
    crest: { shape: 'pointed', c1: '#dc2626', c2: '#f8fafc', c3: '#111827', pat: 'tricolor-v', symbol: 'sun', symbolColor: '#ca8a04', textMode: 'band', borderColor: '#dc2626' },
    kits: {
      k1: { d: 'hb', c: ['#f8fafc', '#111827', '#dc2626'], sh: ['#f8fafc'], col: '#111827' },
      k2: { d: 'v', c: ['#dc2626', '#111827', '#f8fafc'], sh: ['#111827'], w: 'l', fil: true, col: '#f8fafc' }
    }
  },
  {
    id: 32, name: 'Campo das Vertentes', abbr: 'CVT', city: 'São João del-Rei/MG', div: 1, str: 69,
    crest: { shape: 'shield', c1: '#f8fafc', c2: '#111827', c3: '#94a3b8', pat: 'saltire', symbol: 'mountain', symbolColor: '#111827', textMode: 'band', borderColor: '#111827' },
    kits: {
      k1: { d: 'v', c: ['#f8fafc', '#111827'], sh: ['#111827'], w: 'm', col: '#111827' },
      k2: { d: 's', c: ['#f8fafc'], sh: ['#f8fafc'], col: '#111827' }
    }
  },
  {
    id: 33, name: 'Dourado Pantaneiro', abbr: 'DOP', city: 'Cuiabá/MT', div: 1, str: 69,
    crest: { shape: 'round', c1: '#facc15', c2: '#15803d', c3: '#f8fafc', pat: 'hoops', symbol: 'wave', symbolColor: '#f8fafc', textMode: 'top', borderColor: '#15803d' },
    kits: {
      k1: { d: 'h', c: ['#facc15', '#15803d'], sh: ['#15803d'], w: 'f', col: '#15803d' },
      k2: { d: 's', c: ['#f8fafc'], sh: ['#f8fafc'], col: '#15803d' }
    }
  },
  {
    id: 34, name: 'Remadores do Recife', abbr: 'REM', city: 'Recife/PE', div: 1, str: 68,
    crest: { shape: 'diamond', c1: '#dc2626', c2: '#f8fafc', c3: '#dc2626', pat: 'stripes', symbol: 'anchor', symbolColor: '#facc15', textMode: 'band', borderColor: '#dc2626' },
    kits: {
      k1: { d: 'v', c: ['#dc2626', '#f8fafc'], sh: ['#f8fafc'], w: 'm', sl: '#dc2626', col: '#f8fafc' },
      k2: { d: 's', c: ['#f8fafc'], sh: ['#dc2626'], col: '#dc2626' }
    }
  },
  {
    id: 35, name: 'Porangabuçu EC', abbr: 'POR', city: 'Fortaleza/CE', div: 1, str: 68,
    crest: { shape: 'classic', c1: '#111827', c2: '#f8fafc', c3: '#111827', pat: 'quarters', symbol: 'sun', symbolColor: '#facc15', textMode: 'band', borderColor: '#111827' },
    kits: {
      k1: { d: 'v', c: ['#111827', '#f8fafc'], sh: ['#111827'], w: 'm', col: '#111827' },
      k2: { d: 's', c: ['#f8fafc'], sh: ['#f8fafc'], col: '#111827' }
    }
  },
  {
    id: 36, name: 'Cidade Canção', abbr: 'CCA', city: 'Maringá/PR', div: 1, str: 67,
    crest: { shape: 'pentagon', c1: '#15803d', c2: '#111827', c3: '#f8fafc', pat: 'stripes', symbol: 'star', symbolColor: '#f8fafc', textMode: 'top', borderColor: '#15803d' },
    kits: {
      k1: { d: 'v', c: ['#15803d', '#111827'], sh: ['#111827'], w: 'm', sl: '#111827', col: '#15803d' },
      k2: { d: 'hb', c: ['#f8fafc', '#15803d', '#111827'], sh: ['#f8fafc'], col: '#15803d' }
    }
  },
  {
    id: 37, name: 'Estação Araraquara', abbr: 'EAR', city: 'Araraquara/SP', div: 1, str: 67,
    crest: { shape: 'round', c1: '#881337', c2: '#f8fafc', c3: '#881337', pat: 'cross', symbol: 'bolt', symbolColor: '#facc15', textMode: 'band', borderColor: '#881337' },
    kits: {
      k1: { d: 's', c: ['#881337'], sh: ['#f8fafc'], col: '#f8fafc' },
      k2: { d: 's', c: ['#f8fafc'], sh: ['#881337'], col: '#881337' }
    }
  },
  {
    id: 38, name: 'Coral Pernambucano', abbr: 'COR', city: 'Recife/PE', div: 1, str: 66,
    crest: { shape: 'modern', c1: '#111827', c2: '#f8fafc', c3: '#dc2626', pat: 'tricolor-h', symbol: 'flame', symbolColor: '#dc2626', textMode: 'band', borderColor: '#111827' },
    kits: {
      k1: { d: 'h', c: ['#111827', '#f8fafc', '#dc2626'], sh: ['#111827'], w: 'm', col: '#111827' },
      k2: { d: 'hb', c: ['#f8fafc', '#111827', '#dc2626'], sh: ['#f8fafc'], col: '#111827' }
    }
  },
  {
    id: 39, name: 'Citrícola Limeira', abbr: 'CTL', city: 'Limeira/SP', div: 1, str: 65,
    crest: { shape: 'round', c1: '#f8fafc', c2: '#111827', c3: '#ea580c', pat: 'halves', symbol: 'sun', symbolColor: '#ea580c', textMode: 'band', borderColor: '#ea580c' },
    kits: {
      k1: { d: 'v', c: ['#111827', '#f8fafc'], sh: ['#111827'], w: 'm', sl: '#111827', col: '#f8fafc' },
      k2: { d: 's', c: ['#f8fafc'], sh: ['#f8fafc'], col: '#111827' }
    }
  },

  // =========================================================================
  // SÉRIE C (20 clubes — Força 57 a 66)
  // =========================================================================
  {
    id: 40, name: 'Andorinhas de Campinas', abbr: 'AND', city: 'Campinas/SP', div: 2, str: 66,
    crest: { shape: 'classic', c1: '#38bdf8', c2: '#f8fafc', c3: '#1e3a8a', pat: 'chevron', symbol: 'wings', symbolColor: '#1e3a8a', textMode: 'band', borderColor: '#1e3a8a' }
  },
  {
    id: 41, name: 'Paraibuna Mineiro', abbr: 'PBN', city: 'Juiz de Fora/MG', div: 2, str: 65,
    crest: { shape: 'shield', c1: '#ea580c', c2: '#111827', c3: '#f8fafc', pat: 'halves', symbol: 'wave', symbolColor: '#f8fafc', textMode: 'band', borderColor: '#111827' }
  },
  {
    id: 42, name: 'Vale dos Vinhedos', abbr: 'VIN', city: 'Bento Gonçalves/RS', div: 2, str: 64,
    crest: { shape: 'pentagon', c1: '#7c3aed', c2: '#f8fafc', c3: '#15803d', pat: 'border', symbol: 'tree', symbolColor: '#f8fafc', textMode: 'band', borderColor: '#facc15' }
  },
  {
    id: 43, name: 'Vila Germânica', abbr: 'VGE', city: 'Blumenau/SC', div: 2, str: 64,
    crest: { shape: 'modern', c1: '#111827', c2: '#facc15', c3: '#dc2626', pat: 'sash', symbol: 'crown', symbolColor: '#facc15', textMode: 'band', borderColor: '#facc15' }
  },
  {
    id: 44, name: 'Encontro das Águas', abbr: 'EDA', city: 'Manaus/AM', div: 2, str: 63,
    crest: { shape: 'round', c1: '#111827', c2: '#ca8a04', c3: '#f8fafc', pat: 'halves', symbol: 'wave', symbolColor: '#f8fafc', textMode: 'clean', borderColor: '#111827' }
  },
  {
    id: 45, name: 'Forjas do Paraíba', abbr: 'FPB', city: 'Volta Redonda/RJ', div: 2, str: 63,
    crest: { shape: 'pointed', c1: '#94a3b8', c2: '#111827', c3: '#ea580c', pat: 'hoops', symbol: 'flame', symbolColor: '#ea580c', textMode: 'top', borderColor: '#f8fafc' }
  },
  {
    id: 46, name: 'Ipê do Planalto', abbr: 'IPE', city: 'Brasília/DF', div: 2, str: 63,
    crest: { shape: 'round', c1: '#1e3a8a', c2: '#facc15', c3: '#f8fafc', pat: 'solid', symbol: 'tree', symbolColor: '#facc15', textMode: 'clean', borderColor: '#facc15' }
  },
  {
    id: 47, name: 'Cidade Morena', abbr: 'CMO', city: 'Campo Grande/MS', div: 2, str: 62,
    crest: { shape: 'shield', c1: '#881337', c2: '#facc15', c3: '#881337', pat: 'tricolor-v', symbol: 'sun', symbolColor: '#f8fafc', textMode: 'band', borderColor: '#facc15' }
  },
  {
    id: 48, name: 'Portal do Cerrado', abbr: 'PDC', city: 'Uberlândia/MG', div: 2, str: 62,
    crest: { shape: 'classic', c1: '#ea580c', c2: '#14532d', c3: '#f8fafc', pat: 'halves-h', symbol: 'sun', symbolColor: '#facc15', textMode: 'top', borderColor: '#14532d' }
  },
  {
    id: 49, name: 'Três Fronteiras', abbr: 'TFR', city: 'Foz do Iguaçu/PR', div: 2, str: 62,
    crest: { shape: 'diamond', c1: '#38bdf8', c2: '#f8fafc', c3: '#15803d', pat: 'tricolor-h', symbol: 'shield-mini', symbolColor: '#1e3a8a', textMode: 'band', borderColor: '#15803d' }
  },
  {
    id: 50, name: 'Penedo Capixaba', abbr: 'PEN', city: 'Vitória/ES', div: 2, str: 61,
    crest: { shape: 'pentagon', c1: '#38bdf8', c2: '#f8fafc', c3: '#ec4899', pat: 'chevron', symbol: 'mountain', symbolColor: '#f8fafc', textMode: 'band', borderColor: '#38bdf8' }
  },
  {
    id: 51, name: 'Azulejo Maranhense', abbr: 'AZU', city: 'São Luís/MA', div: 2, str: 61,
    crest: { shape: 'modern', c1: '#f8fafc', c2: '#2563eb', c3: '#f8fafc', pat: 'quarters', symbol: 'star', symbolColor: '#facc15', textMode: 'band', borderColor: '#2563eb' }
  },
  {
    id: 52, name: 'Dunas do Potengi', abbr: 'DUN', city: 'Natal/RN', div: 2, str: 60,
    crest: { shape: 'round', c1: '#ca8a04', c2: '#f8fafc', c3: '#1e3a8a', pat: 'halves-h', symbol: 'mountain', symbolColor: '#facc15', textMode: 'top', borderColor: '#1e3a8a' }
  },
  {
    id: 53, name: 'Engenho da Colina', abbr: 'ENG', city: 'Piracicaba/SP', div: 2, str: 60,
    crest: { shape: 'shield', c1: '#14532d', c2: '#f8fafc', c3: '#facc15', pat: 'pinstripes', symbol: 'mountain', symbolColor: '#facc15', textMode: 'band', borderColor: '#14532d' }
  },
  {
    id: 54, name: 'Chapada do Araripe', abbr: 'ARA', city: 'Juazeiro do Norte/CE', div: 2, str: 60,
    crest: { shape: 'pointed', c1: '#ca8a04', c2: '#15803d', c3: '#f8fafc', pat: 'sash', symbol: 'sun', symbolColor: '#facc15', textMode: 'band', borderColor: '#15803d' }
  },
  {
    id: 55, name: 'Feira do Sertão', abbr: 'FES', city: 'Feira de Santana/BA', div: 2, str: 59,
    crest: { shape: 'classic', c1: '#dc2626', c2: '#facc15', c3: '#f8fafc', pat: 'saltire', symbol: 'sun', symbolColor: '#f8fafc', textMode: 'band', borderColor: '#facc15' }
  },
  {
    id: 56, name: 'Farol do Cabo Branco', abbr: 'FCB', city: 'João Pessoa/PB', div: 2, str: 59,
    crest: { shape: 'shield', c1: '#f8fafc', c2: '#dc2626', c3: '#facc15', pat: 'hoops', symbol: 'bolt', symbolColor: '#facc15', textMode: 'band', borderColor: '#dc2626' }
  },
  {
    id: 57, name: 'Alto do Moura', abbr: 'MOU', city: 'Caruaru/PE', div: 2, str: 58,
    crest: { shape: 'round', c1: '#ea580c', c2: '#f8fafc', c3: '#111827', pat: 'border', symbol: 'flame', symbolColor: '#f8fafc', textMode: 'band', borderColor: '#111827' }
  },
  {
    id: 58, name: 'Alter do Chão', abbr: 'ATC', city: 'Santarém/PA', div: 2, str: 58,
    crest: { shape: 'diamond', c1: '#38bdf8', c2: '#15803d', c3: '#f8fafc', pat: 'halves-h', symbol: 'wave', symbolColor: '#f8fafc', textMode: 'band', borderColor: '#15803d' }
  },
  {
    id: 59, name: 'Algodoeira Rondonópolis', abbr: 'ALG', city: 'Rondonópolis/MT', div: 2, str: 57,
    crest: { shape: 'modern', c1: '#15803d', c2: '#f8fafc', c3: '#15803d', pat: 'cross', symbol: 'tree', symbolColor: '#facc15', textMode: 'top', borderColor: '#15803d' }
  },

  // =========================================================================
  // SÉRIE D (20 clubes — Força 48 a 57)
  // =========================================================================
  {
    id: 60, name: 'Tropeiros de Sorocaba', abbr: 'TRO', city: 'Sorocaba/SP', div: 3, str: 57,
    crest: { shape: 'shield', c1: '#881337', c2: '#ca8a04', c3: '#f8fafc', pat: 'sash-rev', symbol: 'star', symbolColor: '#f8fafc', textMode: 'band', borderColor: '#881337' }
  },
  {
    id: 61, name: 'Cafezal Londrinense', abbr: 'CAF', city: 'Londrina/PR', div: 3, str: 56,
    crest: { shape: 'classic', c1: '#dc2626', c2: '#15803d', c3: '#f8fafc', pat: 'halves', symbol: 'tree', symbolColor: '#f8fafc', textMode: 'band', borderColor: '#dc2626' }
  },
  {
    id: 62, name: 'Cidade das Flores', abbr: 'CDF', city: 'Joinville/SC', div: 3, str: 56,
    crest: { shape: 'round', c1: '#ec4899', c2: '#f8fafc', c3: '#15803d', pat: 'chevron', symbol: 'sun', symbolColor: '#facc15', textMode: 'band', borderColor: '#15803d' }
  },
  {
    id: 63, name: 'Planície Goitacá', abbr: 'PGO', city: 'Campos dos Goytacazes/RJ', div: 3, str: 55,
    crest: { shape: 'pointed', c1: '#7c3aed', c2: '#f8fafc', c3: '#facc15', pat: 'halves-h', symbol: 'sun', symbolColor: '#facc15', textMode: 'top', borderColor: '#7c3aed' }
  },
  {
    id: 64, name: 'Serra da Borborema', abbr: 'BOR', city: 'Campina Grande/PB', div: 3, str: 55,
    crest: { shape: 'pentagon', c1: '#111827', c2: '#dc2626', c3: '#111827', pat: 'tricolor-v', symbol: 'mountain', symbolColor: '#f8fafc', textMode: 'band', borderColor: '#f8fafc' }
  },
  {
    id: 65, name: 'Grande Sertão', abbr: 'GSE', city: 'Montes Claros/MG', div: 3, str: 54,
    crest: { shape: 'modern', c1: '#ea580c', c2: '#facc15', c3: '#111827', pat: 'hoops', symbol: 'sun', symbolColor: '#f8fafc', textMode: 'band', borderColor: '#111827' }
  },
  {
    id: 66, name: 'Lagoa dos Patos', abbr: 'LDP', city: 'Rio Grande/RS', div: 3, str: 54,
    crest: { shape: 'shield', c1: '#facc15', c2: '#15803d', c3: '#dc2626', pat: 'halves-h', symbol: 'wave', symbolColor: '#f8fafc', textMode: 'top', borderColor: '#f8fafc' }
  },
  {
    id: 67, name: 'Alta Paulista', abbr: 'ALP', city: 'Marília/SP', div: 3, str: 54,
    crest: { shape: 'round', c1: '#38bdf8', c2: '#f8fafc', c3: '#111827', pat: 'tricolor-h', symbol: 'ball', symbolColor: '#f8fafc', textMode: 'band', borderColor: '#111827' }
  },
  {
    id: 68, name: 'Veredas de Anápolis', abbr: 'VER', city: 'Anápolis/GO', div: 3, str: 53,
    crest: { shape: 'diamond', c1: '#15803d', c2: '#facc15', c3: '#f8fafc', pat: 'border', symbol: 'tree', symbolColor: '#facc15', textMode: 'clean', borderColor: '#facc15' }
  },
  {
    id: 69, name: 'Mestre Álvaro', abbr: 'MAL', city: 'Serra/ES', div: 3, str: 53,
    crest: { shape: 'classic', c1: '#1e3a8a', c2: '#38bdf8', c3: '#f8fafc', pat: 'solid', symbol: 'mountain', symbolColor: '#38bdf8', textMode: 'band', borderColor: '#38bdf8' }
  },
  {
    id: 70, name: 'Costa do Cacau', abbr: 'CAU', city: 'Ilhéus/BA', div: 3, str: 53,
    crest: { shape: 'shield', c1: '#ca8a04', c2: '#881337', c3: '#f8fafc', pat: 'stripes', symbol: 'tree', symbolColor: '#15803d', textMode: 'top', borderColor: '#881337' }
  },
  {
    id: 71, name: 'Velho Chico', abbr: 'VCH', city: 'Petrolina/PE', div: 3, str: 52,
    crest: { shape: 'round', c1: '#38bdf8', c2: '#facc15', c3: '#f8fafc', pat: 'sash', symbol: 'wave', symbolColor: '#f8fafc', textMode: 'band', borderColor: '#38bdf8' }
  },
  {
    id: 72, name: 'Salinas de Mossoró', abbr: 'SAL', city: 'Mossoró/RN', div: 3, str: 52,
    crest: { shape: 'pointed', c1: '#f8fafc', c2: '#38bdf8', c3: '#1e3a8a', pat: 'pinstripes', symbol: 'crown', symbolColor: '#1e3a8a', textMode: 'top', borderColor: '#1e3a8a' }
  },
  {
    id: 73, name: 'Ponte do Imperador', abbr: 'PIM', city: 'Aracaju/SE', div: 3, str: 52,
    crest: { shape: 'pentagon', c1: '#2563eb', c2: '#facc15', c3: '#f8fafc', pat: 'cross', symbol: 'crown', symbolColor: '#facc15', textMode: 'band', borderColor: '#facc15' }
  },
  {
    id: 74, name: 'Delta do Parnaíba', abbr: 'DPA', city: 'Parnaíba/PI', div: 3, str: 51,
    crest: { shape: 'modern', c1: '#2563eb', c2: '#15803d', c3: '#f8fafc', pat: 'halves', symbol: 'wave', symbolColor: '#facc15', textMode: 'band', borderColor: '#2563eb' }
  },
  {
    id: 75, name: 'Jalapão Dourado', abbr: 'JAL', city: 'Palmas/TO', div: 3, str: 51,
    crest: { shape: 'round', c1: '#facc15', c2: '#ea580c', c3: '#f8fafc', pat: 'border', symbol: 'sun', symbolColor: '#f8fafc', textMode: 'band', borderColor: '#ea580c' }
  },
  {
    id: 76, name: 'Madeira-Mamoré', abbr: 'MMA', city: 'Porto Velho/RO', div: 3, str: 50,
    crest: { shape: 'shield', c1: '#14532d', c2: '#facc15', c3: '#1e3a8a', pat: 'tricolor-h', symbol: 'bolt', symbolColor: '#f8fafc', textMode: 'band', borderColor: '#facc15' }
  },
  {
    id: 77, name: 'Seringal Acreano', abbr: 'SEA', city: 'Rio Branco/AC', div: 3, str: 50,
    crest: { shape: 'classic', c1: '#15803d', c2: '#dc2626', c3: '#f8fafc', pat: 'stripes', symbol: 'tree', symbolColor: '#f8fafc', textMode: 'band', borderColor: '#facc15' }
  },
  {
    id: 78, name: 'Lavrado de Roraima', abbr: 'LAV', city: 'Boa Vista/RR', div: 3, str: 49,
    crest: { shape: 'pentagon', c1: '#38bdf8', c2: '#f8fafc', c3: '#15803d', pat: 'saltire', symbol: 'mountain', symbolColor: '#facc15', textMode: 'band', borderColor: '#15803d' }
  },
  {
    id: 79, name: 'Marco Zero', abbr: 'MZE', city: 'Macapá/AP', div: 3, str: 48,
    crest: { shape: 'diamond', c1: '#1e3a8a', c2: '#facc15', c3: '#f8fafc', pat: 'halves-h', symbol: 'sun', symbolColor: '#facc15', textMode: 'band', borderColor: '#1e3a8a' }
  }
];

export const SCORER_NAMES = [
  'Gabriel', 'Lucas', 'Matheus', 'Pedro', 'Rafael', 'Bruno', 'Felipe', 'Gustavo',
  'Thiago', 'Vinícius', 'Caio', 'Diego', 'Danilo', 'Igor', 'Léo', 'Murilo',
  'Renan', 'Rodrigo', 'Vitor', 'Yuri', 'Juninho', 'Dudu', 'Beto', 'Zé Carlos',
  'Paulinho', 'Neto', 'Talles', 'Kauã', 'Breno', 'Ruan', 'Erick', 'Samuel'
];