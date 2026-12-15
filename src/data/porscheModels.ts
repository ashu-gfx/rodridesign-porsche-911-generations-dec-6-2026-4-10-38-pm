export type PorscheGenerationId = 'f-series' | 'g-series' | '964' | '993' | '996';

export type WheelStyle = 'fuchs' | 'fuchs-deep' | 'cup1' | 'turbo-twist' | 'gt3';
export type WingStyle = 'none' | 'ducktail-lip' | 'retractable' | 'whale-tail' | 'gt3-wing';
export type BumperStyle = 'chrome' | 'accordion' | 'integrated-964' | 'turbo-993' | 'aero-996';

export interface PorscheSpec {
  id: PorscheGenerationId;
  buttonLabel: string;
  title: string;
  years: string;
  tagline: string;
  power: string;
  acceleration: string;
  accelerationSub: string;
  topSpeed: string;
  backdropImage: string;
  backdropPosition: string;
  paintColor: string;
  paintMetalness: number;
  paintRoughness: number;
  clearcoat: number;
  trimStyle: 'chrome' | 'black';
  wheelStyle: WheelStyle;
  wingStyle: WingStyle;
  bumperStyle: BumperStyle;
  caliperColor: string;
  wideRear: number;
  noseDrop: number;
  headlightStyle: 'upright-round' | 'raked-round' | 'swept-996';
  tailBar: boolean;
}

export const PORSCHE_MODELS: PorscheSpec[] = [
  {
    id: 'f-series',
    buttonLabel: '911 (1964-73)',
    title: 'Porsche 911 F Series',
    years: '(1969-1973)',
    tagline: 'The first definition of the pure driving experience',
    power: '96kW/130 PS',
    acceleration: '9.1 secs',
    accelerationSub: 'Acceleration 0-60 mph\n(0-100 km/h)',
    topSpeed: '210 km/h',
    backdropImage: '/src/assets/images/bg_911_f_series_1796552704452.jpg',
    backdropPosition: 'center 38%',
    paintColor: '#c9121b', // Guards Red / Signal Red
    paintMetalness: 0.12,
    paintRoughness: 0.22,
    clearcoat: 0.95,
    trimStyle: 'chrome',
    wheelStyle: 'fuchs',
    wingStyle: 'none',
    bumperStyle: 'chrome',
    caliperColor: '#3a3a3d',
    wideRear: 1.0,
    noseDrop: 0.0,
    headlightStyle: 'upright-round',
    tailBar: false,
  },
  {
    id: 'g-series',
    buttonLabel: '911 (1974-89)',
    title: 'Porsche 911 G Series',
    years: '(1974-1989)',
    tagline: 'Impact-bumper evolution and turbocharged legend',
    power: '170 kW/231 PS',
    acceleration: '6.1 secs',
    accelerationSub: 'Acceleration 0-60 mph\n(0-100 km/h)',
    topSpeed: '245 km/h',
    backdropImage: '/src/assets/images/bg_911_g_series_1796552704705.jpg',
    backdropPosition: 'center 42%',
    paintColor: '#27435c', // Prussian / Iris Blue Metallic
    paintMetalness: 0.45,
    paintRoughness: 0.2,
    clearcoat: 1.0,
    trimStyle: 'black',
    wheelStyle: 'fuchs-deep',
    wingStyle: 'ducktail-lip',
    bumperStyle: 'accordion',
    caliperColor: '#1f1f22',
    wideRear: 1.04,
    noseDrop: 0.01,
    headlightStyle: 'upright-round',
    tailBar: true,
  },
  {
    id: '964',
    buttonLabel: '964 (1989-94)',
    title: 'Porsche 911 (964)',
    years: '(1989-1994)',
    tagline: 'The Golden Era',
    power: '191 kW/ 260 PS',
    acceleration: '5.3 secs',
    accelerationSub: 'Acceleration 0-60 mph\n(0-100 km/h)',
    topSpeed: '262 km/h',
    backdropImage: '/src/assets/images/bg_911_964_1796552704738.jpg',
    backdropPosition: 'center 45%',
    paintColor: '#f0eee8', // Grand Prix White
    paintMetalness: 0.08,
    paintRoughness: 0.18,
    clearcoat: 1.0,
    trimStyle: 'black',
    wheelStyle: 'cup1',
    wingStyle: 'retractable',
    bumperStyle: 'integrated-964',
    caliperColor: '#1e1e21',
    wideRear: 1.06,
    noseDrop: 0.02,
    headlightStyle: 'upright-round',
    tailBar: true,
  },
  {
    id: '993',
    buttonLabel: '993 (1994-98)',
    title: 'Porsche 911 (993)',
    years: '(1994-1998)',
    tagline: 'The end of the air-cooled legend',
    power: '330 kW/450 PS',
    acceleration: '3.6 secs',
    accelerationSub: 'Acceleration 0-60 mph\n(0-100 km/h)',
    topSpeed: '297 km/h',
    backdropImage: '/src/assets/images/bg_911_993_1796552704958.jpg',
    backdropPosition: 'center 44%',
    paintColor: '#bfc5cc', // Polar Silver Metallic
    paintMetalness: 0.78,
    paintRoughness: 0.22,
    clearcoat: 1.0,
    trimStyle: 'black',
    wheelStyle: 'turbo-twist',
    wingStyle: 'whale-tail',
    bumperStyle: 'turbo-993',
    caliperColor: '#c4161c',
    wideRear: 1.12,
    noseDrop: 0.045,
    headlightStyle: 'raked-round',
    tailBar: true,
  },
  {
    id: '996',
    buttonLabel: '996 (1998-04)',
    title: 'Porsche 911 (996)',
    years: '(1998-2004)',
    tagline: 'A bold shift to fresh water',
    power: '280 kW/380 PS',
    acceleration: '4.3 secs',
    accelerationSub: 'Acceleration 0-60 mph\n(0-100 km/h)',
    topSpeed: '305 km/h',
    backdropImage: '/src/assets/images/bg_911_996_1796552705581.jpg',
    backdropPosition: 'center 46%',
    paintColor: '#eab314', // Speed Yellow
    paintMetalness: 0.14,
    paintRoughness: 0.18,
    clearcoat: 1.0,
    trimStyle: 'black',
    wheelStyle: 'gt3',
    wingStyle: 'gt3-wing',
    bumperStyle: 'aero-996',
    caliperColor: '#c9141a',
    wideRear: 1.1,
    noseDrop: 0.06,
    headlightStyle: 'swept-996',
    tailBar: false,
  },
];
