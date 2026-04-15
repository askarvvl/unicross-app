import { getAllUniversities } from '@/lib/utils/universities';
import UniversityCatalog from './UniversityCatalog';

export default function UniversitiesPage() {
  const universities = getAllUniversities();
  return <UniversityCatalog universities={universities} />;
}
