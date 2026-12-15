import { SikkimCluster } from '../types/property';

export const SIKKIM_CLUSTERS: SikkimCluster[] = [
  {
    id: 'east-sikkim',
    name: 'East Sikkim',
    tagline: 'Capital heritage lanes, college hubs & mountain workation studios',
    localities: [
      'Gangtok (MG Marg)',
      'Gangtok (Deorali)',
      'Gangtok (Tadong)',
      'Gangtok (Vajra)',
      'Ranka (Gangtok)',
      'Ranipool',
      'Pakyong',
      'Rangpo',
      'Majitar',
    ],
    elevationRange: '1,000 – 5,800 ft',
    permitRequired: false,
    transitGateway: 'Pakyong Airport (45 min) · Siliguri NJP (4 hrs via NH10)',
  },
  {
    id: 'west-sikkim',
    name: 'West Sikkim',
    tagline: 'Unobstructed Kanchenjunga sunrises & cardamom-forest stone farmhouses',
    localities: ['Pelling', 'Geyzing', 'Dentam', 'Uttarey'],
    elevationRange: '4,800 – 7,200 ft',
    permitRequired: false,
    transitGateway: 'Siliguri / Bagdogra (5 hrs via Jorethang) · Gangtok (4.5 hrs)',
  },
  {
    id: 'south-sikkim',
    name: 'South Sikkim',
    tagline: 'Organic tea estates, serene monastery slopes & year-round mild sun',
    localities: ['Namchi', 'Ravangla', 'Jorethang', 'Temi Tea Estate'],
    elevationRange: '2,200 – 7,000 ft',
    permitRequired: false,
    transitGateway: 'NJP / Bagdogra (3.5 – 4 hrs) · Gangtok (2.5 hrs)',
  },
  {
    id: 'north-sikkim',
    name: 'North Sikkim',
    tagline: 'Glacial river valleys, alpine timber lodges & high-altitude serenity',
    localities: ['Mangan', 'Lachen', 'Lachung'],
    elevationRange: '3,950 – 8,900 ft',
    permitRequired: true,
    permitSummary:
      'Protected Area Permit (PAP) / Inner Line Permit required for Lachen & Lachung beyond Mangan. Carry 2 passport photos and Govt Photo ID; local hosts coordinate Sikkim Tourism check-post clearance 24 hrs ahead.',
    transitGateway: 'Gangtok Vajra Stand (4 – 6 hrs mountain drive via Mangan)',
  },
  {
    id: 'foothills-transit',
    name: 'Foothills & Darjeeling',
    tagline: 'Heritage hill flats, misty estates & rail/air gateway corridors',
    localities: ['Darjeeling', 'Kalimpong', 'Kurseong', 'Siliguri (NJP/Bagdogra)'],
    elevationRange: '400 – 6,700 ft',
    permitRequired: false,
    transitGateway: 'Bagdogra Airport (IXB) & New Jalpaiguri (NJP) Railhead',
  },
];

export const CLUSTER_MAP = Object.fromEntries(
  SIKKIM_CLUSTERS.map((c) => [c.id, c])
);
