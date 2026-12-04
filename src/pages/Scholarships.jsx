import ScholarshipBrowser from '../components/ScholarshipBrowser';

export default function Scholarships() {
  return (
    <div className="container page-pad">
      <div className="page-header"><div><h1>Scholarships</h1><p>Browse everything the college currently offers and apply online.</p></div></div>
      <ScholarshipBrowser mode="public" />
    </div>
  );
}
