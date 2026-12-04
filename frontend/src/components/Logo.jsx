import { Link } from 'react-router-dom';
import logo from '../assets/logo.svg';
import { useCollege } from '../useCollege';

// The brand slot shows a motivational quote with the college name beneath it.
export default function Logo({ to = '/' }) {
  const college = useCollege();
  return (
    <Link to={to} className="brand" aria-label="Home">
      <img src={logo} alt="" width="38" height="38" />
      <span className="brand-text">
        <q>Dream big. Study hard. Rise.</q>
        {college && <small>{college}</small>}
      </span>
    </Link>
  );
}
