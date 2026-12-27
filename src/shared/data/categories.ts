import { Category, CategoryId } from '../types/domain';

export const CATEGORIES: Category[] = [
  {
    id: 'human-body',
    name: 'Human Body',
    shortName: 'Human Body',
    description: 'Anatomy, cellular choreography, and physiological systems operating quietly inside you.',
    editorialLead: 'Physiology & Cellular Biology',
  },
  {
    id: 'space-astronomy',
    name: 'Space and Astronomy',
    shortName: 'Space',
    description: 'Stellar remnants, planetary orbits, and the oldest observable radiation in the cosmos.',
    editorialLead: 'Astrophysics & Planetary Science',
  },
  {
    id: 'animals-wildlife',
    name: 'Animals and Wildlife',
    shortName: 'Wildlife',
    description: 'Extraordinary sensory adaptations, evolutionary survival, and intelligence across species.',
    editorialLead: 'Zoology & Evolutionary Adaptation',
  },
  {
    id: 'nature-earth',
    name: 'Nature and Earth',
    shortName: 'Earth',
    description: 'Deep-sea ecosystems, subterranean networks, and the planetary engine beneath our feet.',
    editorialLead: 'Geology & Ecology',
  },
  {
    id: 'physics-chemistry',
    name: 'Physics and Chemistry',
    shortName: 'Physics',
    description: 'Quantum phenomena, molecular lattices, and the physical laws shaping ordinary matter.',
    editorialLead: 'Matter, Energy & Structure',
  },
  {
    id: 'tech-inventions',
    name: 'Technology and Inventions',
    shortName: 'Technology',
    description: 'How physics and engineering converge inside satellites, silicon transistors, and light cables.',
    editorialLead: 'Applied Physics & Engineering',
  },
  {
    id: 'psychology-brain',
    name: 'Psychology and Brain',
    shortName: 'Brain',
    description: 'Memory consolidation, sensory perception, and how neural circuits construct experience.',
    editorialLead: 'Cognitive Neuroscience',
  },
  {
    id: 'history-science',
    name: 'History of Science',
    shortName: 'History',
    description: 'Turning points in observation, geometry, and experimentation that reshaped human knowledge.',
    editorialLead: 'Milestones of Discovery',
  },
];

export const CATEGORY_MAP: Record<CategoryId, Category> = CATEGORIES.reduce(
  (acc, cat) => {
    acc[cat.id] = cat;
    return acc;
  },
  {} as Record<CategoryId, Category>,
);

export function getCategoryById(id: CategoryId): Category {
  return CATEGORY_MAP[id];
}
