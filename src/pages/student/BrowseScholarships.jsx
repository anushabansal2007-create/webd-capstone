import ScholarshipBrowser from '../../components/ScholarshipBrowser';
import { PageHeader } from '../../components/ui';

export default function BrowseScholarships() {
  return (
    <>
      <PageHeader title="Browse scholarships" subtitle="Scholarships offered by your college. Cards marked “You meet the criteria” match the percentage and income saved in your profile." />
      <ScholarshipBrowser mode="student" />
    </>
  );
}
