import { mount } from '../app/shell';
import Lab from '../pages/laboratorija';
import Mine from '../pages/mano';
import '../ui/gulscias.css';

mount('index', ({ sub }) => (sub[0] === 'matematika' ? <Mine /> : <Lab />));
