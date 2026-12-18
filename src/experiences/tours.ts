import type { CityEngine } from '@/ui/engine-api';
import { prefersReducedMotion } from '@/ui/dom';

export interface TourWaypoint {
  lat: number;
  lon: number;
  alt: number;
  hdg?: number;
  pitch?: number;
  caption: string;
}

export interface CityTour {
  id: string;
  name: string;
  summary: string;
  waypoints: TourWaypoint[];
}

export const TOURS: CityTour[] = [
  {
    id: 'garden-city',
    name: 'Garden City',
    summary: 'Parks and tree cover from Cubbon to Lalbagh.',
    waypoints: [
      { lat: 12.9796, lon: 77.5907, alt: 900, caption: 'Vidhana Soudha anchors the civic core.' },
      { lat: 12.976, lon: 77.5927, alt: 520, caption: 'Cubbon Park — a mapped green lung in the centre.' },
      { lat: 12.9507, lon: 77.5848, alt: 640, caption: 'Lalbagh Botanical Garden and its lake.' },
    ],
  },
  {
    id: 'tech-corridor',
    name: 'Technology Corridor',
    summary: 'From MG Road toward Whitefield and Electronic City.',
    waypoints: [
      { lat: 12.9752, lon: 77.6063, alt: 700, caption: 'MG Road and the eastern commercial spine.' },
      { lat: 12.9784, lon: 77.6408, alt: 780, caption: 'Indiranagar — 100 Feet Road fabric.' },
      { lat: 12.9698, lon: 77.7499, alt: 1100, caption: 'Whitefield technology parks on the eastern edge.' },
      { lat: 12.845, lon: 77.663, alt: 1200, caption: 'Electronic City along the Hosur corridor.' },
    ],
  },
  {
    id: 'metro',
    name: 'Metro Bengaluru',
    summary: 'Namma Metro interchanges and corridors.',
    waypoints: [
      { lat: 12.9756, lon: 77.5728, alt: 620, caption: 'Majestic interchange — Purple meets Green.' },
      { lat: 12.981, lon: 77.597, alt: 560, caption: 'Cubbon Park station on the Purple Line.' },
      { lat: 12.946, lon: 77.58, alt: 580, caption: 'Lalbagh station on the Green Line.' },
      { lat: 12.917, lon: 77.6228, alt: 700, caption: 'Silk Board — Yellow Line corridor.' },
    ],
  },
  {
    id: 'historic',
    name: 'Historic Bengaluru',
    summary: 'Fort, palace, pete, and civic landmarks.',
    waypoints: [
      { lat: 12.9629, lon: 77.576, alt: 480, caption: 'Bangalore Fort remnants near the pete.' },
      { lat: 12.9594, lon: 77.5736, alt: 460, caption: "Tipu Sultan's Summer Palace." },
      { lat: 12.96378, lon: 77.58573, alt: 500, caption: 'Town Hall and the old administrative quarter.' },
      { lat: 12.9987, lon: 77.592, alt: 640, caption: 'Bangalore Palace to the north.' },
    ],
  },
  {
    id: 'lakes',
    name: 'Lakes and Green Spaces',
    summary: 'Ulsoor, Sankey, Bellandur, and park edges.',
    waypoints: [
      { lat: 12.9822, lon: 77.619, alt: 620, caption: 'Ulsoor / Halasuru Lake.' },
      { lat: 13.0098, lon: 77.5736, alt: 640, caption: 'Sankey Tank in Malleshwaram.' },
      { lat: 12.9355, lon: 77.6673, alt: 900, caption: 'Bellandur Lake on the south-east plateau.' },
      { lat: 12.97729, lon: 77.58194, alt: 540, caption: 'Freedom Park on the former central jail grounds.' },
    ],
  },
  {
    id: 'after-dark',
    name: 'Bengaluru After Dark',
    summary: 'Night camera over lit corridors. Visual atmosphere, not live lighting.',
    waypoints: [
      { lat: 12.9717, lon: 77.5963, alt: 420, hdg: 40, caption: 'UB City towers after dusk.' },
      { lat: 12.975, lon: 77.605, alt: 380, caption: 'Church Street and Brigade Road night fabric.' },
      { lat: 12.9784, lon: 77.6408, alt: 460, caption: 'Indiranagar — mapped streets, cinematic night mode.' },
    ],
  },
];

export interface TourPlayerHandle {
  play(id: string, onCaption: (text: string, tour: CityTour) => void): void;
  stop(): void;
  current(): CityTour | null;
}

export function createTourPlayer(engine: CityEngine): TourPlayerHandle {
  let timer = 0;
  let active: CityTour | null = null;

  function stop(): void {
    window.clearTimeout(timer);
    active = null;
  }

  function play(id: string, onCaption: (text: string, tour: CityTour) => void): void {
    const tour = TOURS.find((t) => t.id === id);
    if (!tour) return;
    stop();
    active = tour;
    engine.setMode('cinematic');
    if (id === 'after-dark') engine.setTimeOfDay(0.88);

    const dwell = prefersReducedMotion() ? 0 : 4200;
    const flyMs = prefersReducedMotion() ? 0 : 1800;

    const step = (index: number) => {
      if (!active) return;
      const wp = tour.waypoints[index];
      if (!wp) {
        stop();
        onCaption('', tour);
        return;
      }
      engine.flyTo({
        lat: wp.lat,
        lon: wp.lon,
        alt: wp.alt,
        hdg: wp.hdg,
        pitch: wp.pitch ?? 55,
        durationMs: flyMs,
      });
      onCaption(wp.caption, tour);
      timer = window.setTimeout(() => step(index + 1), dwell + flyMs);
    };

    step(0);
  }

  return {
    play,
    stop,
    current: () => active,
  };
}
